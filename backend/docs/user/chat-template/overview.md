# Template chat

Template pesan WhatsApp ke klien. Isinya teks bebas dengan placeholder seperti `{panggilan}` atau `{sisa}`. Di detail booking ada tombol (minta DP, follow up, dst); tiap tombol memakai template berjenis (`kind`) yang sesuai. Saat tombol ditekan, FE memanggil endpoint **render**, dan backend mengisi placeholder dari data booking.

## Alur FE

1. Editor template: `GET /api/chat-templates/placeholders` untuk daftar placeholder + jenis template.
2. Tombol di detail booking: `GET /api/chat-templates?kind=DP_REQUEST` untuk template tombol itu.
3. Tombol ditekan: `GET /api/bookings/:id/chat-templates/:templateId/render` -> tampilkan `text`, peringatkan kalau `missing` tidak kosong, lalu buka `https://wa.me/<nomor>?text=<text>`.
4. Tombol tagih piutang di data klien / dashboard "klien belum lunas": `GET /api/chat-templates?kind=PAYMENT_REMINDER`, lalu `GET /api/customers/:id/chat-templates/:templateId/render` (id klien = `unpaid_clients[].customer_id`). Sama seperti langkah 3, tapi diisi dari piutang **semua** booking klien itu. Angka bayar (`{total}`, `{dibayar}`, `{sisa}`, ...) diisi dari semua booking klien yang belum lunas; placeholder khusus satu sesi (`{tanggal}`, `{paket}`, ...) nggak terisi (masuk `missing`).

## Aturan

- Template **milik user** (bisa diubah / dihapus) dan template **bawaan** buatan super admin (`source: "SYSTEM"`, hanya baca, muncul untuk semua user selama aktif). Mau mengubah bawaan: salin isinya jadi template baru.
- **Kuota template milik user**: akun free maksimal **7**, trial / PRO maksimal **100** (batas pengaman). Template aktif maupun nonaktif dihitung, template bawaan super admin nggak. Kuota hanya dicek saat **membuat**: template yang sudah ada tetap bebas diubah, dinonaktifkan, dan dihapus (juga kalau plan turun dan jumlahnya melebihi batas; mau membuat baru = hapus dulu sampai di bawah batas). Kuota akun ada di `limits.chat_template` pada `GET /api/subscription`. Isi pesan maksimal 2000 karakter.
- Nama dalam `{kurung}` yang tidak dikenal ditolak saat simpan (`CHAT_TEMPLATE_UNKNOWN_PLACEHOLDER`), supaya typo seperti `{nma}` ketahuan.
- `kind`: `DP_REQUEST`, `FOLLOW_UP`, `PAYMENT_REMINDER`, `SESSION_REMINDER`, `SEND_INVOICE`, `SEND_GALLERY`, `THANK_YOU`, `GENERAL`. Daftarnya ada di `src/config/chat-template.js`; menambah jenis baru tidak butuh migration.
- Semua akun login boleh membuat (sampai kuota), mengubah, dan menghapus template; nggak butuh trial / PRO. `GET` dan render juga selalu boleh.
- Render tidak menyimpan apa pun.

## Endpoint

| Method | URL                                                    | Doc                                                                  |
| ------ | ------------------------------------------------------ | -------------------------------------------------------------------- |
| GET    | `/api/chat-templates/placeholders`                     | [placeholders.md](placeholders.md)                                   |
| GET    | `/api/chat-templates`                                  | [list-chat-templates.md](list-chat-templates.md)                     |
| GET    | `/api/chat-templates/:id`                              | [get-chat-template.md](get-chat-template.md)                         |
| POST   | `/api/chat-templates`                                  | [create-chat-template.md](create-chat-template.md)                   |
| PATCH  | `/api/chat-templates/:id`                              | [update-chat-template.md](update-chat-template.md)                   |
| DELETE | `/api/chat-templates/:id`                              | [delete-chat-template.md](delete-chat-template.md)                   |
| GET    | `/api/bookings/:id/chat-templates/:templateId/render`  | [render-chat-template.md](render-chat-template.md)                   |
| GET    | `/api/customers/:id/chat-templates/:templateId/render` | [render-customer-chat-template.md](render-customer-chat-template.md) |
| GET    | `/api/admin/chat-templates`                            | [admin-list-chat-templates.md](admin-list-chat-templates.md)         |
| GET    | `/api/admin/chat-templates/:id`                        | [admin-get-chat-template.md](admin-get-chat-template.md)             |
| POST   | `/api/admin/chat-templates`                            | [admin-create-chat-template.md](admin-create-chat-template.md)       |
| PATCH  | `/api/admin/chat-templates/:id`                        | [admin-update-chat-template.md](admin-update-chat-template.md)       |
| DELETE | `/api/admin/chat-templates/:id`                        | [admin-delete-chat-template.md](admin-delete-chat-template.md)       |

Rekening untuk `{rekening}`: lihat [../bank-account/overview.md](../bank-account/overview.md). DP diminta untuk `{dp}`: lihat [../booking/dp-amount.md](../booking/dp-amount.md).

## Objek Template

```json
{
  "id": "10000000-0000-4000-8000-000000000003",
  "kind": "DP_REQUEST",
  "name": "Minta DP",
  "body": "Halo {panggilan}, untuk mengamankan jadwal {tanggal} mohon DP {dp} ke:\n{rekening}",
  "is_active": true,
  "sort_order": 0,
  "created_at": "2026-12-02T01:00:00.000Z",
  "updated_at": "2026-12-02T01:00:00.000Z",
  "source": "OWN",
  "is_editable": true
}
```

`source`: `OWN` (milik user) atau `SYSTEM` (bawaan). `is_editable` false untuk `SYSTEM`.

## Error umum

| Status | Code                                | Arti                                                                     |
| ------ | ----------------------------------- | ------------------------------------------------------------------------ |
| 401    | `UNAUTHORIZED` / `SESSION_EXPIRED`  | belum login / sesi habis                                                 |
| 404    | `CHAT_TEMPLATE_NOT_FOUND`           | template nggak ada, bukan milik user, atau template bawaan yang nonaktif |
| 403    | `CHAT_TEMPLATE_READONLY`            | mengubah / menghapus template bawaan                                     |
| 400    | `CHAT_TEMPLATE_UNKNOWN_PLACEHOLDER` | ada `{nama}` yang tidak dikenal, `details.unknown` berisi daftarnya      |
| 403    | `CHAT_TEMPLATE_LIMIT_REACHED`       | kuota template habis, `details: { resource, limit, plan }`               |
| 400    | pesan validasi Joi                  | body / param tidak valid                                                 |
