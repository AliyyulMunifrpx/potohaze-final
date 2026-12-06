# DP yang diminta (`dp_amount`) dan status DP

Booking punya field opsional `dp_amount`: DP yang diminta ke klien (rupiah). Dipakai untuk placeholder `{dp}` di [template chat](../chat-template/overview.md) dan untuk menandai DP sudah lunas atau belum.

## Field di request

Berlaku di `POST /api/bookings` dan `PATCH /api/bookings/:id`:

| Field       | Tipe            | Wajib | Aturan                                                                                                                                                                   |
| ----------- | --------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `dp_amount` | integer \| null | tidak | 1–500.000.000. `null` = belum ditentukan / hapus DP yang diminta. Tidak boleh melebihi `total_price` booking, dan (saat edit) tidak boleh di bawah DP yang sudah dibayar |

Booking lama punya `dp_amount: null`.

## Field baru di response detail booking

`GET /api/bookings/:id` (dan semua response yang mengembalikan detail booking) sekarang menambah:

| Field                   | Isi                                                                                                                                             |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `dp_amount`             | DP yang diminta, `null` kalau belum ditentukan                                                                                                  |
| `dp_paid`               | Jumlah pembayaran bertipe `DP`                                                                                                                  |
| `dp_remaining`          | `max(0, dp_amount - dp_paid)`; `null` kalau `dp_amount` belum ditentukan                                                                        |
| `dp_is_paid_off`        | `true` kalau `dp_remaining` = 0; `null` kalau `dp_amount` belum ditentukan                                                                      |
| `remaining_dp`          | sama dengan `dp_remaining`, tapi `0` (bukan `null`) kalau `dp_amount` belum ditentukan. Satu set dengan `remaining` dan `remaining_installment` |
| `remaining_installment` | sisa jatah cicilan: `remaining - remaining_dp`. `remaining` = `remaining_dp` + `remaining_installment`                                          |

```json
{
  "dp_amount": 200000,
  "dp_paid": 150000,
  "dp_remaining": 50000,
  "dp_is_paid_off": false
}
```

## `dp_amount` = batas pembayaran DP

`dp_amount` adalah **batas maksimal** total pembayaran bertipe `DP` untuk booking ini:

- Pembayaran `DP` yang membuat total DP melewati `dp_amount` ditolak `400 DP_EXCEEDS_LIMIT` (pas sama dengan `dp_amount` boleh). Berlaku untuk tambah dan ubah (nominal / tipe) pembayaran.
- `dp_amount` belum diisi (`null`) -> pembayaran `DP` ditolak `400 DP_AMOUNT_NOT_SET`. Isi `dp_amount` dulu. Cicilan (`INSTALLMENT`) dan pelunasan (`FULL`) nggak dibatasi `dp_amount`.
- Sisanya adalah **jatah cicilan** = `total_price` - `dp_amount` (`dp_amount` kosong dihitung 0). Pembayaran `INSTALLMENT` + `FULL` nggak boleh melewati jatah ini: `400 INSTALLMENT_EXCEEDS_LIMIT`. Dengan begitu DP yang belum dibayar selalu masih muat di sisa total.
- `dp_amount` nggak boleh diedit ke bawah DP yang sudah dibayar (`null` dihitung 0): `400 DP_BELOW_PAID`. Sebaliknya nggak boleh dinaikkan sampai jatah cicilan lebih kecil dari cicilan + pelunasan yang sudah dibayar: `400 DP_AMOUNT_TOO_HIGH`.
- Data lama yang DP-nya sudah melebihi `dp_amount` dibiarkan; mengedit catatan / tanggal pembayaran itu atau mengirim ulang `dp_amount` yang sama tetap boleh.

## Cara DP dilacak

- Dihitung tiap dibaca, nggak ada status yang disimpan.
- **Hanya pembayaran bertipe `DP`** yang mengurangi DP. Kalau klien membayar DP lewat pembayaran bertipe `INSTALLMENT` atau `FULL`, itu tidak dihitung sebagai DP (tetap masuk `paid` / `remaining` total).
- Kelebihan DP (dibayar > diminta) tidak jadi minus: `dp_remaining` tetap 0.
- Placeholder `{dp}` di template = `dp_remaining` (DP yang masih kurang), bukan `dp_amount` penuh.
- Kalau total booking turun setelah `dp_amount` diisi (biaya tambahan dihapus) sampai di bawah `dp_amount`, nilainya dibiarkan; `dp_remaining` tetap dihitung dari `dp_amount`.

## Error baru

| Status | Code                 | Kapan                                                                                                                                                            |
| ------ | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 400    | `DP_EXCEEDS_TOTAL`   | `dp_amount` lebih besar dari total booking, atau ganti paket membuat total jadi lebih kecil dari `dp_amount`. `details.total_price` berisi total                 |
| 400    | `DP_BELOW_PAID`      | `dp_amount` diedit ke bawah DP yang sudah dibayar. `details.dp_paid` berisi jumlah DP terbayar                                                                   |
| 400    | `DP_AMOUNT_TOO_HIGH` | `dp_amount` dinaikkan sampai `total_price` - `dp_amount` lebih kecil dari cicilan + pelunasan yang sudah dibayar. `details: { max_dp_amount, installment_paid }` |

Error pembayaran (`DP_EXCEEDS_LIMIT`, `DP_AMOUNT_NOT_SET`, `INSTALLMENT_EXCEEDS_LIMIT`): lihat [payment](payment-overview.md).
