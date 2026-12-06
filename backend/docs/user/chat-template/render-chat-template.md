# Render Chat Template

`GET /api/bookings/:id/chat-templates/:templateId/render`

Auth: Cookie sesi (login). Selalu boleh (tidak butuh trial / PRO aktif).

Mengisi template dengan data booking dan mengembalikan teks siap kirim. Tidak menyimpan apa pun. FE yang membuka WhatsApp (`https://wa.me/<nomor>?text=<text yang di-encode>`).

## Request

Path:

| Param        | Tipe   | Aturan                                           |
| ------------ | ------ | ------------------------------------------------ |
| `id`         | string | id booking (ULID, 26 karakter)                   |
| `templateId` | string | id template (uuid), milik user atau bawaan aktif |

Query:

| Param        | Tipe   | Wajib | Aturan                                                                           |
| ------------ | ------ | ----- | -------------------------------------------------------------------------------- |
| `payment_id` | string | tidak | uuid pembayaran untuk placeholder nota. Default: pembayaran terakhir booking itu |
| `tz`         | string | tidak | zona IANA (mis. `Asia/Makassar`), menimpa zona akun untuk format tanggal / jam   |

Contoh: `GET /api/bookings/01HZX3Q7K4MFV9R2WTBE5YNPQD/chat-templates/10000000-0000-4000-8000-000000000001/render`

## Response sukses

`200 OK`

```json
{
  "data": {
    "template": {
      "id": "10000000-0000-4000-8000-000000000001",
      "name": "Minta DP",
      "kind": "DP_REQUEST"
    },
    "text": "Halo Andi, untuk mengamankan jadwal Kamis, 10 Desember 2026 mohon DP Rp50.000 ke:\nBCA 1234567890 a.n. Hann",
    "missing": [],
    "payment_id": "20000000-0000-4000-8000-000000000002",
    "timezone": "Asia/Jakarta",
    "dp": {
      "dp_amount": 200000,
      "dp_paid": 150000,
      "dp_remaining": 50000,
      "dp_is_paid_off": false
    }
  }
}
```

- `text`: isi pesan. Placeholder yang datanya belum ada **dibiarkan** (mis. `{rekening}`) dan dicatat di `missing`.
- `missing`: daftar placeholder (tanpa kurung) yang belum bisa diisi, tanpa duplikat. FE sebaiknya memperingatkan user sebelum mengirim kalau tidak kosong, mis. "Rekening belum diisi" lalu arahkan ke pengaturan rekening.
- `payment_id`: pembayaran yang dipakai untuk placeholder nota; `null` kalau booking belum punya pembayaran.
- `dp`: status DP booking (lihat [dp-amount](../booking/dp-amount.md)), berguna untuk menampilkan "DP sudah lunas" di tombol.

Kapan placeholder masuk `missing`: `{dp}` kalau `dp_amount` belum diisi; `{rekening}` kalau belum ada rekening; `{link_drive}` kalau booking belum punya gallery; placeholder nota kalau belum ada pembayaran. Daftar lengkap isi tiap placeholder: [placeholders.md](placeholders.md).

## Error

| Status | Code                               | Kapan                                                                          |
| ------ | ---------------------------------- | ------------------------------------------------------------------------------ |
| 400    | pesan validasi                     | `id` bukan ULID, `templateId` / `payment_id` bukan uuid, atau `tz` tidak valid |
| 401    | `UNAUTHORIZED` / `SESSION_EXPIRED` | Belum login / sesi habis                                                       |
| 404    | `BOOKING_NOT_FOUND`                | Booking nggak ada / bukan milik user                                           |
| 404    | `CHAT_TEMPLATE_NOT_FOUND`          | Template nggak ada, milik user lain, atau bawaan nonaktif                      |
| 404    | `PAYMENT_NOT_FOUND`                | `payment_id` nggak ada di booking itu                                          |
