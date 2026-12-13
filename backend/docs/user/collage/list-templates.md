# GET /api/collage-templates

**Auth**: cookie. **Plan**: tidak dicek (akun expired tetap bisa melihat).

Template kolase yang aktif, urut `sort_order` lalu `name`, maksimal 200. Dipanggil **sekali** untuk menampilkan pratinjau semua template dengan foto user, jadi tiap item membawa `layout` dan `fields` lengkap.

```json
{ "data": [ {
  "id": "uuid",
  "key": "wisuda-3",
  "name": "Wisuda 3 Foto",
  "description": "...",
  "preview_url": "https://...",
  "pro_required": false,
  "locked": false,
  "photo_count": 3,
  "has_text": true,
  "fields": [ ... ],
  "layout": { "canvas": { ... }, "elements": [ ... ] }
} ] }
```

- `pro_required`: template khusus akun trial / PRO aktif.
- `locked`: `true` kalau `pro_required` **dan** akun ini tidak punya trial / PRO aktif (trial berjalan dan PRO setara; akun expired / belum memilih plan terkunci; super admin tidak pernah terkunci). FE menampilkan gembok dan tidak membuka customize / unduh. Template terkunci **tetap membawa layout lengkap** untuk pratinjau.
- `photo_count` dan `has_text`: untuk filter / label di FE.
- Elemen `type: "image"` (gambar dekorasi) membawa `url` publik gambarnya, dimuat FE dengan `crossOrigin="anonymous"` ([catatan CORS](../overview.md#gambar-dekorasi-image-dan-cors)). `url` bisa `null` kalau gambarnya hilang: lewati elemen itu.
- Perhatikan: `locked` hanya petunjuk untuk UI, server tidak bisa memaksanya karena kolase dirender di browser ([penjelasan](../overview.md#template-khusus-pro-pro_required)).

Cara membaca `layout` dan `fields`: [overview.md](../overview.md#alur-frontend) dan [template-format.md](../template-format.md).
