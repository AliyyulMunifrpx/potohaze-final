# Delete Additional Cost

`DELETE /api/additional-costs/:id`

Auth: login (cookie). Tanpa cek plan: akun free juga boleh.

Hapus jenis biaya tambahan. **Boleh dihapus walau masih dipakai booking.** Nama dan harga sudah disalin ke baris biaya di tiap booking, jadi booking, `total_price`, invoice, dan laporan keuangan **tidak berubah**. Baris di booking yang template-nya dihapus berubah jadi biaya custom: `additional_cost_id: null`, `is_custom: true` (namanya lalu boleh diedit, lihat [update-booking-cost](../booking/update-booking-cost.md)).

## Request

Path: `id` (uuid jenis biaya).

## Response sukses

`200 OK`

```json
{ "data": "OK" }
```

## Error

| Status | Code                        | Kapan                                    |
| ------ | --------------------------- | ---------------------------------------- |
| 400    | pesan validasi              | `id` bukan uuid                          |
| 404    | `ADDITIONAL_COST_NOT_FOUND` | Jenis biaya nggak ada / bukan milik user |

## Catatan frontend

- Kode `ADDITIONAL_COST_IN_USE` **sudah tidak ada**: hapus FE yang menanganinya. Konfirmasi hapus cukup bilang "Booking yang sudah memakai biaya ini tidak berubah".
- Menghapus jenis membebaskan kuota akun free (maks 7 jenis).
- Template yang sudah dihapus tidak bisa dipasang lagi ke booking (`404 ADDITIONAL_COST_NOT_FOUND`).
