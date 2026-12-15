import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { getAccess } from "../../lib/plan-access.js";
import { galleryState } from "../../lib/gallery-state.js";
import {
  PUBLIC_TRACKING_REQUIRES_ACTIVE_PLAN,
  TRACKING_TOKEN_RE,
} from "../../config/tracking.js";
import { notifyRefresh, safely } from "../../lib/notify.js";
import { NOTIFICATION_TYPES } from "../../config/notification.js";
import { saveGallerySelectionValidation } from "../../validation/public/gallery-selection-validation.js";

// Klien menyimpan foto pilihannya (mengganti seluruh pilihan sebelumnya).
// Tanpa login; akses lewat token tracking, aturan "tidak tampil" sama dengan GET tracking (404 seragam).
// Hanya selama gallery OPEN. Kuota (kalau diisi) ditegakkan di sini.
async function save(rawToken, body) {
  const token = String(rawToken ?? "");
  const notFound = () => new ResponseError(404, "TRACKING_NOT_FOUND");
  if (!TRACKING_TOKEN_RE.test(token)) throw notFound();

  const req = validate(saveGallerySelectionValidation, body ?? {});

  const b = await prisma.booking.findUnique({
    where: { tracking_token: token },
    select: {
      id: true,
      name: true,
      user_id: true,
      tracking_enabled: true,
      status: true,
      gallery: {
        select: { quota: true, opens_at: true, select_until: true },
      },
      user: {
        select: { is_active: true, plan: true, trial_ends_at: true, pro_ends_at: true },
      },
    },
  });

  if (!b || !b.tracking_enabled || !b.user.is_active) throw notFound();
  if (PUBLIC_TRACKING_REQUIRES_ACTIVE_PLAN) {
    const { status } = getAccess(b.user);
    if (status !== "TRIAL" && status !== "ACTIVE") throw notFound();
  }

  const now = new Date();
  if (b.status === "CANCELLED" || !b.gallery || galleryState(b.gallery, now) !== "OPEN") {
    throw new ResponseError(409, "GALLERY_NOT_OPEN");
  }

  // foto yang sama dikirim dua kali dihitung satu (yang pertama menang)
  const seen = new Set();
  const items = [];
  for (const i of req.items) {
    if (seen.has(i.id)) continue;
    seen.add(i.id);
    items.push({ id: i.id, name: i.name });
  }

  const quota = b.gallery.quota;
  if (quota !== null && items.length > quota) {
    throw new ResponseError(400, "SELECTION_OVER_QUOTA", { quota });
  }

  // Syarat "masih OPEN" ikut di UPDATE, jadi simpan yang bertepatan dengan batas waktu nggak lolos.
  const { count } = await prisma.bookingGallery.updateMany({
    where: { booking_id: b.id, opens_at: { not: null }, select_until: { gte: now } },
    data: { selected_items: items, selected_at: now },
  });
  if (count === 0) throw new ResponseError(409, "GALLERY_NOT_OPEN");

  // Kabari fotografer. Satu notifikasi per booking: menyimpan ulang memperbarui yang sama (muncul lagi sebagai
  // belum dibaca). Gagal membuat notifikasi tidak boleh menggagalkan simpan pilihan klien. Pilihan dikosongkan = tidak ada kabar.
  if (items.length > 0) {
    await safely(() =>
      notifyRefresh(
        {
          user_id: b.user_id,
          type: NOTIFICATION_TYPES.GALLERY_SELECTED,
          dedupe_key: `gallery_selected:${b.id}`,
          title: "Klien sudah memilih foto",
          body: `${b.name} memilih ${items.length} foto${quota !== null ? ` (kuota ${quota})` : ""}.`,
          data: { booking_id: b.id, count: items.length },
        },
        { now },
      ),
    );
  }

  return { count: items.length, updated_at: now, items };
}

export default { save };
