# PATCH /api/admin/compro-templates/:id

**Auth**: cookie, role `SUPER_ADMIN`.

Ubah template. Kirim hanya field yang berubah (minimal satu). `key` tidak bisa diubah.

| Field                                              | Keterangan                                                                                                                                                                                              |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`, `description`, `preview_url`, `sort_order` | metadata. Untuk upload gambar dari komputer pakai [PUT /:id/preview](upload-template-preview.md); kalau `preview_url` diganti / dikosongkan, file hasil upload yang lama ikut dihapus                   |
| `pro_required`                                     | `true` / `false`. Hanya memengaruhi **pemilihan baru**; compro yang sudah memakai template ini tidak berubah ([aturan](../overview.md#template-free-dan-pro-pro_required)). `schema_version` tidak naik |
| `is_active`                                        | `false` = hilang dari pilihan user baru; compro yang sudah memakainya tetap jalan                                                                                                                       |
| `schema`                                           | schema baru (divalidasi penuh); `schema_version` naik 1                                                                                                                                                 |

Dampak mengubah `schema` ke compro yang sudah ada: lihat bagian "Menambah / mengubah template" di [overview.md](../overview.md).

## Response 200

Objek template terbaru.

## Error

`404 TEMPLATE_NOT_FOUND`, `400 TEMPLATE_SCHEMA_INVALID`, pesan validasi.
