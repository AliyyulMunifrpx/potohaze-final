import { ResponseError } from "../error/response-error.js";

export const MAX_INT = 2_147_483_647; // batas kolom Int Postgres
export const MAX_COSTS_PER_BOOKING = 50; // biaya tambahan per booking (sama dengan batas saat membuat booking)

// Hitung ulang total_price = package_price (snapshot) + jumlah biaya tambahan.
// `db` = prisma atau tx (di dalam $transaction), supaya ikut atomik.
export async function recalcTotal(db, bookingId) {
  const booking = await db.booking.findUnique({
    where: { id: bookingId },
    select: { package_price: true },
  });
  const agg = await db.additionalCostBooking.aggregate({
    where: { booking_id: bookingId },
    _sum: { price: true },
  });

  const total = booking.package_price + (agg._sum.price ?? 0);
  if (total > MAX_INT) throw new ResponseError(400, "TOTAL_PRICE_TOO_LARGE");

  await db.booking.update({
    where: { id: bookingId },
    data: { total_price: total },
  });
  return total;
}
