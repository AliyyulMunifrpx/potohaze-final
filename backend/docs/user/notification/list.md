# GET /api/notifications

**Auth**: cookie. **Plan**: semua. Terbaru dulu.

| Query | Keterangan |
|---|---|
| `limit` | 1–50, bawaan 20 |
| `cursor` | `next_cursor` dari respons sebelumnya (string buram, jangan diubah) |
| `unread` | `true` = hanya yang belum dibaca |

```json
{
  "data": {
    "items": [
      {
        "id": "01J…",
        "type": "GALLERY_SELECTED",
        "title": "Klien sudah memilih foto",
        "body": "Rina memilih 12 foto (kuota 20).",
        "data": { "booking_id": "01J…", "count": 12 },
        "is_read": false,
        "read_at": null,
        "created_at": "2026-12-12T03:00:00.000Z"
      }
    ],
    "next_cursor": "MjAyNi0xMi0x…",
    "unread": { "count": 3, "more": false }
  }
}
```

- `next_cursor` `null` = sudah habis. Kirim sebagai `?cursor=` untuk halaman berikutnya.
- `data` berisi id untuk membuka halaman terkait (mis. `booking_id`); isinya berbeda per `type` ([daftar tipe](overview.md#tipe-notifikasi)).
- Urutan stabil walau beberapa notifikasi punya waktu yang sama.

| Status | Kode |
|---|---|
| 400 | `INVALID_CURSOR`, atau pesan validasi (`limit` di luar 1–50, query tak dikenal) |
