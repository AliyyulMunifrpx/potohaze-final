# PUT /api/bookings/:id/tracking

**Auth**: cookie. **Plan**: butuh trial / PRO aktif.

Nyalakan atau matikan link. Token dibuat saat pertama kali dinyalakan.

Body:

```json
{ "enabled": true }
```

`enabled` wajib boolean asli (`"true"` / `1` ditolak). Response sama dengan [get-tracking.md](get-tracking.md):

```json
{ "data": { "enabled": true, "token": "Xk3v9Qm2..." } }
```

Idempotent: menyalakan yang sudah menyala tidak mengganti token.

Error: `400` validasi, `404 BOOKING_NOT_FOUND`, `403` plan (`PLAN_NOT_SELECTED`, `TRIAL_EXPIRED`, `PLAN_EXPIRED`).
