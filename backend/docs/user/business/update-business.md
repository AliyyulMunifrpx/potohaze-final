# PATCH /api/business

Ubah data usaha. Kirim hanya field yang berubah. `""` atau `null` = kosongkan field itu.

**Auth**: cookie. **Plan**: tidak dicek.

## Body

Minimal satu field: `slug`, `business_name`, `instagram`, `facebook`, `tiktok`, `whatsapp`, `address`, `google_link`. Format dan perapian tiap field: lihat [overview](overview.md#aturan-isian-patch).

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

## Slug (alamat publik)

`slug` adalah alamat publik akun, **satu untuk compro dan form booking publik**: `GET /api/public/company-profiles/:slug` dan `GET /api/public/booking-forms/:slug` memakai slug yang sama.

- Huruf kecil, angka, tanda hubung, 3–40 karakter (huruf besar otomatis dikecilkan), bukan kata yang dicadangkan (`admin`, `api`, `login`, ...), unik antar akun.
- Bisa **diganti, tidak bisa dikosongkan** (`""` / `null` ditolak 400).
- Diganti = alamat lama langsung 404, alamat baru langsung hidup (compro dan form sekaligus). Beri peringatan di FE: link yang sudah disebar jadi mati.
- Belum punya slug: compro tidak bisa dipublish dan form tidak bisa dinyalakan (`400 PUBLIC_SLUG_REQUIRED`).

## Response 200

Objek business lengkap (sama dengan `GET /api/business`), nilainya sudah dirapikan:

```json
{
  "data": {
    "business_name": "Hann Photo",
    "slug": "hann-photo",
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
| 400 | `SLUG_RESERVED` (slug dicadangkan) |
| 409 | `SLUG_TAKEN` (slug dipakai akun lain, termasuk balapan) |
| 400 | pesan validasi: body kosong, field tidak dikenal (termasuk `logo_url`, `user_id`, `email`), nilai tidak valid (mis. `facebook` bukan host Facebook, `whatsapp` bukan 8-20 digit, `google_link` bukan URL http/https, `tiktok` link pendek), terlalu panjang |
| 401 | belum login |

## Catatan

- Logo tidak diubah lewat endpoint ini, tapi lewat [`PUT /api/business/logo`](upload-logo.md).
- `business_name` bukan lagi bagian dari `PATCH /api/users/me`.
