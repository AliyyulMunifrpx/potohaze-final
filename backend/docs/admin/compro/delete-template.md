# DELETE /api/admin/compro-templates/:id

**Auth**: cookie, role `SUPER_ADMIN`.


Hapus template yang sudah nggak dipakai siapa pun (draft maupun yang sedang tayang). Kalau masih dipakai, nonaktifkan saja lewat PATCH.

## Response 200

```json
{ "data": "OK" }
```

## Error

| Status | Code |
|---|---|
| 404 | `TEMPLATE_NOT_FOUND` |
| 409 | `TEMPLATE_IN_USE` (`details.used_by` = jumlah compro) |
