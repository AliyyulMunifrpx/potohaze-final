# PATCH /api/notifications/:id/read

**Auth**: cookie. **Plan**: semua. Tanpa body.

Respons: item notifikasi (bentuk sama dengan [list](list.md)) dengan `is_read: true`.

- Idempoten: memanggil ulang tetap 200 dan `read_at` tidak berubah.
- Notifikasi milik user lain diperlakukan sama dengan tidak ada.

| Status | Kode |
|---|---|
| 400 | id bukan format yang valid |
| 404 | `NOTIFICATION_NOT_FOUND` |
