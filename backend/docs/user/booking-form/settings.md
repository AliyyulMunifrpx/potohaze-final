# GET / PUT /api/booking-form

Slug form = slug akun (diatur di [`PATCH /api/business`](../business/update-business.md)), sama dengan slug compro. Tidak ada slug di endpoint ini.

**Auth**: cookie. **Plan**: semua (mengaktifkan butuh trial/PRO).

## GET

`data: null` kalau belum pernah dibuat. Selain itu:

```json
{ "data": { "slug": "studio-hann", "is_enabled": true, "intro_text": "Halo!", "created_at": "…", "updated_at": "…", "public_package_count": 3, "is_live": true, "locked": false } }
```

- `slug`: slug akun (sama dengan compro); `null` kalau belum diisi.
- `public_package_count`: jumlah paket publik (aktif + `show_public`).
- `is_live`: form benar-benar bisa dibuka klien sekarang (aktif, PRO, punya slug, **dan** `public_package_count > 0`).
- `locked`: akun bukan trial/PRO aktif (form yang aktif sedang mati; FE bisa tampilkan ajakan upgrade).

## PUT

Body boleh sebagian, minimal satu field.

| Field | Keterangan |
|---|---|
| `is_enabled` | boolean. Bawaan `false` saat dibuat |
| `intro_text` | maks 500; `""` mengosongkan |

Mengirim `slug` di sini ditolak 400.

Respons: bentuk sama dengan GET.

- Hasil simpan yang berstatus aktif dan akun bukan PRO = 403. Artinya akun free tidak bisa mengaktifkan, dan form yang sedang aktif tidak bisa diedit selain dinonaktifkan.
- Menyalakan form (`is_enabled: true`) tanpa slug akun = 400 `PUBLIC_SLUG_REQUIRED`; tanpa paket publik = 400 `NO_PUBLIC_PACKAGE`. Mengedit form yang sudah menyala tetap boleh walau paketnya kosong (form-nya hanya mati sementara).
- Menonaktifkan selalu boleh.

| Status | Kode |
|---|---|
| 400 | `PUBLIC_SLUG_REQUIRED`, `NO_PUBLIC_PACKAGE`, pesan validasi |
| 403 | `PRO_REQUIRED` |
