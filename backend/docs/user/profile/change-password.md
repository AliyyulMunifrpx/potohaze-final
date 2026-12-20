# PATCH /api/users/me/password

Ganti password. Kirim **password lama dan baru**. **Auth**: cookie. **Plan**: tidak dicek.

Lupa password lama? Pakai [forgot-password](../auth/forgot-password.md) di halaman login.

## Body

| Field              | Tipe   | Wajib | Keterangan                                                             |
| ------------------ | ------ | ----- | ---------------------------------------------------------------------- |
| `current_password` | string | ya    | password sekarang                                                      |
| `new_password`     | string | ya    | 8-72 karakter (aturan sama dengan register), harus beda dari yang lama |

```json
{ "current_password": "PasswordLama123", "new_password": "PasswordBaru456" }
```

## Response 200

```json
{
  "data": {
    "message": "Password berhasil diubah",
    "other_sessions_signed_out": true
  }
}
```

- **Session lain (perangkat / browser lain) otomatis keluar. Session yang dipakai sekarang tetap login**, cookie tidak berubah.
- `other_sessions_signed_out: false` berarti password sudah berubah tapi pencabutan session lain gagal (jarang; dicatat di log). FE boleh menampilkan saran "Keluar dari semua perangkat" kalau perlu.

## Error

| Status | Code                       | Arti                                                                                                                                                                                                                                                                                      |
| ------ | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 400    | `CURRENT_PASSWORD_INVALID` | password lama salah. Sengaja **400 bukan 401** supaya interceptor FE tidak mengira session habis lalu menendang user ke login                                                                                                                                                             |
| 400    | `PASSWORD_NOT_SET`         | akun ini hanya login lewat Google, belum punya password. FE: disable tombol (lihat `auth.can_change_password` di `GET /api/auth/me`). Kalau user mau membuat password, arahkan ke "Lupa password" (setelah itu akunnya jadi gabungan, lihat [account-rules.md](../auth/account-rules.md)) |
| 400    | `PASSWORD_SAME_AS_CURRENT` | password baru sama dengan yang lama                                                                                                                                                                                                                                                       |
| 400    | `WEAK_PASSWORD`            | ditolak aturan password Supabase (samakan aturan di Supabase agar tidak lebih ketat dari 8 karakter)                                                                                                                                                                                      |
| 400    | pesan validasi             | password baru < 8 / > 72 karakter, field hilang / asing                                                                                                                                                                                                                                   |
| 429    | `TOO_MANY_ATTEMPTS`        | terlalu banyak percobaan login di Supabase, tunggu sebentar                                                                                                                                                                                                                               |
| 401    |                            | belum login                                                                                                                                                                                                                                                                               |
| 502    | `AUTH_PROVIDER_ERROR`      | Supabase bermasalah (termasuk gagal membaca jenis akun), coba lagi                                                                                                                                                                                                                        |

## Catatan

- Password lama dicek dengan login sungguhan ke Supabase memakai client sekali-pakai. Session hasil pengecekan itu langsung dicabut dan cookie user tidak tersentuh.
- Karena memakai login Supabase, percobaan password lama yang salah ikut terkena rate limit Supabase. Itu yang membatasi tebak-tebakan password lewat endpoint ini.
- Akun Google yang sudah pernah membuat password lewat "Lupa password" punya identitas email juga (akun gabungan), jadi bisa memakai endpoint ini.
- Jenis akun dibaca dari Supabase setiap kali endpoint dipanggil.
