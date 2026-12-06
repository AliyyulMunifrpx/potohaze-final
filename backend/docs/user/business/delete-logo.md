# DELETE /api/business/logo

Hapus logo usaha (data dan file di storage).

**Auth**: cookie. **Plan**: tidak dicek.

## Response 200

```json
{ "data": { "logo_url": null } }
```

Idempotent: belum punya logo pun tetap `200`. Kalau penghapusan file di storage gagal, request tetap `200` (data di DB sudah kosong).

## Error

| Status | Arti |
|---|---|
| 401 | belum login |
