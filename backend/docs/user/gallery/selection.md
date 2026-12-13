# PUT /api/public/tracking/:token/gallery/selection

**Auth**: tidak ada (klien tidak login). Aksesnya lewat token tracking, sama seperti [GET tracking publik](../tracking/public/get-public-tracking.md). Request dari origin FE lolos origin guard.

Klien menyimpan foto yang dipilihnya. **Mengganti seluruh pilihan sebelumnya** (bukan menambah), jadi FE selalu mengirim daftar lengkap. Kirim `items: []` untuk mengosongkan.

| Field          | Tipe   | Wajib | Keterangan                                                  |
| -------------- | ------ | ----- | ----------------------------------------------------------- |
| `items`        | array  | ya    | maks 500 elemen                                             |
| `items[].id`   | string | ya    | id file Drive (`[A-Za-z0-9_-]`, 10-100 karakter)            |
| `items[].name` | string | ya    | nama file, 1-255 karakter, tanpa karakter kontrol (di-trim) |

```json
{
  "items": [
    { "id": "1XyZ_abcdef123", "name": "IMG_0012.jpg" },
    { "id": "1QrS_ghijkl456", "name": "IMG_0034.jpg" }
  ]
}
```

Response 200:

```json
{
  "data": {
    "count": 2,
    "updated_at": "2026-12-02T08:15:00.000Z",
    "items": [
      { "id": "1XyZ_abcdef123", "name": "IMG_0012.jpg" },
      { "id": "1QrS_ghijkl456", "name": "IMG_0034.jpg" }
    ]
  }
}
```

- Id yang sama dikirim dua kali dihitung satu (yang pertama dipakai).
- Hanya `id` dan `name` yang disimpan; field lain di dalam item ditolak (400).
- Hanya boleh saat gallery **OPEN**. Pilihan terakhir juga ikut terbaca di `gallery.selection` pada [GET tracking publik](../tracking/public/get-public-tracking.md) dan di [GET gallery](get-gallery.md) sisi fotografer.
- Server tidak mengecek bahwa id benar-benar ada di folder Drive. Datanya kiriman klien.
- Header response: `Cache-Control: no-store`, `X-Robots-Tag: noindex, nofollow`, `Referrer-Policy: no-referrer`.

## Menyusun pesan chat (sisi FE)

FE halaman klien bisa memakai `items[].name` untuk membuat teks siap kirim ke fotografer, mis.:

```
Halo, saya Siti. Foto pilihan saya (2):
1. IMG_0012.jpg
2. IMG_0034.jpg
```

lalu dibuka lewat `https://wa.me/<nomor>?text=<encodeURIComponent(teks)>`. Nomor WhatsApp fotografer akan tersedia dari endpoint business (fitur berikutnya).

## Error

| Status | Code                   | Arti                                                                                        |
| ------ | ---------------------- | ------------------------------------------------------------------------------------------- |
| 404    | `TRACKING_NOT_FOUND`   | token salah / link dimatikan / akun nonaktif (dijawab sama supaya token tidak bisa ditebak) |
| 409    | `GALLERY_NOT_OPEN`     | gallery belum dikirim, sudah EXPIRED, sudah dihapus, atau booking dibatalkan                |
| 400    | `SELECTION_OVER_QUOTA` | jumlah foto (setelah dedupe) melebihi kuota. `details: { "quota": 30 }`                     |
| 400    | pesan validasi         | `items` bukan array / lebih dari 500, id atau nama tidak valid, field asing, body kosong    |
