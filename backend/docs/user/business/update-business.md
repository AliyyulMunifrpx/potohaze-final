# PATCH /api/business

Ubah data usaha. Kirim hanya field yang berubah. `""` atau `null` = kosongkan field itu.

**Auth**: cookie. **Plan**: tidak dicek.

## Body

Minimal satu field: `business_name`, `instagram`, `facebook`, `tiktok`, `whatsapp`, `address`, `google_link`. Format dan perapian tiap field: lihat [overview](overview.md#aturan-isian-patch).

```json
{
  "business_name": "Hann Photo",
  "instagram": "https://instagram.com/Hann.Photo/",
  "tiktok": "@hann_photo",
  "whatsapp": "+62 812-3456-7890",
  "google_link": "https://maps.app.goo.gl/abc"
}
```

Mengosongkan:

```json
{ "tiktok": "", "address": null }
```

## Response 200

Objek business lengkap (sama dengan `GET /api/business`), nilainya sudah dirapikan:

```json
{
  "data": {
    "business_name": "Hann Photo",
    "instagram": "hann.photo",
    "facebook": null,
    "tiktok": "hann_photo",
    "whatsapp": "081234567890",
    "address": null,
    "google_link": "https://maps.app.goo.gl/abc",
    "logo_url": null
  }
}
```

## Error

| Status | Arti |
|---|---|
| 400 | pesan validasi: body kosong, field tidak dikenal (termasuk `logo_url`, `user_id`, `email`), nilai tidak valid (mis. `facebook` bukan host Facebook, `whatsapp` bukan 8-20 digit, `google_link` bukan URL http/https, `tiktok` link pendek), terlalu panjang |
| 401 | belum login |

## Catatan

- Logo tidak diubah lewat endpoint ini, tapi lewat [`PUT /api/business/logo`](upload-logo.md).
- `business_name` bukan lagi bagian dari `PATCH /api/users/me`.
