# Get Booking Invoice

`GET /api/bookings/:id/invoice`

Auth: Cookie sesi (login). Selalu boleh, nggak butuh trial / PRO aktif (sama seperti `GET` lain).

Invoice **level booking**: tagihan ke klien. Bisa dibuka kapan saja, termasuk **sebelum ada pembayaran** (untuk menagih DP), dan di status booking apa pun. Kuitansi per pembayaran tetap ada di [get-invoice.md](get-invoice.md).

## Request

Path:

| Param | Tipe | Aturan |
| --- | --- | --- |
| `id` | string | id booking (ULID, 26 karakter) |

Query:

| Param | Tipe | Wajib | Aturan |
| --- | --- | --- | --- |
| `tz` | string | tidak | nama zona IANA (mis. `Asia/Makassar`), menimpa zona akun. Hanya mengubah field `timezone` di response |

## Response sukses

`200 OK`

```json
{
  "data": {
    "invoice": {
      "number": "INV-5YNPQD9A",
      "status": "PARTIAL",
      "generated_at": "2026-12-06T05:00:00.000Z"
    },
    "timezone": "Asia/Makassar",
    "business": {
      "name": "Hann Photo",
      "logo_url": "https://.../logo.png",
      "instagram": "hann.photo",
      "facebook": null,
      "tiktok": null,
      "whatsapp": "081100000000",
      "address": "Jl. Contoh No. 1",
      "google_link": null
    },
    "client": {
      "name": "Andi",
      "whatsapp": "081200000000",
      "client_source": "Instagram",
      "university_or_agency": "UGM",
      "email": "andi@example.com",
      "instagram": "andi",
      "address": "Jl. A"
    },
    "booking": {
      "id": "01HZX3Q7K4MFV9R2WTBE5YNPQD",
      "session_type": "Wisuda",
      "number_of_people": 2,
      "start_at": "2026-12-10T02:00:00.000Z",
      "end_at": "2026-12-10T04:00:00.000Z",
      "location": "Kampus"
    },
    "items": [
      { "kind": "PACKAGE", "name": "Wisuda Silver", "price": 300000, "note": null },
      { "kind": "ADDITIONAL_COST", "name": "Cetak foto", "price": 100000, "note": "2 cetak" }
    ],
    "payments": [
      {
        "id": "00000000-0000-4000-8000-000000000001",
        "payment_no": "001",
        "payment_at": "2026-12-01T03:00:00.000Z",
        "paid": 100000,
        "type": "DP",
        "note": null
      }
    ],
    "summary": {
      "total_price": 400000,
      "dp_amount": 150000,
      "paid_total": 100000,
      "remaining": 300000,
      "remaining_dp": 50000,
      "remaining_installment": 250000
    }
  }
}
```

### Penjelasan field

- `invoice.number`: **diturunkan, tidak disimpan**: `INV-` + 8 karakter terakhir id booking (huruf besar).
- `invoice.status`: diturunkan dari sisa tagihan:

  | Status | Kapan |
  | --- | --- |
  | `PAID` | `remaining <= 0` |
  | `UNPAID` | belum ada uang masuk (`paid_total = 0`) dan masih ada sisa |
  | `PARTIAL` | sudah ada uang masuk, masih ada sisa |

  `PAID` dicek **pertama**: booking senilai Rp 0 (paket 0, tanpa biaya tambahan) nggak ada yang ditagih, jadi `PAID` walau belum ada pembayaran.
- `invoice.generated_at`: waktu server saat invoice dibuka (ISO UTC). Format ke `timezone` di frontend.
- `business`, `client`, `booking`, `items`: sama persis dengan [kuitansi pembayaran](get-invoice.md#penjelasan-field). `items`: paket (snapshot nama dan harga saat booking dibuat) lalu biaya tambahan; jumlah harganya sama dengan `summary.total_price`.
- `payments`: semua pembayaran yang sudah masuk, urut `payment_at` lalu `payment_no`. Kosong kalau belum ada. `id` bisa dipakai untuk membuka kuitansinya.
- `summary` (semua dihitung dari data saat ini):
  - `total_price`: harga paket + biaya tambahan
  - `dp_amount`: DP yang diminta ke klien, `null` kalau belum ditentukan
  - `paid_total`: jumlah semua pembayaran (DP + cicilan + lunas)
  - `remaining` = `total_price` - `paid_total`
  - `remaining_dp` = `dp_amount` dikurangi pembayaran bertipe `DP` (0 kalau `dp_amount` kosong, nggak pernah minus)
  - `remaining_installment` = `max(0, remaining - remaining_dp)`

  Rumus sisa sama dengan [payment](../booking/payment-overview.md#sisa-tagihan), jadi angkanya selalu sama dengan yang tampil di halaman pembayaran.

## Perilaku

- Dihitung ulang setiap dibuka, nggak ada snapshot. Kalau `total_price` berubah (biaya tambahan ditambah / dihapus) atau pembayaran ditambah / diedit / dihapus, isi invoice ikut berubah.
- Nggak mengubah aturan pembayaran (POST / PATCH payment, `payment_at` default sekarang) dan nggak mengubah kuitansi per pembayaran.

## Error

| Status | Code | Kapan |
| --- | --- | --- |
| 400 | pesan validasi | `id` bukan ULID, atau `tz` bukan zona IANA yang valid |
| 401 | `UNAUTHORIZED` / `SESSION_EXPIRED` | Belum login / sesi habis |
| 404 | `BOOKING_NOT_FOUND` | Booking nggak ada / bukan milik user |
