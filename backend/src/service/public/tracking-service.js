import { prisma } from "../../lib/database.js";
import { ResponseError } from "../../error/response-error.js";
import { getAccess } from "../../lib/plan-access.js";
import { canonicalTimeZone } from "../../lib/zoned-time.js";
import { toPublicGallery } from "../../lib/gallery-state.js";
import { DEFAULT_TIMEZONE } from "../../config/dashboard.js";
import {
  PUBLIC_TRACKING_REQUIRES_ACTIVE_PLAN,
  TRACKING_TOKEN_RE,
} from "../../config/tracking.js";

// Tanpa login. Semua alasan "nggak tampil" (token salah, link dimatikan, akun nonaktif,
// langganan habis kalau diwajibkan) dijawab sama: 404, supaya token nggak bisa ditebak-tebak.
async function getByToken(rawToken) {
  const token = String(rawToken ?? "");
  const notFound = () => new ResponseError(404, "TRACKING_NOT_FOUND");
  if (!TRACKING_TOKEN_RE.test(token)) throw notFound();

  const b = await prisma.booking.findUnique({
    where: { tracking_token: token },
    select: {
      tracking_enabled: true,
      name: true,
      status: true,
      session_type: true,
      package_name: true,
      start_at: true,
      end_at: true,
      location: true,
      workflow_booking: {
        select: {
          deadline: true,
          finish_at: true,
          workflow: { select: { name: true, order: true } },
        },
      },
      gallery: {
        select: {
          drive_url: true,
          drive_folder_id: true,
          quota: true,
          opens_at: true,
          select_until: true,
          selected_items: true,
          selected_at: true,
        },
      },
      user: {
        select: {
          is_active: true,
          business_name: true,
          timezone: true,
          plan: true,
          trial_ends_at: true,
          pro_ends_at: true,
          company_profile: { select: { slug: true, is_published: true } },
          business: { select: { whatsapp: true, logo_url: true } },
        },
      },
    },
  });

  if (!b || !b.tracking_enabled || !b.user.is_active) throw notFound();

  if (PUBLIC_TRACKING_REQUIRES_ACTIVE_PLAN) {
    const { status } = getAccess(b.user);
    if (status !== "TRIAL" && status !== "ACTIVE") throw notFound();
  }

  // Tahap pertama yang belum selesai = sedang dikerjakan; sisanya menunggu.
  // Booking dibatalkan: nggak ada tahap "sedang dikerjakan".
  const cancelled = b.status === "CANCELLED";
  const rows = [...b.workflow_booking].sort((x, y) => x.workflow.order - y.workflow.order);
  let currentTaken = cancelled;
  const steps = rows.map((r) => {
    let status = "PENDING";
    if (r.finish_at) status = "DONE";
    else if (!currentTaken) {
      status = "IN_PROGRESS";
      currentTaken = true;
    }
    return {
      name: r.workflow.name,
      status,
      deadline: r.deadline,
      finish_at: r.finish_at,
    };
  });

  const done = steps.filter((s) => s.status === "DONE").length;
  const total = steps.length;
  const profile = b.user.company_profile;

  // Sengaja TIDAK ikut: whatsapp klien, harga, pembayaran, catatan internal, nama editor, checklist.
  // whatsapp / logo di bawah adalah milik STUDIO (diisi fotografer di /business), supaya klien bisa menghubungi.
  return {
    business: {
      name: b.user.business_name,
      logo_url: b.user.business?.logo_url ?? null,
      whatsapp: b.user.business?.whatsapp ?? null,
      timezone: canonicalTimeZone(b.user.timezone) ?? DEFAULT_TIMEZONE, // untuk menampilkan jam & batas waktu pilih foto
      compro_slug: profile?.is_published ? profile.slug : null,
    },
    booking: {
      client_name: b.name,
      status: b.status,
      session_type: b.session_type,
      package_name: b.package_name,
      start_at: b.start_at,
      end_at: b.end_at,
      location: b.location,
    },
    progress: {
      done,
      total,
      percent: total ? Math.round((done / total) * 100) : 0,
      is_completed: total > 0 && done === total,
    },
    steps,
    gallery: toPublicGallery(b.gallery, { cancelled }),
  };
}

export default { getByToken };
