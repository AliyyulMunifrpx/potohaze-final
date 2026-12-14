# PATCH /api/admin/help/pages/:id

**Auth**: cookie, role `SUPER_ADMIN`.

Ubah halaman. Kirim minimal satu field; `key` tidak boleh dikirim.

| Field | Keterangan |
|---|---|
| `title`, `sort_order` | metadata |
| `is_active` | `false` = tombol "?" hilang untuk user (isi tidak dihapus) |
| `blocks` | isi baru, **menggantikan seluruh isi**. Daftar gambar yang dipakai halaman ikut diperbarui dalam satu transaksi |

Response 200: halaman terbaru (seperti [detail](get-page.md)).

## Error

`404 HELP_PAGE_NOT_FOUND`, `400 HELP_BLOCKS_INVALID`, `400 HELP_ASSET_NOT_FOUND` (halaman tidak berubah sama sekali), pesan validasi (body kosong, `key` dikirim).
