# Delete Additional Cost

`DELETE /api/additional-costs/:id`

Auth: Bearer token. Butuh trial / PRO aktif.

Hapus jenis biaya tambahan. **Nggak bisa dihapus kalau masih dipakai booking**, supaya riwayat biaya di booking lama nggak rusak.

## Request

Path: `id` (uuid jenis biaya).

## Response sukses

`200 OK`

```json
{ "data": "OK" }
```

## Error

| Status | Code                                                   | Kapan                                                              |
| ------ | ------------------------------------------------------ | ------------------------------------------------------------------ |
| 400    | pesan validasi                                         | `id` bukan uuid                                                    |
| 404    | `ADDITIONAL_COST_NOT_FOUND`                            | Jenis biaya nggak ada / bukan milik user                           |
| 409    | `ADDITIONAL_COST_IN_USE`                               | Masih dipakai booking; `details.used_in_bookings` = jumlah booking |
| 403    | `PLAN_NOT_SELECTED` / `TRIAL_EXPIRED` / `PLAN_EXPIRED` | Akun nggak boleh menulis                                           |

## Catatan frontend

- Untuk `ADDITIONAL_COST_IN_USE`, tampilkan pesan seperti "Dipakai di 4 booking, hapus dari booking dulu".
