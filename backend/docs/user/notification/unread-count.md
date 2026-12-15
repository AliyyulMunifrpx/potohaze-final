# GET /api/notifications/unread-count

**Auth**: cookie. **Plan**: semua. Ini yang di-polling FE (lihat [saran interval](overview.md#polling-seberapa-ringan)).

```json
{ "data": { "count": 3, "more": false } }
```

- `count`: jumlah belum dibaca, maksimal **99**.
- `more`: `true` kalau yang belum dibaca lebih dari 99 (tampilkan "99+").

Query-nya dibatasi 100 baris, jadi tetap murah walau yang menumpuk ribuan.
