# Start Trial

`POST /api/subscription/start-trial`

Auth: cookie

Mulai trial 7 hari. Cuma bisa sekali, hanya dari akun yang masih `plan = NONE`. Trial dan PRO diperlakukan sama (kuota PRO). Mau lanjut sesudahnya: [checkout](checkout.md).

## Request

Tanpa body.

## Response sukses

`200 OK`

```json
{
  "data": {
    "plan": "TRIAL",
    "status": "TRIAL",
    "trial_ends_at": "2026-12-11T03:27:00.000Z",
    "pro_ends_at": null,
    "ends_at": "2026-12-11T03:27:00.000Z",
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

## Error

| Status | Code                  | Kapan                                                        |
| ------ | --------------------- | ------------------------------------------------------------ |
| 409    | `TRIAL_NOT_AVAILABLE` | Akun sudah pernah trial atau sudah punya plan (bukan `NONE`) |

## Catatan frontend

- Tombol "Coba gratis 7 hari" cuma ditampilkan kalau `status === "NONE"`.
- Aman dari klik ganda: request kedua dapat `TRIAL_NOT_AVAILABLE`, abaikan saja kalau status sudah `TRIAL`.
