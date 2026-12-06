# Get Subscription

`GET /api/subscription`

Auth: cookie

Status langganan akun yang sedang login. Dipakai untuk routing (onboarding / dashboard), banner masa aktif, dan kuota plan.

Kalau akun punya order pembayaran yang masih `PENDING` (dibuat dalam 7 hari terakhir), statusnya ditanyakan ke Midtrans lebih dulu (paling sering sekali per 30 detik per order). Jadi pembayaran yang notifikasinya terlewat tetap membuat akun jadi PRO begitu user membuka aplikasi. Kalau Midtrans sedang bermasalah, endpoint ini **tetap sukses** dengan data tersimpan. Lihat [overview](overview.md).

## Request

Tanpa body / parameter.

## Response sukses

`200 OK`

Trial berjalan:

```json
{
  "data": {
    "plan": "TRIAL",
    "status": "TRIAL",
    "trial_ends_at": "2026-12-02T03:27:00.000Z",
    "pro_ends_at": null,
    "ends_at": "2026-12-02T03:27:00.000Z",
    "days_left": 7,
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
```

PRO permanen (peninggalan token lama):

```json
{
  "data": {
    "plan": "PRO",
    "status": "ACTIVE",
    "trial_ends_at": "2026-12-02T03:27:00.000Z",
    "pro_ends_at": null,
    "ends_at": null,
    "days_left": null,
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
```

Akun belum pilih plan, atau trial / PRO sudah habis (`status` `NONE` / `EXPIRED`):

```json
{
  "data": {
    "plan": "TRIAL",
    "status": "EXPIRED",
    "trial_ends_at": "2026-11-20T03:27:00.000Z",
    "pro_ends_at": null,
    "ends_at": "2026-11-20T03:27:00.000Z",
    "days_left": null,
    "limits": {
      "booking": 3,
      "customer": 3,
      "checklist_template": 5,
      "booking_checklist_item": 0,
      "package": 1,
      "modal_template": 5,
      "booking_modal_item": 0
    }
  }
}
```

| Field       | Arti                                                                                                                                                                                                                                                                                                                               |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `plan`      | `NONE`, `TRIAL`, `PRO` (nilai tersimpan)                                                                                                                                                                                                                                                                                           |
| `status`    | `NONE`, `TRIAL`, `ACTIVE`, `EXPIRED` (sudah dihitung terhadap waktu sekarang)                                                                                                                                                                                                                                                      |
| `ends_at`   | Kapan masa aktif sekarang habis, `null` kalau permanen / belum mulai                                                                                                                                                                                                                                                               |
| `days_left` | Sisa hari (dibulatkan ke atas), `null` kalau permanen / expired / belum mulai                                                                                                                                                                                                                                                      |
| `limits`    | Kuota yang berlaku untuk akun ini per resource (`booking`, `customer`, `checklist_template`, `booking_checklist_item`, `package`, `modal_template`, `booking_modal_item`). `null` di sebuah resource = tanpa batas. Trial dan PRO memakai kuota PRO, `NONE` dan `EXPIRED` memakai kuota free. Lihat [kuota plan](../plan/quota.md) |

## Error

Lihat [daftar error auth](../auth/auto-refresh.md#kode-error-middleware).

## Catatan frontend

- Cocok jadi `useQuery(["subscription"])`; invalidate setelah start-trial, dan setelah order `PAID` (lihat [get-order](get-order.md)).
- `status === "NONE"` → halaman onboarding.
