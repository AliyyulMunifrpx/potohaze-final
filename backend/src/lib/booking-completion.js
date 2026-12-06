import { AUTO_COMPLETE_FROM, REOPEN_TO } from "../config/pipeline.js";

// Aturan tunggal status booking <-> tahap workflow. SEMUA jalur yang mengubah `finish_at` (form workflow booking,
// pipeline, hapus tahap) dan ubah status manual lewat sini, supaya aturannya nggak terpencar:
//
//   semua tahap selesai (dan booking punya minimal 1 tahap), status PENDING_DP / CONFIRMED  -> COMPLETED
//   ada tahap yang dibuka lagi, status COMPLETED (hanya kalau reopen = true)                -> CONFIRMED
//
// INQUIRY dan CANCELLED nggak pernah disentuh. Booking tanpa baris tahap sama sekali (user belum punya workflow)
// nggak dianggap "semua selesai". Selalu dipanggil di dalam transaksi `tx`.

// Kunci baris booking: dua perubahan tahap pada booking yang sama (tab / perangkat berbeda) berjalan bergantian,
// jadi status akhir selalu sesuai dengan keadaan tahap terakhir. Panggil di AWAL transaksi, sebelum menulis tahap.
export async function lockBooking(tx, bookingId) {
  await tx.$queryRaw`SELECT id FROM "booking" WHERE id = ${bookingId} FOR UPDATE`;
}

export async function syncBookingsCompletion(tx, bookingIds, { reopen = true } = {}) {
  const ids = [...new Set(bookingIds)];
  if (ids.length === 0) return { completed: [], reopened: [] };

  const rows = await tx.workflowBooking.findMany({
    where: { booking_id: { in: ids } },
    select: { booking_id: true, finish_at: true, booking: { select: { status: true } } },
  });

  const per = new Map();
  for (const r of rows) {
    const e = per.get(r.booking_id) ?? { status: r.booking.status, total: 0, done: 0 };
    e.total++;
    if (r.finish_at) e.done++;
    per.set(r.booking_id, e);
  }

  const completed = [];
  const reopened = [];
  for (const [id, e] of per) {
    const allDone = e.total > 0 && e.done === e.total;
    if (allDone && AUTO_COMPLETE_FROM.includes(e.status)) completed.push(id);
    else if (!allDone && reopen && e.status === "COMPLETED") reopened.push(id);
  }

  // status ikut dicocokkan di WHERE: kalau berubah di antara baca dan tulis, nggak menimpa
  if (completed.length) {
    await tx.booking.updateMany({ where: { id: { in: completed }, status: { in: AUTO_COMPLETE_FROM } }, data: { status: "COMPLETED" } });
  }
  if (reopened.length) {
    await tx.booking.updateMany({ where: { id: { in: reopened }, status: "COMPLETED" }, data: { status: REOPEN_TO } });
  }
  return { completed, reopened };
}
