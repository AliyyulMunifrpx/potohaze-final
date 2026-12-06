# GET /api/bookings/:id/checklist

**Auth**: cookie. **Plan**: tidak dicek.

Checklist satu booking, urut `order`, plus ringkasan progres.

```json
{
  "data": {
    "items": [
      {
        "id": "uuid",
        "title": "Kamera",
        "order": 1,
        "is_done": true,
        "done_at": "2026-11-27T01:10:00.000Z"
      },
      {
        "id": "uuid",
        "title": "Bola pantai",
        "order": 4,
        "is_done": false,
        "done_at": null
      }
    ],
    "summary": { "total": 4, "done": 1 }
  }
}
```

Error: `404 BOOKING_NOT_FOUND`.
