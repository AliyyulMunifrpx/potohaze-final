# Checkout

`POST /api/subscription/checkout`

Auth: cookie. Selalu boleh (termasuk akun baru, trial, expired). Tanpa `requireActivePlan`.

Mulai pembelian PRO. Server membuat order + transaksi Snap di Midtrans, lalu mengembalikan token untuk membuka popup bayar.

## Request

Body (JSON):

| Field       | Tipe   | Wajib | Keterangan                                                |
| ----------- | ------ | ----- | --------------------------------------------------------- |
| `plan_code` | string | ya    | `PRO_30` atau `PRO_365` (lihat [get-plans](get-plans.md)) |

Harga dan durasi **tidak bisa** dikirim client (field lain ditolak `400`). Dua-duanya diambil dari config server dan di-snapshot ke order.

## Response sukses

`201 Created` untuk order baru, `200 OK` kalau order `PENDING` yang sama dipakai ulang (paket sama, token masih berlaku minimal ±10 menit):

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
    "snap_token": "66e4fa55-fdac-4ef9-91b5-733b97d1b862",
    "redirect_url": "https://app.sandbox.midtrans.com/snap/v4/redirection/66e4fa55-...",
    "expires_at": "2026-12-05T04:00:00.000Z",
    "paid_at": null,
    "applied_ends_at": null,
    "created_at": "2026-12-04T04:00:00.000Z"
  }
}
```

Buka popup: `window.snap.pay(data.snap_token, {...})`, atau mode redirect: arahkan ke `data.redirect_url`. `expires_at` = batas halaman Snap (24 jam). Setelah user membayar, ikuti polling di [get-order](get-order.md).

## Error

| Status | Code                                                    | Kapan                                                                              |
| ------ | ------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| 400    | pesan validasi                                          | `plan_code` kosong / asing, atau ada field lain                                    |
| 409    | `PLAN_ALREADY_PERMANENT`                                | akun PRO permanen, nggak ada yang perlu dibeli                                     |
| 429    | `TOO_MANY_PENDING_ORDERS`                               | ≥ 10 order menunggu bayar dalam 24 jam terakhir                                    |
| 500    | `PAYMENT_NOT_CONFIGURED`                                | `MIDTRANS_SERVER_KEY` belum diisi                                                  |
| 502    | `PAYMENT_GATEWAY_ERROR` / `PAYMENT_GATEWAY_UNAVAILABLE` | Midtrans menolak / nggak bisa dihubungi; order itu ditandai `FAILED`, aman diulang |
