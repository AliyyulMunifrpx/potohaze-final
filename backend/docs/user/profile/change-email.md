# POST /api/users/me/email

Minta ganti email akun. **Auth**: cookie. **Plan**: tidak dicek. **Tidak minta password.** **Akun yang memakai Google (Google saja, atau gabungan) tidak boleh ganti email**: `400 EMAIL_MANAGED_BY_GOOGLE`. Aturan lengkap: [account-rules.md](../auth/account-rules.md).

Supabase (dengan **Secure email change = ON**) mengirim **dua email**:

1. ke **email lama**, berisi link konfirmasi,
2. ke **email baru**, berisi link konfirmasi.

Email akun baru berganti **setelah kedua link dikonfirmasi** (urutan bebas). Sebelum itu email akun tetap yang lama dan login tetap memakai email lama.

## Body

| Field       | Tipe   | Wajib | Keterangan                                                         |
| ----------- | ------ | ----- | ------------------------------------------------------------------ |
| `new_email` | string | ya    | alamat valid, maks 254 karakter. Di-trim dan diubah ke huruf kecil |

```json
{ "new_email": "baru@example.com" }
```

## Response 200

```json
{ "data": { "status": "CONFIRMATION_SENT", "new_email": "baru@example.com" } }
```

FE: tampilkan "Kami mengirim link konfirmasi ke **email lama** dan **baru@example.com**. Email berganti setelah kamu menekan keduanya." Beri cooldown di tombol kirim.

## Error

| Status | Code                               | Arti                                                                                                                                                                                     |
| ------ | ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 400    | `EMAIL_MANAGED_BY_GOOGLE`          | akun ini login dengan Google (Google saja atau gabungan), email-nya ikut akun Google. FE: sembunyikan / disable tombol ganti email (lihat `auth.can_change_email` di `GET /api/auth/me`) |
| 400    | `EMAIL_SAME_AS_CURRENT`            | sama dengan email sekarang (huruf besar / kecil tidak dibedakan)                                                                                                                         |
| 400    | `EMAIL_INVALID`                    | ditolak Supabase sebagai alamat tidak valid                                                                                                                                              |
| 400    | pesan validasi                     | `new_email` kosong / bukan email / terlalu panjang / field asing                                                                                                                         |
| 409    | `EMAIL_ALREADY_REGISTERED`         | email itu sudah dipakai akun lain                                                                                                                                                        |
| 429    | `EMAIL_RATE_LIMITED`               | terlalu sering minta email (batas pengiriman Supabase)                                                                                                                                   |
| 401    | `SESSION_EXPIRED` / `UNAUTHORIZED` | belum login / session habis                                                                                                                                                              |
| 502    | `AUTH_PROVIDER_ERROR`              | Supabase bermasalah (termasuk gagal membaca jenis akun), coba lagi                                                                                                                       |
| 500    | `SUPABASE_ENV_MISSING`             | `SUPABASE_URL` / `SUPABASE_ANON_KEY` belum diisi di server                                                                                                                               |

## Catatan

- `409 EMAIL_ALREADY_REGISTERED` memberi tahu user yang sedang login bahwa email itu terdaftar. Itu disengaja (ia perlu tahu kenapa gagal); endpoint ini butuh login jadi tidak bisa dipakai untuk menyisir email sembarangan dari luar.
- Meminta ganti email lagi sebelum selesai **menggantikan** permintaan sebelumnya; link lama jadi tidak berlaku.
- Link kedaluwarsa mengikuti pengaturan OTP expiry Supabase (bawaan 1 jam).
- Backend memanggil REST Supabase `PUT /auth/v1/user` memakai access token user. Lihat [profile-setup.md](../setup/profile-setup.md).
- Jenis akun dibaca dari Supabase (daftar identitas login) setiap kali endpoint ini dipanggil, bukan dari kolom di database kita, jadi selalu mengikuti kondisi terbaru.
- Kenapa Google diblokir: login Google terikat ke akun Google, bukan ke alamat email. Kalau email diubah di sini, email akun dan email Google jadi beda dan perilaku Supabase pada login Google berikutnya tidak terdokumentasi (belum diuji). Untuk pindah email, user memakai akun Google lain.
