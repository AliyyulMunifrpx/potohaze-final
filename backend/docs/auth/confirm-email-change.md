# POST /api/auth/confirm-email-change

Dipanggil **halaman konfirmasi di FE** saat user menekan tombol di halaman yang dibuka dari link email ganti email. **Auth**: tidak ada (token_hash adalah buktinya), tanpa cookie.

## Body

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `token_hash` | string | ya | dari query `?token_hash=` di link email (hex, kadang berawalan `pkce_`) |

Field lain ditolak 400. Akun yang diubah ditentukan token, bukan input.

## Response 200

Dua kemungkinan, dibedakan lewat `status`:

```json
{ "data": { "status": "WAITING_OTHER_EMAIL" } }
```
Link ini sah, tapi link di **email satunya** belum dikonfirmasi. FE: "Berhasil. Tinggal konfirmasi di email satunya lagi."

```json
{ "data": { "status": "EMAIL_CHANGED", "email": "baru@example.com" } }
```
Kedua link sudah dikonfirmasi, email akun sekarang `email`. FE: "Email berhasil diganti." lalu arahkan ke dashboard (kalau browser ini masih login) atau ke login (pakai email baru).

- **Tidak ada auto-login**, tidak ada cookie baru. Session yang dihasilkan verifikasi langsung dicabut.
- Session login yang sudah ada tidak diputus. Email di cookie lama ikut terbaca baru karena server selalu mengambil data akun dari Supabase di tiap request.
- Urutan klik (lama dulu / baru dulu) bebas. Response `no-store`.

## Error

| Status | Code | Arti | Aksi FE |
|---|---|---|---|
| 400 | `EMAIL_CHANGE_LINK_INVALID` | link kedaluwarsa / sudah dipakai / salah / sudah digantikan permintaan baru | tawarkan ulang dari Pengaturan -> ganti email |
| 400 | pesan validasi | `token_hash` kosong / format salah | |
| 403 | `ORIGIN_NOT_ALLOWED` | origin bukan frontend | cek konfigurasi |
| 502 | `AUTH_PROVIDER_ERROR` | Supabase bermasalah | coba lagi |

## Alur FE

Halaman `/auth/confirm-email-change?token_hash=...`:

1. Tampilkan tombol **"Konfirmasi ganti email"**. **Jangan** panggil API otomatis saat halaman dibuka: pemindai link di aplikasi email membuka link otomatis dan akan menghabiskan token sekali pakai (sama dengan reset password).
2. Tombol ditekan -> `POST /auth/confirm-email-change { token_hash }`.
3. Tampilkan hasil sesuai `status`; `EMAIL_CHANGE_LINK_INVALID` -> pesan "link tidak berlaku" + tombol ke pengaturan.
4. Setelah `EMAIL_CHANGED`, invalidate query `["me"]` supaya email baru tampil.
