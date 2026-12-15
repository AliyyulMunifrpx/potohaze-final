# GET /api/public/company-profiles/:slug

`:slug` = slug akun (pengaturan bisnis), sama dengan slug form booking publik.

**Auth**: tidak ada (publik). Tidak ada pengecekan plan kecuali `PUBLIC_PROFILE_REQUIRES_ACTIVE_PLAN` diaktifkan.


Versi compro yang sedang tayang. Dipakai halaman publik / klien. Response diberi `Cache-Control: public, max-age=60, stale-while-revalidate=300`.

```json
{
  "data": {
    "slug": "studio-hann",
    "template": { "key": "minimalis" },
    "published_at": "2026-11-26T08:00:00.000Z",
    "content": { "theme": { "primary_color": "#111111", "logo": "<id>" }, "sections": { "hero": { "title": "Studio Hann", "cover": "<id>" } } },
    "assets": { "<id>": "https://.../compro-assets/<user>/<id>.png" }
  }
}
```

- Pilih komponen tampilan dari `template.key` (template yang dipakai **saat publish**, bukan draft).
- Foto: `assets[<id>]`. Id yang nggak ada di `assets` = foto sudah hilang; tampilkan tanpa gambar.
- Slug dicocokkan tanpa membedakan huruf besar / kecil.
- Hanya isi compro yang dikembalikan, nggak ada data akun / booking / klien.

## Error

Satu jawaban untuk semua alasan "nggak tampil" supaya nggak membocorkan apa pun:

| Status | Code | Kapan |
|---|---|---|
| 404 | `COMPANY_PROFILE_NOT_FOUND` | slug salah / belum publish / di-unpublish / akun nonaktif / **template yang tayang PRO tapi pemiliknya bukan trial / PRO aktif** / (opsional) langganan habis |

Disarankan rate limit di `/api/public`.

Compro bertemplate PRO hidup lagi dengan sendirinya begitu pemiliknya trial / PRO lagi ([aturannya](../overview.md#turun-ke-free-compro-template-pro-mati)). Karena respons di-cache (`max-age=60` + `stale-while-revalidate=300`), perubahan ini bisa terlambat beberapa menit di CDN / cache Next.
