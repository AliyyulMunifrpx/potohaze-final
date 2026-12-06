import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { generateTrackingToken } from "../../config/tracking.js";
import {
  bookingTrackingIdValidation,
  setBookingTrackingValidation,
} from "../../validation/user/booking-tracking-validation.js";

const select = { tracking_enabled: true, tracking_token: true };

const toResult = (b) => ({ enabled: b.tracking_enabled, token: b.tracking_token });

async function assertOwned(user, id) {
  const booking = await prisma.booking.findFirst({
    where: { id, user_id: user.id },
    select: { id: true },
  });
  if (!booking) throw new ResponseError(404, "BOOKING_NOT_FOUND");
}

async function get(user, params) {
  const req = validate(bookingTrackingIdValidation, params);
  const booking = await prisma.booking.findFirst({
    where: { id: req.id, user_id: user.id },
    select,
  });
  if (!booking) throw new ResponseError(404, "BOOKING_NOT_FOUND");
  return toResult(booking);
}

// Nyalakan / matikan link. Token dibuat saat pertama kali dinyalakan; dimatikan lalu
// dinyalakan lagi = link yang sama. Mau ganti link: regenerate.
async function setEnabled(user, params) {
  const req = validate(setBookingTrackingValidation, params);
  await assertOwned(user, req.id);

  if (req.enabled) {
    // hanya isi kalau masih kosong (aman kalau diklik dua kali bersamaan)
    await prisma.booking.updateMany({
      where: { id: req.id, user_id: user.id, tracking_token: null },
      data: { tracking_token: generateTrackingToken() },
    });
  }

  const booking = await prisma.booking.update({
    where: { id: req.id },
    data: { tracking_enabled: req.enabled },
    select,
  });
  return toResult(booking);
}

// Link bocor / klien lama nggak boleh akses lagi: token diganti, link lama langsung mati.
// Status enabled nggak berubah.
async function regenerate(user, params) {
  const req = validate(bookingTrackingIdValidation, params);
  await assertOwned(user, req.id);

  const booking = await prisma.booking.update({
    where: { id: req.id },
    data: { tracking_token: generateTrackingToken() },
    select,
  });
  return toResult(booking);
}

export default { get, setEnabled, regenerate };
