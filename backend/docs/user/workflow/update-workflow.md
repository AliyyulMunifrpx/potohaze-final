# PATCH /api/workflows/:id

Ganti nama tahap. Urutan diubah lewat [reorder](reorder-workflows.md).

## Body

| Field  | Tipe             | Wajib |
| ------ | ---------------- | ----- |
| `name` | string (1 – 100) | ya    |

## Response 200

```json
{ "data": { "id": "uuid", "name": "Retouch", "order": 2 } }
```

## Error

| Status | Code                                            |
| ------ | ----------------------------------------------- |
| 404    | `WORKFLOW_NOT_FOUND`                            |
| 400    | pesan validasi (`id` bukan UUID, `name` kosong) |
| 403    | `PLAN_*`                                        |
