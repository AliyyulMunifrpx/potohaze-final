# GET /api/public/booking-forms/:slug

`:slug` = slug akun (diatur di pengaturan bisnis), sama dengan slug compro.

**Auth**: tanpa. Batas 120/menit per IP. `Cache-Control: no-store`.

```json
{
  "data": {
    "slug": "studio-hann",
    "intro_text": "Halo! Isi form ini ya",
    "studio": { "name": "Studio Hann", "logo_url": "https://…", "instagram": "hann.photo", "whatsapp": "0812…" },
    "packages": [
      { "id": "uuid", "name": "Wisuda Basic", "price": 500000, "tag": null, "items": [{ "name": "20 foto edit", "note": null }] }
    ]
  }
}
```

- `packages`: hanya paket publik (aktif **dan** `show_public`), urut harga termurah. `items` hanya isi paket yang aktif.
- `slug` besar/kecil tidak dibedakan.

| Status | Kode |
|---|---|
| 404 | `BOOKING_FORM_NOT_FOUND` (slug salah, form nonaktif, akun nonaktif, bukan PRO, tidak ada paket publik: semuanya sama) |
| 429 | `TOO_MANY_REQUESTS` |
