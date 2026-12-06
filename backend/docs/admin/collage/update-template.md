# PATCH /api/admin/collage-templates/:id

**Auth**: cookie, role `SUPER_ADMIN`.

Ubah template. Kirim hanya field yang berubah (minimal satu). `key` tidak bisa diubah.

| Field | Keterangan |
|---|---|
| `name`, `description`, `preview_url`, `sort_order` | metadata. `""` / `null` mengosongkan `description` / `preview_url` |
| `pro_required` | `true` / `false` |
| `is_active` | `false` = hilang dari daftar user (tidak dihapus) |
| `fields`, `layout` | definisi baru, **menggantikan seluruh** bagian itu. Kalau salah satunya dikirim, pasangannya diambil dari database dan keduanya divalidasi bersama (karena elemen bisa bind ke field) |

Tidak ada versi / data user yang menempel ke template (kolase tidak disimpan di server), jadi perubahan langsung berlaku di daftar user berikutnya.

## Response 200

Objek template terbaru.

## Error

`404 COLLAGE_TEMPLATE_NOT_FOUND`, `400 COLLAGE_TEMPLATE_INVALID` (mis. menghapus field yang masih di-bind layout: `details.path` menunjuk elemennya), pesan validasi (`key` tidak boleh dikirim, body kosong).
