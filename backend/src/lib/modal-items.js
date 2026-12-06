import { assertQuota } from "./plan-access.js";

const norm = (s) => s.trim().toLowerCase();

/**
 * Daftar modal untuk booking yang sedang dibuat.
 *
 *  - `sent` = undefined (client nggak mengirim `modal_items`): template disalin apa adanya (nominal default).
 *  - `sent` = array (termasuk []): daftar inilah yang dipakai, menggantikan salinan template. Urutan = urutan kirim.
 *
 * Aturan kuota plan (`booking_modal_item`, sama dengan menambah item custom ke booking):
 *   Item yang namanya ADA di template (tanpa beda huruf besar / kecil) = salinan template: nominalnya boleh
 *   diubah, boleh dihapus (nggak dikirim), dan nama yang disimpan = nama di template. Item yang namanya TIDAK
 *   ada di template = item custom, kena kuota (akun free: 0 -> 403 MODAL_LIMIT_REACHED; trial / PRO tanpa batas).
 *   Nama kembar boleh: tiap item yang dikirim memakai satu item template bernama sama, jadi template yang punya
 *   dua "Bensin" boleh dikirim dua "Bensin".
 *
 * Dipanggil SEBELUM transaksi dimulai, jadi kalau ditolak nggak ada data apa pun (booking, klien) yang terbentuk.
 */
export function prepareBookingModalItems(user, sent, template) {
  if (sent === undefined) {
    return template.map((t, i) => ({
      name: t.name,
      amount: t.amount,
      order: i + 1,
    }));
  }

  // sisa item template per nama (multiset)
  const available = new Map();
  for (const t of template) {
    const key = norm(t.name);
    if (!available.has(key)) available.set(key, []);
    available.get(key).push(t.name);
  }

  let custom = 0;
  return sent.map((item, i) => {
    const pool = available.get(norm(item.name));
    let name = item.name.trim();
    if (pool && pool.length > 0) {
      name = pool.shift(); // salinan template: nama kanonik dari template
    } else {
      assertQuota(user, "booking_modal_item", custom); // item custom ke-(custom+1)
      custom++;
    }
    return { name, amount: item.amount, order: i + 1 };
  });
}
