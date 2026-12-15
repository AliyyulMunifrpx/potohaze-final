import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { hasProAccess } from "../../lib/pro-access.js";
import { publicPackageWhere, countPublicPackages, listPublicPackages } from "../../lib/public-packages.js";
import { normalizePhone, normalizeInstagram } from "../../lib/customer-normalize.js";
import { verifyTurnstile } from "../../lib/turnstile.js";
import { notify, safely } from "../../lib/notify.js";
import { NOTIFICATION_TYPES } from "../../config/notification.js";
import { fmtDateTime } from "../../lib/notification-text.js";
import { canonicalTimeZone } from "../../lib/zoned-time.js";
import {
  PENDING_LIMIT,
  HOURLY_LIMIT,
  PER_WHATSAPP_PENDING_LIMIT,
  MAX_LEAD_DAYS,
} from "../../config/booking-form.js";
import {
  formSlugValidation,
  createBookingRequestValidation,
} from "../../validation/public/booking-form-validation.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

// Form hanya hidup kalau: ada, diaktifkan fotografer, akunnya aktif, akunnya trial / PRO berjalan, DAN punya minimal
// satu paket publik (aktif + show_public); form tanpa paket tidak bisa dipakai klien.
// Semua alasan lain dijawab sama: 404 (tidak membocorkan alasan). Dihitung tiap request, tanpa cron:
// PRO habis = form mati, PRO lagi = hidup lagi.
async function resolveForm(rawSlug) {
  const { slug } = validateSlug(rawSlug);
  // slug = slug akun (pengaturan bisnis), SAMA dengan slug compro
  const form = await prisma.bookingForm.findFirst({
    where: { user: { public_slug: slug } },
    select: {
      id: true,
      user_id: true,
      is_enabled: true,
      intro_text: true,
      user: {
        select: {
          public_slug: true,
          is_active: true,
          role: true,
          plan: true,
          trial_ends_at: true,
          pro_ends_at: true,
          business_name: true,
          timezone: true,
          business: { select: { logo_url: true, instagram: true, whatsapp: true } },
        },
      },
    },
  });
  if (!form || !form.is_enabled || !form.user.is_active || !hasProAccess(form.user)) {
    throw new ResponseError(404, "BOOKING_FORM_NOT_FOUND");
  }
  if ((await countPublicPackages(prisma, form.user_id)) === 0) throw new ResponseError(404, "BOOKING_FORM_NOT_FOUND");
  return form;
}

function validateSlug(raw) {
  try {
    return validate(formSlugValidation, { slug: String(raw ?? "") });
  } catch {
    throw new ResponseError(404, "BOOKING_FORM_NOT_FOUND");
  }
}

// Data untuk menggambar form: sapaan, identitas studio, dan paket aktif (klien memilih salah satu).
async function getForm(rawSlug) {
  const form = await resolveForm(rawSlug);
  const packages = await listPublicPackages(prisma, form.user_id);

  return {
    slug: form.user.public_slug,
    intro_text: form.intro_text,
    studio: {
      name: form.user.business_name,
      logo_url: form.user.business?.logo_url ?? null,
      instagram: form.user.business?.instagram ?? null,
      whatsapp: form.user.business?.whatsapp ?? null,
    },
    packages,
  };
}

// Klien mengirim permintaan. Urutan sengaja: validasi isi -> jebakan bot -> form ada & PRO -> captcha -> baru
// cek DB lain -> tulis. Hasil sukses selalu { received: true } (tidak membocorkan id / data akun).
async function createRequest(rawSlug, body, { ip } = {}) {
  const req = validate(createBookingRequestValidation, body ?? {});

  // kolom jebakan terisi = bot. Jawab sukses palsu supaya bot tidak tahu dan tidak menyesuaikan diri.
  if (req.website) return { received: true };

  const form = await resolveForm(rawSlug);
  await verifyTurnstile(req.turnstile_token, ip);

  const now = new Date();
  if (req.start_at <= now) throw new ResponseError(400, "START_AT_IN_PAST");
  if (req.start_at.getTime() > now.getTime() + MAX_LEAD_DAYS * DAY_MS) throw new ResponseError(400, "START_AT_TOO_FAR");

  let instagram = null;
  if (req.instagram) {
    instagram = normalizeInstagram(req.instagram);
    if (!instagram) throw new ResponseError(400, "INVALID_INSTAGRAM");
  }

  const pkg = await prisma.bookingPackage.findFirst({
    where: { id: req.package_id, ...publicPackageWhere(form.user_id) },
    select: { id: true, name: true, price: true },
  });
  if (!pkg) throw new ResponseError(404, "PACKAGE_NOT_FOUND");

  const whatsapp = normalizePhone(req.whatsapp);

  // kirim dua kali (klik ganda / refresh) = satu permintaan: yang identik dan masih menunggu dianggap sudah diterima
  const dup = await prisma.bookingRequest.findFirst({
    where: { user_id: form.user_id, status: "PENDING", whatsapp, package_id: pkg.id, start_at: req.start_at },
    select: { id: true },
  });
  if (dup) return { received: true };

  const [pending, lastHour, sameWa] = await Promise.all([
    prisma.bookingRequest.count({ where: { user_id: form.user_id, status: "PENDING" } }),
    prisma.bookingRequest.count({ where: { user_id: form.user_id, created_at: { gte: new Date(now.getTime() - HOUR_MS) } } }),
    prisma.bookingRequest.count({ where: { user_id: form.user_id, status: "PENDING", whatsapp } }),
  ]);
  if (pending >= PENDING_LIMIT) throw new ResponseError(429, "FORM_FULL");
  if (lastHour >= HOURLY_LIMIT) throw new ResponseError(429, "TOO_MANY_REQUESTS");
  if (sameWa >= PER_WHATSAPP_PENDING_LIMIT) throw new ResponseError(429, "REQUEST_LIMIT_REACHED");

  const created = await prisma.bookingRequest.create({
    data: {
      user_id: form.user_id,
      name: req.name,
      whatsapp,
      instagram,
      package_id: pkg.id,
      package_name: pkg.name,
      package_price: pkg.price,
      session_type: req.session_type,
      number_of_people: req.number_of_people,
      university_or_agency: req.university_or_agency || null,
      client_source: req.client_source,
      start_at: req.start_at,
      end_at: req.end_at ?? null,
      location: req.location,
      note: req.note || null,
    },
    select: { id: true },
  });

  // Kabari fotografer. Di luar penulisan utama: gagal membuat notifikasi tidak membatalkan permintaan klien.
  await safely(() => {
    const tz = canonicalTimeZone(form.user.timezone) ?? "Asia/Jakarta";
    return notify(
      {
        user_id: form.user_id,
        type: NOTIFICATION_TYPES.BOOKING_REQUEST,
        dedupe_key: `booking_request:${created.id}`,
        title: "Permintaan booking baru",
        body: `${req.name} · ${pkg.name} · ${fmtDateTime(req.start_at, tz)}`,
        data: { request_id: created.id },
      },
      { now },
    );
  });

  return { received: true };
}

export default { getForm, createRequest };
