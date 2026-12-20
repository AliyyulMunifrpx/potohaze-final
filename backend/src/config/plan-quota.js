import { PACKAGE_LIMIT_FREE, PACKAGE_LIMIT_PRO } from "./package.js";

// Kuota per plan. null = tanpa batas dari plan (batas pengaman di masing-masing service tetap berlaku).
//
// FREE = akun yang TIDAK punya trial berjalan / PRO aktif (status NONE atau EXPIRED).
// PRO  = trial berjalan, PRO aktif, dan super admin. Trial dan PRO diperlakukan sama.
//
// ATURAN SISTEM KUOTA (berlaku untuk semua resource di bawah):
//   - Kuota hanya dicek saat MEMBUAT item baru: hitung item yang sudah ada, tolak kalau sudah >= batas.
//   - Item yang sudah ada tetap bisa dikelola (lihat, ubah, hapus, urutkan) walau jumlahnya melebihi
//     batas, misalnya karena plan turun dari PRO ke FREE. Mau bikin baru = hapus dulu sampai ada sisa kuota.
//   - Menghapus 1 item = sisa kuota bertambah 1.
//
// Menambah resource berkuota baru: tambah key di FREE dan PRO, tambah kode error di QUOTA_ERROR_CODES,
// lalu panggil assertQuota(user, "<key>", jumlahYangSudahAda) di service sebelum create.
export const PLAN_QUOTA = Object.freeze({
  FREE: Object.freeze({
    booking: 5, // semua booking selain CANCELLED (INQUIRY ikut dihitung)
    customer: 5, // semua klien, termasuk yang dibuat lewat booking
    checklist_template: 7, // item template checklist
    booking_checklist_item: 0, // item per booking; 0 = tidak boleh nambah item (salinan template tetap ada)
    package: PACKAGE_LIMIT_FREE, // semua paket, aktif maupun nonaktif (nilai di config/package.js)
    modal_template: 7, // item template modal
    booking_modal_item: 0, // item modal per booking; 0 = tidak boleh nambah item (salinan template tetap ada)
    additional_cost: 7, // jenis biaya tambahan (master)
    workflow: 7, // tahap workflow (master)
    chat_template: 7,
  }),
  PRO: Object.freeze({
    booking: null,
    customer: null,
    checklist_template: 100,
    booking_checklist_item: 100,
    package: PACKAGE_LIMIT_PRO, // nilai di config/package.js
    modal_template: 100,
    booking_modal_item: 100,
    additional_cost: 100,
    workflow: 30, // sama dengan batas pengaman 30 tahap di workflow-service.js
    chat_template: 100,
  }),
});

// Kode error 403 saat kuota habis. Detail: { resource, limit, plan: "FREE" | "PRO" }.
export const QUOTA_ERROR_CODES = Object.freeze({
  booking: "BOOKING_LIMIT_REACHED",
  customer: "CUSTOMER_LIMIT_REACHED",
  checklist_template: "CHECKLIST_LIMIT_REACHED",
  booking_checklist_item: "CHECKLIST_LIMIT_REACHED",
  package: "PACKAGE_LIMIT_REACHED",
  modal_template: "MODAL_LIMIT_REACHED",
  booking_modal_item: "MODAL_LIMIT_REACHED",
  additional_cost: "ADDITIONAL_COST_LIMIT_REACHED",
  workflow: "WORKFLOW_LIMIT_REACHED",
  chat_template: "CHAT_TEMPLATE_LIMIT_REACHED", // sama dengan batas pengaman 30 (400, details { max }); kuota plan = 403 dengan { resource, limit, plan }
});
