# Get Order

`GET /api/subscription/orders/:id`

Auth: cookie. Selalu boleh.

Status satu order. Dipakai **polling** oleh frontend setelah user membayar di Snap: webhook Midtrans bisa tiba beberapa detik kemudian, jadi kalau order masih `PENDING` / `FAILED`, status ditanyakan langsung ke Midtrans (paling sering sekali per 3 detik per order). Kalau Midtrans sedang bermasalah, endpoint ini **tetap sukses** dengan data tersimpan, tinggal polling lagi.

## Request

| Param | Tipe                   | Keterangan                        |
| ----- | ---------------------- | --------------------------------- |
| `id`  | string (`SUB-` + uuid) | `id` dari [checkout](checkout.md) |

## Response sukses

`200 OK`

```json
{
  "data": {
    "order": {
      "id": "SUB-6f1c2d3e-8a4b-4c7d-9e10-2b3c4d5e6f70",
      "plan_code": "PRO_30",
      "plan_name": "PRO 30 hari",
      "days": 30,
      "amount": 20000,
      "status": "PAID",
      "payment_type": "bank_transfer",
      "snap_token": null,
      "redirect_url": null,
      "expires_at": "2026-12-05T04:00:00.000Z",
      "paid_at": "2026-12-04T04:03:21.114Z",
      "applied_ends_at": "2027-01-03T04:03:21.114Z",
      "created_at": "2026-12-04T04:00:00.000Z"
    },
    "subscription": {
      "plan": "PRO",
      "status": "ACTIVE",
      "trial_ends_at": null,
      "pro_ends_at": "2027-01-03T04:03:21.114Z",
      "ends_at": "2027-01-03T04:03:21.114Z",
      "days_left": 30,
      "limits": {
        "booking": null,
        "customer": null,
        "checklist_template": null,
        "booking_checklist_item": null,
        "package": 15,
        "modal_template": null,
        "booking_modal_item": null
      }
    }
  }
}
```

- `applied_ends_at` = `pro_ends_at` akun setelah order ini dihitung; `null` kalau order lunas tapi nggak ada yang diubah (akun sudah PRO permanen) atau belum lunas.
- `subscription` selalu data terbaru, jadi begitu `order.status === "PAID"` frontend bisa langsung update cache.
- Polling berhenti kalau `order.status` bukan `PENDING`. `FAILED` bisa kembali `PENDING` / `PAID` kalau user mencoba lagi di Snap yang sama.

## Error

| Status | Code              | Kapan                                  |
| ------ | ----------------- | -------------------------------------- |
| 400    | pesan validasi    | `id` bukan format `SUB-...`            |
| 404    | `ORDER_NOT_FOUND` | order nggak ada / bukan milik akun ini |
