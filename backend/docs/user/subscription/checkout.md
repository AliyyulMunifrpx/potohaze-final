# Checkout

`POST /api/subscription/checkout`

Auth: cookie. Selalu boleh (termasuk akun baru, trial, expired). Tanpa `requireActivePlan`.

Mulai pembelian PRO. Server membuat order + permintaan bayar di Fintar, lalu mengembalikan `checkout_url`: halaman bayar milik Fintar (QRIS / Virtual Account). Frontend **mengarahkan** user ke URL itu (bukan popup).

## Request

Body (JSON):

| Field | Tipe | Wajib | Keterangan |
| --- | --- | --- | --- |
| `plan_code` | string | ya | `PRO_30` atau `PRO_365` (lihat [get-plans](get-plans.md)) |

Harga, durasi, dan metode bayar **tidak bisa** dikirim client (field lain ditolak `400`). Semuanya dari config server (`config/billing.js`) dan harga + durasi di-snapshot ke order.

Metode bayar: `PRO_30` hanya **QRIS** (biaya Virtual Account flat Rp 5.000 terlalu besar untuk Rp 20.000); `PRO_365` semua metode yang aktif di akun Fintar (QRIS + Virtual Account).

## Response sukses

`201 Created` untuk order baru, `200 OK` kalau order `PENDING` yang sama dipakai ulang (paket sama, masa bayar masih ±10 menit atau lebih):

```json
{
  "data": {
    "id": "SUB-6f1c2d3e-8a4b-4c7d-9e10-2b3c4d5e6f70",
    "plan_code": "PRO_30",
    "plan_name": "PRO 30 hari",
    "days": 30,
    "amount": 20000,
    "status": "PENDING",
    "payment_type": null,
    "checkout_url": "https://pay.fintar.id/c/payreq_...",
    "expires_at": "2026-12-05T04:00:00.000Z",
    "paid_at": null,
    "applied_ends_at": null,
    "created_at": "2026-12-04T04:00:00.000Z"
  }
}
```

Arahkan user: `window.location.href = data.checkout_url`. `expires_at` = batas masa bayar (24 jam). Setelah user membayar dan kembali ke aplikasi, ikuti polling di [get-order](get-order.md). Kalau env `FINTAR_RETURN_URL` diisi, Fintar mengembalikan user ke URL itu dengan `?order_id=<id order>` supaya halaman tujuan tahu order mana yang di-polling.

`snap_token` dan `redirect_url` (versi Midtrans) **sudah tidak ada**.

## Error

| Status | Code | Kapan |
| --- | --- | --- |
| 400 | pesan validasi | `plan_code` kosong / asing, atau ada field lain |
| 409 | `PLAN_ALREADY_PERMANENT` | akun PRO permanen, nggak ada yang perlu dibeli |
| 429 | `TOO_MANY_PENDING_ORDERS` | ≥ 10 order menunggu bayar dalam 24 jam terakhir |
| 500 | `PAYMENT_NOT_CONFIGURED` | `FINTAR_API_KEY` belum diisi / formatnya salah (harus `ft_test_...` atau `ft_live_...`) |
| 502 | `PAYMENT_GATEWAY_ERROR` / `PAYMENT_GATEWAY_UNAVAILABLE` | Fintar menolak / nggak bisa dihubungi; order itu ditandai `FAILED`, aman diulang |
