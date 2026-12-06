# PATCH /api/auth/me

Ubah pengaturan akun user. Saat ini baru **zona waktu**.

**Auth**: cookie. **Plan**: tidak dicek.

## Body

| Field      | Tipe   | Keterangan                                                                                                                                                                    |
| ---------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `timezone` | string | nama zona IANA: `Asia/Jakarta` (WIB), `Asia/Makassar` (WITA), `Asia/Jayapura` (WIT). Nama lain yang valid juga diterima; huruf dirapikan (`asia/jakarta` jadi `Asia/Jakarta`) |

Minimal satu field. Field lain ditolak `400`.

```json
{ "timezone": "Asia/Makassar" }
```

## Response 200

Data user, sama bentuknya dengan `GET /api/auth/me`, sekarang termasuk `timezone`:

```json
{
  "data": {
    "id": "uuid",
    "name": "...",
    "email": "...",
    "role": "USER",
    "timezone": "Asia/Makassar",
    "...": "..."
  }
}
```

## Error

| Status | Arti                                                                      |
| ------ | ------------------------------------------------------------------------- |
| 400    | `timezone` bukan nama zona yang valid / body kosong / field tidak dikenal |
| 401    | belum login                                                               |

## Setup

1. Tambah kolom `timezone` di model `user` (`prisma/timezone-additions.prisma`), migrate. User lama otomatis `Asia/Jakarta`.
2. Tambah `timezone: true` di `userSelect` pada `lib/sync-user.js`, supaya `req.user` dan `GET /api/auth/me` membawa zona:
   ```js
   export const userSelect = {
     // ...field yang sudah ada
     timezone: true,
   };
   ```
3. Mount: `authRouter.use(profileRouter)`.

## Frontend

- Tampilkan pilihan WIB / WITA / WIT di pengaturan; kirim nama IANA-nya.
- Pakai `user.timezone` dari `/me` untuk menampilkan semua jam di UI (menggantikan nilai di localStorage).
- Opsional, saat pertama login: kalau `Intl.DateTimeFormat().resolvedOptions().timeZone` adalah `Asia/Makassar` / `Asia/Jayapura` tapi `user.timezone` masih bawaan, tawarkan "Zona waktumu WITA, ganti?".
- Dashboard memakai zona akun otomatis; `?tz=` hanya untuk menimpa sementara.

Rujukan: [datetime-timezone.md](../general/datetime-timezone.md).
