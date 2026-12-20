# POST /api/bookings/:id/tracking/regenerate

**Auth**: cookie. **Plan**: tidak dicek (bebas, termasuk akun free). Tanpa body.

Ganti token: link lama **langsung 404**, link baru dikembalikan. Status `enabled` tidak berubah (booking yang belum pernah dinyalakan akan punya token tapi tetap `enabled: false`).

```json
{ "data": { "enabled": true, "token": "token-baru-32-karakter" } }
```

FE sebaiknya konfirmasi dulu ("link lama tidak bisa dipakai lagi").

Error: `400` id bukan ULID, `404 BOOKING_NOT_FOUND`.
