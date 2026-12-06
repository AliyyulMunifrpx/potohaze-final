# GET /api/workflows

Semua tahap milik user, urut `order` naik. Tidak dipaginasi (maks 30).

## Response 200

```json
{
  "data": [
    { "id": "uuid", "name": "Seleksi foto", "order": 1 },
    { "id": "uuid", "name": "Editing", "order": 2 }
  ]
}
```
