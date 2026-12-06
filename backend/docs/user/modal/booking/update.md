# PATCH /api/bookings/:id/modal/:itemId

**Auth**: cookie. Semua akun boleh (termasuk free, nggak kena kuota).

Ubah nama dan / atau nominal item di booking ini.

| Field    | Tipe                  | Wajib |
| -------- | --------------------- | ----- |
| `name`   | string 1–150          | tidak |
| `amount` | integer 0–500.000.000 | tidak |

Minimal satu field. Response 200: seluruh modal terbaru (`items` + `summary`).

Error: `404 BOOKING_NOT_FOUND`, `404 MODAL_ITEM_NOT_FOUND` (termasuk item milik booking lain), pesan validasi.
