# POST /api/public/booking-forms/:slug/requests

**Auth**: tanpa (Origin harus dari `FRONTEND_URL`). Batas 5/jam per IP.

| Field | Wajib | Keterangan |
|---|---|---|
| `name` | ya | maks 100 |
| `whatsapp` | ya | 8–20 karakter angka/`+`/spasi/`-`; disimpan ternormalisasi (`+62 812-…` → `0812…`) |
| `instagram` | tidak | `@nama`, nama, atau URL profil; dinormalisasi |
| `package_id` | ya | uuid paket publik (aktif + `show_public`) milik fotografer pemilik form |
| `session_type` | ya | maks 100 |
| `number_of_people` | ya | bulat 1–100000 |
| `university_or_agency` | ya | maks 150 (booking biasa juga mewajibkannya; FE boleh menyarankan isi `-`) |
| `client_source` | ya | "tahu dari mana", maks 100. FE menyediakan pilihan (Instagram, TikTok, Teman/keluarga, Google, Lainnya + isian bebas, Lupa / tidak ingat); yang dikirim string biasa, backend tidak membatasi pilihan |
| `start_at` | ya | ISO dengan offset; harus di masa depan, maks 730 hari ke depan |
| `end_at` | tidak | harus setelah `start_at` |
| `location` | ya | maks 255 |
| `note` | tidak | maks 2000 |
| `turnstile_token` | ya | token widget Turnstile |
| `website` | tidak | **kolom jebakan**, sembunyikan di FE, biarkan kosong |

Field lain ditolak (400).

Sukses **201**:

```json
{ "data": { "received": true } }
```

Respons sengaja minimal (tanpa id). Kirim ganda yang identik dan masih menunggu juga 201 tanpa baris baru.

| Status | Kode |
|---|---|
| 400 | pesan validasi, `START_AT_IN_PAST`, `START_AT_TOO_FAR`, `INVALID_INSTAGRAM`, `CAPTCHA_FAILED` (`details.codes`) |
| 404 | `BOOKING_FORM_NOT_FOUND`, `PACKAGE_NOT_FOUND` (paket tidak ada / nonaktif / disembunyikan / milik akun lain) |
| 429 | `TOO_MANY_REQUESTS`, `FORM_FULL`, `REQUEST_LIMIT_REACHED` |
| 503 | `CAPTCHA_UNAVAILABLE`, `CAPTCHA_NOT_CONFIGURED` |
