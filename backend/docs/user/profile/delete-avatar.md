# DELETE /api/users/me/avatar

Hapus foto profil (kembali ke inisial / gambar bawaan di FE). **Auth**: cookie. **Plan**: tidak dicek.

Body kosong. Idempotent: akun yang memang belum punya foto tetap `200`.

## Response 200

```json
{ "data": { "avatar_url": null } }
```

File di storage ikut dihapus (kalau penghapusan file gagal, hanya dicatat di log; foto tetap hilang dari akun).

Error: `401` belum login.
