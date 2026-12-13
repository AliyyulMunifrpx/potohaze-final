# Get Invoice

`GET /api/bookings/:id/payments/:paymentId/invoice`

Auth: Cookie sesi (login). Selalu boleh, nggak butuh trial / PRO aktif (sama seperti `GET` payment lain).

Data invoice untuk **satu pembayaran**. Backend hanya mengirim data; frontend yang menampilkan dan mencetak / mengubahnya jadi PDF.

## Jenis invoice

Ditentukan dari `type` pembayaran itu sendiri (bukan dari input):

| `invoice.type` | Invoice         |
| -------------- | --------------- |
| `DP`           | Invoice DP      |
| `INSTALLMENT`  | Invoice cicilan |
| `FULL`         | Invoice lunas   |

## Request

Path:

| Param       | Tipe   | Aturan                         |
| ----------- | ------ | ------------------------------ |
| `id`        | string | id booking (ULID, 26 karakter) |
| `paymentId` | string | id pembayaran (uuid)           |

Query:

| Param | Tipe   | Wajib | Aturan                                                                                                |
| ----- | ------ | ----- | ----------------------------------------------------------------------------------------------------- |
| `tz`  | string | tidak | nama zona IANA (mis. `Asia/Makassar`), menimpa zona akun. Hanya mengubah field `timezone` di response |

## Response sukses

`200 OK`

```json
{
  "data": {
    "invoice": {
      "number": "INV-5YNPQD9A-002",
      "type": "INSTALLMENT",
      "issued_at": "2026-12-05T03:00:00.000Z"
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
      {
        "kind": "PACKAGE",
        "name": "Wisuda Silver",
        "price": 300000,
        "note": null
      },
      {
        "kind": "ADDITIONAL_COST",
        "name": "Cetak foto",
        "price": 100000,
        "note": "2 cetak"
      }
    ],
    "payment": {
      "id": "00000000-0000-4000-8000-000000000002",
      "payment_no": "002",
      "payment_at": "2026-12-05T03:00:00.000Z",
      "paid": 100000,
      "type": "INSTALLMENT",
      "note": null
    },
    "previous_payments": [
      {
        "payment_no": "001",
        "payment_at": "2026-12-01T03:00:00.000Z",
        "paid": 150000,
        "type": "DP"
      }
    ],
    "summary": {
      "total_price": 450000,
      "paid_before": 150000,
      "paid": 100000,
      "paid_total": 250000,
      "remaining": 200000,
      "remaining_dp": 50000,
      "remaining_installment": 150000,
      "is_paid_off": false
    }
  }
}
```

### Penjelasan field

- `invoice.number`: **diturunkan, tidak disimpan**: `INV-` + 8 karakter terakhir id booking (huruf besar) + `-` + `payment_no`. Tetap sama selama `payment_no` nggak berubah.
- `invoice.issued_at`: sama dengan `payment.payment_at` (ISO UTC). Format ke `timezone` di frontend.
- `business`: dari data bisnis user (`/api/business`). Semua field `null` kalau belum diisi; frontend perlu menyembunyikan baris yang kosong.
- `client`: salinan data di booking. `email`, `instagram`, `address` hanya terisi kalau booking terhubung ke data klien (`customer`), selain itu `null`.
- `items`: paket (snapshot nama dan harga saat booking dibuat) lalu biaya tambahan. Jumlah harganya sama dengan `summary.total_price`.
- `previous_payments`: pembayaran yang urutannya **sebelum** pembayaran ini (urut `payment_at`, lalu `payment_no`). Kosong untuk pembayaran pertama.
- `summary`: dihitung **sampai pembayaran ini**:
  - `paid_before`: jumlah pembayaran sebelumnya
  - `paid`: nominal pembayaran ini
  - `paid_total` = `paid_before` + `paid`
  - `remaining` = `total_price` - `paid_total`
  - `remaining_dp` = `dp_amount` booking dikurangi pembayaran bertipe DP sampai titik ini (0 kalau `dp_amount` kosong); `remaining_installment` = `max(0, remaining - remaining_dp)`. Lihat [payment](../booking/payment-overview.md#sisa-tagihan)
  - `is_paid_off` = `remaining <= 0`

## Perilaku

- Invoice dihitung ulang setiap dibuka, nggak ada snapshot. Kalau `total_price` booking berubah (biaya tambahan ditambah / dihapus) atau `payment_at` pembayaran diedit, isi invoice lama ikut berubah.
- Jenis invoice ikut `type` pembayaran. Pembayaran bertipe `DP` yang kebetulan melunasi semuanya tetap berjenis DP; lihat `summary.is_paid_off` kalau frontend mau menandainya lunas.

## Error

| Status | Code                               | Kapan                                                                         |
| ------ | ---------------------------------- | ----------------------------------------------------------------------------- |
| 400    | pesan validasi                     | `id` bukan ULID, `paymentId` bukan uuid, atau `tz` bukan zona IANA yang valid |
| 401    | `UNAUTHORIZED` / `SESSION_EXPIRED` | Belum login / sesi habis                                                      |
| 404    | `BOOKING_NOT_FOUND`                | Booking nggak ada / bukan milik user                                          |
| 404    | `PAYMENT_NOT_FOUND`                | Pembayaran nggak ada di booking itu                                           |
