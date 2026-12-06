# PATCH /api/users/me

Ubah **nama** dan / atau **zona waktu** akun. (Dulu `PATCH /api/auth/me`, hanya zona waktu.)

**Auth**: cookie. **Plan**: tidak dicek.

## Body

| Field | Tipe | Keterangan |
|---|---|---|
| `name` | string | 1-100 karakter, di-trim, tanpa karakter kontrol (baris baru dsb) |
| `timezone` | string | nama zona IANA: `Asia/Jakarta` (WIB), `Asia/Makassar` (WITA), `Asia/Jayapura` (WIT). Nama lain yang valid juga diterima; huruf dirapikan (`asia/jakarta` jadi `Asia/Jakarta`) |

Minimal satu field. Field lain ditolak `400`, termasuk `email`, `password`, `avatar_url`, `business_name` (masing-masing punya endpoint sendiri).

```json
{ "name": "Aliyyul Munif", "timezone": "Asia/Makassar" }
```

## Response 200

Data user, bentuknya sama dengan `GET /api/users/me`:

```json
{ "data": { "id": "uuid", "name": "Aliyyul Munif", "email": "a@b.com", "timezone": "Asia/Makassar", "avatar_url": null, "...": "..." } }
```

## Error

| Status | Arti |
|---|---|
| 400 | pesan validasi: nama kosong / > 100 karakter / ada karakter kontrol, `timezone` bukan zona valid, body kosong, field tidak dikenal |
| 401 | belum login |

## Catatan

- Mengubah zona waktu mengubah batas "hari ini" di dashboard dan batas waktu gallery yang **belum** dikirim; gallery yang sudah dikirim baru dihitung ulang dengan zona baru saat gallery itu disimpan ulang atau dikirim ulang.
- Rujukan zona waktu: [datetime-timezone.md](../general/datetime-timezone.md).
