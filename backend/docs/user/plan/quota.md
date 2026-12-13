# Kuota plan

Fitur yang dibatasi jumlahnya menurut plan memakai **satu sistem yang sama**: `config/plan-quota.js` (angka batas) dan `assertQuota()` di `lib/plan-access.js` (pengecekan).

## Plan dan kuota

- **FREE**: akun belum pilih plan (`NONE`), trial habis, atau PRO habis (`EXPIRED`).
- **PRO**: trial berjalan, PRO aktif, dan super admin. Di web ini trial dan PRO diperlakukan sama.

| Resource | Kunci | FREE | PRO | Yang dihitung | Error saat penuh |
|---|---|---|---|---|---|
| Booking | `booking` | 3 | tanpa batas | booking semua status **kecuali `CANCELLED`** | `403 BOOKING_LIMIT_REACHED` |
| Klien | `customer` | 3 | tanpa batas | semua klien, termasuk yang dibuat otomatis lewat booking | `403 CUSTOMER_LIMIT_REACHED` |
| Item template checklist | `checklist_template` | 5 | tanpa batas | item template milik user | `403 CHECKLIST_LIMIT_REACHED` |
| Item checklist per booking | `booking_checklist_item` | 0 (tidak boleh menambah) | tanpa batas | item di booking itu | `403 CHECKLIST_LIMIT_REACHED` |
| Paket | `package` | 1 | 15 | semua paket, termasuk yang nonaktif | `403 PACKAGE_LIMIT_REACHED` |
| Item template modal | `modal_template` | 5 | tanpa batas | item template modal milik user | `403 MODAL_LIMIT_REACHED` |
| Item modal per booking | `booking_modal_item` | 0 (tidak boleh menambah) | tanpa batas | item di booking itu | `403 MODAL_LIMIT_REACHED` |
| Jenis biaya tambahan | `additional_cost` | 5 | tanpa batas | jenis biaya (master) milik user | `403 ADDITIONAL_COST_LIMIT_REACHED` |
| Tahap workflow | `workflow` | 5 | tanpa batas (batas pengaman 30) | tahap (master) milik user | `403 WORKFLOW_LIMIT_REACHED` |

Semua error kuota berbentuk `403` dengan `details: { resource, limit, plan }`, `plan` = `FREE` atau `PRO` (trial dilaporkan `PRO`). `GET /api/subscription` membawa `limits` (kuota akun itu per resource, `null` = tanpa batas) supaya frontend bisa menampilkan "2/3 booking" tanpa menulis angkanya sendiri.

## Aturan (berlaku untuk semua kuota)

1. **Yang dihitung = data yang ada sekarang.** Kuota dicek **hanya saat membuat** data baru: `jumlah sekarang >= batas` -> ditolak.
2. **Plan turun tidak menghapus apa pun.** Kalau data melebihi batas (misal punya 5 booking lalu jadi free), data itu tetap bisa **dilihat, diedit, dan dihapus**. Yang ditolak hanya membuat yang baru.
3. **Mau bikin baru = hapus dulu sampai ada sisa kuota.** Batas 3, punya 5 -> hapus 2 (sisa 3) masih penuh, hapus 3 (sisa 2) bisa bikin 1, hapus 4 bisa bikin 2.
4. **Trial = PRO.** Tidak ada batas khusus trial lagi (`TRIAL_LIMIT_REACHED` dan `TRIAL_LIMITS` dihapus).
5. Tiap kuota berdiri sendiri. Contoh: 2 klien dengan total 3 booking (kuota booking habis, kuota klien sisa 1): klien baru tetap bisa dibuat, tapi belum bisa dibuatkan booking.

## Catatan per resource

**Booking.** Semua status dihitung kecuali `CANCELLED` (jadi `INQUIRY` tetap menghabiskan kuota). Booking yang sudah punya pembayaran nggak bisa dihapus, tapi bisa dibatalkan (`CANCELLED`) untuk mengosongkan slot. Membuka kembali booking `CANCELLED` ke status lain dihitung sebagai booking aktif baru dan kena kuota (`BOOKING_LIMIT_REACHED` kalau penuh).

**Klien.** Klien baru yang dibuat otomatis oleh booking (nomor WA belum ada) ikut kuota; kalau penuh, booking dan klien sama-sama batal (satu transaksi). Booking untuk klien yang sudah ada (`customer_id` atau nomor WA yang sama) tidak menambah jumlah klien. **Menghapus booking tidak menghapus klien**, jadi akun free yang selalu memakai klien baru bisa kehabisan kuota klien lebih dulu daripada kuota booking; hapus klien (`DELETE /api/customers/:id`, `?force=true` kalau punya booking) untuk mengosongkannya.

**Checklist.** Template maksimal 5 untuk free. Item custom per booking: free tidak boleh menambah sama sekali. Yang tetap boleh untuk free: salinan template yang ikut saat booking dibuat, tombol "Tambahkan dari template" (`apply-template`), serta mengubah judul, mengurutkan, mencentang, dan menghapus item yang sudah ada.

**Modal.** Sama seperti checklist. Template maksimal 5 untuk free. Item custom per booking: free tidak boleh menambah sama sekali. Yang tetap boleh untuk free: salinan template yang ikut saat booking dibuat, tombol "Tambahkan dari template" (`apply-template`), serta mengubah nama / nominal, mengurutkan, dan menghapus item yang sudah ada. Nominal modal nggak dibatasi (modal > harga booking = rugi, tetap dicatat). Lihat [modal booking](../modal/overview.md).

**Biaya tambahan.** Yang dihitung hanya jenis biayanya (master, `/api/additional-costs`). Biaya yang sudah dipasang di booking (`additional_costs` di booking) tidak kena kuota ini. Akun free yang punya lebih dari 5 jenis (misal turun dari PRO) tetap bisa melihat, mengubah nama, dan menghapusnya.

**Workflow.** Maksimal 5 tahap untuk free. PRO tanpa batas dari plan, tapi batas pengaman **30 tahap** tetap berlaku untuk semua plan. Dua error dengan kode sama tapi bentuk beda: kuota plan = `403` dengan `details: { resource: "workflow", limit, plan }`, batas pengaman = `400` dengan `details: { max: 30 }`. Plan turun: tahap tetap, bisa diubah, diurutkan, dan dihapus; hanya membuat tahap baru yang ditolak.

**Paket.** Ikut sistem yang sama (sebelumnya punya pengecekan sendiri). Perilaku dan bentuk error tidak berubah, `details` ditambah `resource`.

## Menambah kuota untuk resource baru

1. Tambah key di `PLAN_QUOTA.FREE` dan `PLAN_QUOTA.PRO` (`config/plan-quota.js`) dan kode error di `QUOTA_ERROR_CODES`.
2. Di service pembuatnya: `assertQuota(user, "<key>", jumlahSaatIni)` tepat sebelum membuat data. Jangan dipanggil di update / delete.
3. Pastikan route-nya tidak diberi `requireActivePlanForWrites` (middleware itu menolak semua penulisan akun expired, jadi kuota free nggak pernah terpakai).

## Keterbatasan

Pengecekan dilakukan dengan menghitung data lalu membuat data. Dua permintaan yang tepat bersamaan dari akun free bisa sama-sama lolos dan melewati batas 1 data. Dampaknya kecil dan data berlebih itu tetap bisa dikelola (aturan 2).
