import { MAX_CHECKLIST_ITEMS } from "../config/checklist.js";
import { ResponseError } from "../error/response-error.js";
import { assertQuota } from "./plan-access.js";

/**
 * Checklist untuk booking yang sedang dibuat = SEMUA item template + item tambahan dari client.
 *
 *  - Template SELALU disalin penuh (urutan template). Saat membuat booking, item template nggak bisa dibuang.
 *  - `extra` (`checklist_items`, array judul) opsional: item custom yang ditambahkan SETELAH item template,
 *    urutan = urutan kirim. Nggak dikirim atau `[]` = hanya template.
 *  - Judul kembar (dengan template maupun antar item tambahan) diterima apa adanya, sama seperti
 *    `POST /bookings/:id/checklist`.
 *
 * Kuota plan (`booking_checklist_item`, sama dengan menambah item custom ke booking): akun free 0, jadi
 * mengirim item tambahan -> 403 CHECKLIST_LIMIT_REACHED. Trial / PRO tanpa batas. Akun free tetap dapat
 * seluruh template. Batas pengaman: total (template + tambahan) maks MAX_CHECKLIST_ITEMS -> 400.
 *
 * Dipanggil SEBELUM transaksi dimulai, jadi kalau ditolak nggak ada data apa pun (booking, klien) yang terbentuk.
 */
export function prepareBookingChecklistItems(user, extra, template) {
  const extras = extra ?? [];

  // item custom ke-(i+1): kuota dicek dengan jumlah item custom yang sudah ada (i)
  extras.forEach((_, i) => assertQuota(user, "booking_checklist_item", i));

  if (template.length + extras.length > MAX_CHECKLIST_ITEMS) {
    throw new ResponseError(400, "CHECKLIST_LIMIT_REACHED", {
      max: MAX_CHECKLIST_ITEMS,
    });
  }

  return [...template.map((t) => t.title), ...extras].map((title, i) => ({
    title,
    order: i + 1,
  }));
}
