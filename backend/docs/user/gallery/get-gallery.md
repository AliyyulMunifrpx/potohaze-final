# GET /api/bookings/:id/gallery

**Auth**: cookie. **Plan**: tidak diperlukan (gallery gratis).

Gallery booking ini. Belum ada gallery -> `data: null` (bukan 404).

```json
{
  "data": {
    "id": "uuid",
    "drive_url": "https://drive.google.com/drive/folders/1AbC...",
    "drive_folder_id": "1AbC...",
    "quota": 30,
    "duration_days": 7,
    "status": "OPEN",
    "opens_at": "2026-12-01T03:00:00.000Z",
    "select_until": "2026-12-08T16:59:59.999Z",
    "selection": {
      "count": 2,
      "updated_at": "2026-12-02T08:15:00.000Z",
      "items": [
        { "id": "1XyZ...", "name": "IMG_0012.jpg" },
        { "id": "1QrS...", "name": "IMG_0034.jpg" }
      ]
    }
  }
}
```

- `status`: `DRAFT` | `OPEN` | `EXPIRED` ([overview](overview.md)).
- Sisi fotografer selalu menerima `drive_url`, apa pun statusnya.
- `selection`: pilihan klien terakhir, `null` kalau klien belum pernah menyimpan. Pakai `items[].name` untuk menyusun pesan chat ke klien / editor.

Error: `404 BOOKING_NOT_FOUND`.
