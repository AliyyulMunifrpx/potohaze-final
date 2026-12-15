# GET /api/booking-requests

**Auth**: cookie. **Plan**: semua. Terbaru dulu.

| Query | Keterangan |
|---|---|
| `status` | `PENDING` (bawaan), `ACCEPTED`, `REJECTED` |
| `limit` | 1–50, bawaan 20 |
| `cursor` | `next_cursor` sebelumnya (string buram) |

```json
{
  "data": {
    "items": [
      {
        "id": "01J…", "status": "PENDING", "name": "Rina", "whatsapp": "081234567890", "instagram": "budi.foto",
        "package_id": "uuid", "package_name": "Wisuda Basic", "package_price": 500000,
        "session_type": "Wisuda", "number_of_people": 2, "university_or_agency": "UGM", "client_source": "Instagram",
        "start_at": "…", "end_at": null, "location": "Kampus A", "note": null,
        "booking_id": null, "handled_at": null, "created_at": "…"
      }
    ],
    "next_cursor": null,
    "pending": { "count": 2, "more": false }
  }
}
```

- `pending`: jumlah yang menunggu (untuk badge). Dibatasi 99; `more: true` = ada lebih banyak (tampilkan "99+").
- Nama paket dan harga adalah **snapshot** saat klien mengirim.

| Status | Kode |
|---|---|
| 400 | `INVALID_CURSOR`, pesan validasi |
