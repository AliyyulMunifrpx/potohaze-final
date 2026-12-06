# GET /api/business

Ambil data usaha milik akun yang login.

**Auth**: cookie. **Plan**: tidak dicek.

## Response 200

```json
{
  "data": {
    "business_name": "Hann Photo",
    "instagram": "hann.photo",
    "facebook": null,
    "tiktok": null,
    "whatsapp": "081234567890",
    "address": null,
    "google_link": null,
    "logo_url": null
  }
}
```

Belum pernah diisi: semua `null`. Selalu `200`.

## Error

| Status | Arti |
|---|---|
| 401 | belum login |
