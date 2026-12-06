# Update Booking

`PATCH /api/bookings/:id`

Auth: cookie. Semua akun boleh (booking yang melebihi kuota setelah plan turun tetap bisa diedit).

Ubah sebagian field booking, termasuk `status` dan paket. Kirim hanya field yang berubah.

## Request

Path: `id` (ULID).

Body (JSON), minimal satu field:

| Field | Tipe | Aturan |
| --- | --- | --- |
| `name` | string | **dilarang** untuk booking yang punya klien (`customer_id` terisi), lihat Perilaku. Booking lama tanpa klien masih boleh |
| `client_source`, `session_type`, `photographer_name`, `editor_name` | string | sama seperti [create](create-booking.md) |
| `whatsapp` | string | sama seperti create |
| `status` | string | `INQUIRY`, `PENDING_DP`, `CONFIRMED`, `COMPLETED`, `CANCELLED`. `PENDING_DP` / `CONFIRMED` jadi `COMPLETED` otomatis kalau semua tahap workflow booking sudah selesai ([aturan](../pipeline/overview.md#selesai--booking-completed)) |
| `package_id` | uuid | paket aktif milik user |
| `number_of_people` | number | bilangan bulat ≥ 1 |
| `university_or_agency`, `location` | string | sama seperti create |
| `start_at`, `end_at`, `deadline` | ISO date | `end_at` harus setelah `start_at`, `deadline` harus setelah `end_at` (dicek terhadap nilai yang tersimpan kalau cuma salah satunya yang dikirim) |
| `dp_amount` | integer / null | lihat [dp-amount](dp-amount.md). Tidak boleh di bawah DP yang sudah dibayar |
| `note` | string / null | kosong atau null menghapus catatan |

Yang **tidak boleh** dikirim (ditolak 400): `total_price`, `package_price`, `package_name`, `user_id`.

```json
{ "status": "CONFIRMED", "location": "Gedung Pertemuan UGM" }
```

## Response sukses

`200 OK` — `{ "data": <Booking detail> }` (lihat [overview](overview.md#objek)).

## Perilaku

- Ganti `package_id` ke paket yang **berbeda**: `package_name` dan `package_price` di-snapshot ulang dan `total_price` dihitung ulang (biaya tambahan tetap dihitung).
- Kirim `package_id` yang sama dengan sekarang: nggak ada yang berubah, harga lama tetap dipakai walaupun harga paket di master sudah naik.
- **Nama ikut klien.** Booking yang punya klien nggak boleh dikirimi `name` (`400 BOOKING_NAME_FORBIDDEN`, `details: { customer_id, customer_name }`). Nama diubah lewat data klien (`PATCH /api/customers/:id`).
- **Deadline.** `deadline` harus setelah `end_at` (`400 INVALID_DEADLINE`). Dicek hanya kalau `deadline` atau `end_at` ikut dikirim, jadi booking lama yang deadline-nya sudah terlanjur salah tetap bisa diedit field lain.
- **Membuka kembali booking `CANCELLED`** (ubah `status` dari `CANCELLED` ke status lain) dihitung sebagai booking aktif baru, jadi kena kuota: akun free yang sudah punya 3 booking aktif ditolak `BOOKING_LIMIT_REACHED`. Pindah antar status aktif, atau mengedit booking yang masih `CANCELLED`, nggak kena kuota.

## Error

| Status | Code | Kapan |
| --- | --- | --- |
| 400 | pesan validasi | Nggak ada field, field salah, atau field terlarang dikirim |
| 404 | `BOOKING_NOT_FOUND` | Booking nggak ada / bukan milik user |
| 400 | `INVALID_TIME_RANGE` | `end_at` ≤ `start_at` |
| 404 | `PACKAGE_NOT_FOUND` | Paket nggak ada / bukan milik user |
| 400 | `PACKAGE_INACTIVE` | Paket nonaktif |
| 400 | `TOTAL_PRICE_TOO_LARGE` | Total baru melebihi batas |
| 400 | `INVALID_DEADLINE` | `deadline` sama dengan atau sebelum `end_at`. `details: { end_at, deadline }` |
| 400 | `BOOKING_NAME_FORBIDDEN` | `name` dikirim untuk booking yang punya klien |
| 400 | `DP_BELOW_PAID` | `dp_amount` baru lebih kecil dari DP yang sudah dibayar (`null` dihitung 0). `details: { dp_paid }` |
| 400 | `DP_EXCEEDS_TOTAL` | `dp_amount` lebih besar dari total booking |
| 400 | `DP_AMOUNT_TOO_HIGH` | `dp_amount` baru membuat jatah cicilan (`total_price` - `dp_amount`) lebih kecil dari cicilan + pelunasan yang sudah dibayar. `details: { max_dp_amount, installment_paid }` |
| 403 | `BOOKING_LIMIT_REACHED` | Membuka kembali booking `CANCELLED` saat kuota booking aktif penuh |
