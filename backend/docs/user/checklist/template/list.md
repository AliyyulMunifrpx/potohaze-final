# GET /api/checklist-template

**Auth**: cookie. **Plan**: tidak dicek.

Item template milik user, urut `order`.

```json
{
  "data": [
    { "id": "uuid", "title": "Kamera", "order": 1 },
    { "id": "uuid", "title": "Baterai cadangan", "order": 2 }
  ]
}
```
