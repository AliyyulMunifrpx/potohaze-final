# GET /api/modal-template

**Auth**: cookie. Selalu boleh.

Daftar template modal milik user, urut `order`.

Response 200:

```json
{
  "data": [
    { "id": "uuid", "name": "Uang bensin", "amount": 50000, "order": 1 },
    { "id": "uuid", "name": "Tiket masuk", "amount": 25000, "order": 2 }
  ]
}
```
