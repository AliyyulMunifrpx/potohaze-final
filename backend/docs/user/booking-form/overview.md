# Form booking publik

Klien fotografer bisa mengirim **permintaan booking** lewat link publik (tanpa login). Permintaan masuk ke **kotak masuk**, bukan langsung jadi booking. Fotografer menerima (jadi booking sungguhan) atau menolak.

## Kenapa kotak masuk, bukan langsung jadi booking

- Booking butuh data yang klien tidak tahu (`photographer_name`, `editor_name`, `deadline`).
- Spam tidak mencemari dashboard, kuota, dan pipeline: yang masuk cuma tabel `bookingRequest`.

## Alur

```
klien buka  GET  /api/public/booking-forms/:slug            → sapaan, identitas studio, paket aktif
klien kirim POST /api/public/booking-forms/:slug/requests   → { received: true }, notifikasi BOOKING_REQUEST ke fotografer
fotografer  GET  /api/booking-requests                      → kotak masuk
            POST /api/booking-requests/:id/accept           → jadi booking (status INQUIRY)
            POST /api/booking-requests/:id/reject           → ditolak
```

## Aturan PRO

Form publik hidup hanya kalau semuanya benar: form ada, `is_enabled`, akun `is_active`, akun trial/PRO aktif, akun punya slug, **dan ada minimal 1 paket publik** (aktif + `show_public`). Selain itu **404 `BOOKING_FORM_NOT_FOUND`** yang sama untuk semua alasan (tidak membocorkan kenapa).

- Dinamis, dicek tiap request (seperti compro): PRO habis = form mati, PRO lagi = hidup lagi. Semua paket disembunyikan/dinonaktifkan/dihapus = form mati, ada paket publik lagi = hidup lagi.
- Mengaktifkan form butuh trial/PRO (403 `PRO_REQUIRED`), slug akun (400 `PUBLIC_SLUG_REQUIRED`), dan minimal 1 paket publik (400 `NO_PUBLIC_PACKAGE`). Akun free boleh menyiapkan form (nonaktif).
- Kotak masuk (list, detail, tolak) tetap bisa dipakai setelah downgrade. Terima tetap memakai kuota booking plan biasa (free: 5 booking).

## Paket, form, dan compro digabung

Tidak ada halaman publik yang hanya berisi paket. Paket selalu tampil bersama form booking (dropdown pilih paket) atau sebagai satu bagian di compro.

- Paket punya flag `show_public` (bawaan `true`). Yang tampil publik: `is_active` **dan** `show_public`. Paket lain tetap internal.
- **Compro** (yang sedang tayang): respons publiknya memuat `packages` (paket publik, tanpa perlu PRO; `[]` kalau tidak ada) dan `booking_form: { slug } | null` (isi hanya kalau form aktif, akun PRO, dan ada paket publik). Desain bagian paket/form mengikuti template compro, dirender di FE. Compro tidak wajib memakai keduanya: tidak ada paket = `packages: []`, tidak ada form = `booking_form: null`; FE menyembunyikan bagiannya.
- **Tanpa compro**: FE membuka form standalone (`GET /api/public/booking-forms/:slug`) dengan desain bawaan FE.
- **Satu slug untuk semuanya**: compro dan form memakai slug akun yang sama (`PATCH /api/business` `{ slug }`), jadi satu alamat publik, misalnya `/hann`. FE di `/[slug]`: panggil `GET /api/public/company-profiles/:slug` dulu; `200` = tampilkan compro (paket + form di dalamnya); `404` = panggil `GET /api/public/booking-forms/:slug`; `200` = tampilkan halaman form standalone; `404` = halaman tidak ada. Compro di-unpublish / terkunci otomatis jatuh ke form standalone.
- Form di compro memakai endpoint yang sama dengan standalone (`GET` dan `POST /api/public/booking-forms/:slug[/requests]`).

## Anti-spam (berlapis)

| Lapis                   | Aturan                                   | Hasil                                          |
| ----------------------- | ---------------------------------------- | ---------------------------------------------- |
| Cloudflare Turnstile    | token wajib di body POST                 | 400 `CAPTCHA_FAILED`                           |
| Batas per IP            | POST 5/jam, GET 120/menit                | 429 `TOO_MANY_REQUESTS` + header `Retry-After` |
| Kolom jebakan `website` | harus kosong                             | terisi = sukses palsu, tidak disimpan          |
| Antrean penuh           | maks 100 menunggu per akun               | 429 `FORM_FULL`                                |
| Batas per jam per akun  | maks 30 permintaan masuk/jam             | 429 `TOO_MANY_REQUESTS`                        |
| Per nomor WA            | maks 5 menunggu per akun                 | 429 `REQUEST_LIMIT_REACHED`                    |
| Kirim ganda             | WA + paket + jadwal sama, masih menunggu | sukses tanpa baris baru                        |

Batas per IP disimpan di memori proses (per instance) dan butuh `app.set("trust proxy", 1)`. Batas per akun ada di DB.

## Turnstile

- Env: `TURNSTILE_SECRET_KEY`. **Production tanpa secret = 503 `CAPTCHA_NOT_CONFIGURED`** (aman bawaan). Di luar production tanpa secret, pengecekan dilewati.
- Cloudflare tidak terjangkau / error = 503 `CAPTCHA_UNAVAILABLE` (ditolak, bukan diloloskan).
- FE: pasang widget Turnstile (site key di FE), kirim tokennya sebagai `turnstile_token`. **Token sekali pakai**: setelah error apa pun, reset widget dan minta token baru.

## Urutan pengecekan POST

Validasi isi → kolom jebakan → form (404) → captcha → tanggal → instagram → paket → kirim ganda → batas → simpan → notifikasi.

## Tipe notifikasi baru

`BOOKING_REQUEST`: "Permintaan booking baru", `data: { request_id }`. Ikut ditandai dibaca saat permintaan diterima/ditolak.
