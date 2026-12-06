# DELETE /api/bookings/:id/gallery

**Auth**: cookie. **Plan**: tidak diperlukan (gallery gratis).

Hapus gallery booking ini **beserta pilihan klien**. Klien langsung nggak melihat bagian gallery lagi di halaman tracking. Mau membuka lagi: buat ulang lewat [PUT](save-gallery.md), lalu [kirim](send-gallery.md).

Response 200:

```json
{ "data": "OK" }
```

Error: `404 BOOKING_NOT_FOUND`, `404 GALLERY_NOT_FOUND` (memang belum ada).
