import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { userTimeZone } from "../../lib/user-timezone.js";
import { computeSelectUntil, galleryState, toSelection } from "../../lib/gallery-state.js";
import { assertPublicDriveFolder, parseDriveFolderId } from "../../lib/drive-link.js";
import { DEFAULT_GALLERY_DURATION_DAYS } from "../../config/gallery.js";
import {
  bookingGalleryIdValidation,
  saveBookingGalleryValidation,
} from "../../validation/user/booking-gallery-validation.js";

const select = {
  id: true,
  drive_url: true,
  drive_folder_id: true,
  quota: true,
  duration_days: true,
  opens_at: true,
  select_until: true,
  selected_items: true,
  selected_at: true,
};

function toResult(g, now = new Date()) {
  return {
    id: g.id,
    drive_url: g.drive_url,
    drive_folder_id: g.drive_folder_id ?? null,
    quota: g.quota,
    duration_days: g.duration_days,
    status: galleryState(g, now),
    opens_at: g.opens_at,
    select_until: g.select_until,
    selection: toSelection(g),
  };
}

async function assertBooking(db, user, id) {
  const booking = await db.booking.findFirst({
    where: { id, user_id: user.id },
    select: { id: true, status: true },
  });
  if (!booking) throw new ResponseError(404, "BOOKING_NOT_FOUND");
  return booking;
}

// Booking belum punya gallery -> null (bukan 404).
async function get(user, params) {
  const req = validate(bookingGalleryIdValidation, params);
  await assertBooking(prisma, user, req.id);

  const g = await prisma.bookingGallery.findUnique({
    where: { booking_id: req.id },
    select,
  });
  return g ? toResult(g) : null;
}

// Buat / ubah gallery (satu per booking). Belum dikirim ke klien sampai send().
// Link harus link folder Drive yang publik ("Anyone with the link"); dicek ke Drive hanya kalau
// link-nya berubah. Ganti ke folder lain = pilihan klien yang lama dikosongkan (id file-nya sudah nggak berlaku).
// Kalau sudah dikirim, mengubah duration_days menghitung ulang batas waktu dari tanggal kirim,
// jadi menambah durasi = memperpanjang (juga membuka lagi gallery yang sudah EXPIRED).
async function save(user, params) {
  const req = validate(saveBookingGalleryValidation, params);
  const tz = userTimeZone(user);
  const folderId = parseDriveFolderId(req.drive_url);

  await assertBooking(prisma, user, req.id);
  const existing = await prisma.bookingGallery.findUnique({
    where: { booking_id: req.id },
    select,
  });

  const folderChanged = !existing || existing.drive_folder_id !== folderId;
  if (folderChanged) await assertPublicDriveFolder(folderId); // panggilan jaringan: di luar transaksi

  return prisma.$transaction(async (tx) => {
    const update = { drive_url: req.drive_url, drive_folder_id: folderId };
    if (req.quota !== undefined) update.quota = req.quota;
    if (req.duration_days !== undefined) update.duration_days = req.duration_days;
    if (existing && folderChanged) {
      update.selected_items = null;
      update.selected_at = null;
    }
    if (existing?.opens_at) {
      const duration = req.duration_days ?? existing.duration_days;
      update.select_until = computeSelectUntil(existing.opens_at, duration, tz);
    }

    const g = await tx.bookingGallery.upsert({
      where: { booking_id: req.id },
      create: {
        booking_id: req.id,
        drive_url: req.drive_url,
        drive_folder_id: folderId,
        quota: req.quota ?? null,
        duration_days: req.duration_days ?? DEFAULT_GALLERY_DURATION_DAYS,
      },
      update,
      select,
    });
    return toResult(g);
  });
}

// "Kirim ke klien": hitungan durasi mulai dari sekarang. Dipanggil lagi = hitung ulang dari sekarang
// (cara membuka gallery yang sudah EXPIRED). Folder dicek publik lagi sebelum dikirim, karena
// fotografer bisa saja mengubah pengaturan berbagi setelah menyimpan.
async function send(user, params) {
  const req = validate(bookingGalleryIdValidation, params);
  const tz = userTimeZone(user);

  const booking = await assertBooking(prisma, user, req.id);
  if (booking.status === "CANCELLED") throw new ResponseError(409, "BOOKING_CANCELLED");

  const g = await prisma.bookingGallery.findUnique({
    where: { booking_id: req.id },
    select,
  });
  if (!g) throw new ResponseError(404, "GALLERY_NOT_FOUND");

  // gallery versi lama bisa belum punya drive_folder_id
  const folderId = g.drive_folder_id ?? parseDriveFolderId(g.drive_url);
  if (!folderId) throw new ResponseError(400, "DRIVE_LINK_INVALID"); // simpan ulang dengan link folder Drive
  await assertPublicDriveFolder(folderId);

  const now = new Date();
  const updated = await prisma.bookingGallery.update({
    where: { booking_id: req.id },
    data: {
      drive_folder_id: folderId,
      opens_at: now,
      select_until: computeSelectUntil(now, g.duration_days, tz),
    },
    select,
  });
  return toResult(updated, now);
}

async function remove(user, params) {
  const req = validate(bookingGalleryIdValidation, params);
  await assertBooking(prisma, user, req.id);

  const { count } = await prisma.bookingGallery.deleteMany({
    where: { booking_id: req.id },
  });
  if (count === 0) throw new ResponseError(404, "GALLERY_NOT_FOUND");
}

export default { get, save, send, remove };
