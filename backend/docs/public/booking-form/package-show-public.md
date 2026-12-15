# Paket: field `show_public`

Berlaku di endpoint paket yang sudah ada (`POST /api/packages`, `PATCH /api/packages/:id`; daftar dan detail ikut mengembalikannya).

| Field | Keterangan |
|---|---|
| `show_public` | boolean, bawaan `true`. Menentukan paket tampil di form booking publik dan di compro. `false` = paket tetap internal (booking biasa tetap bisa memakainya) |

- Yang tampil publik = `is_active` **dan** `show_public`.
- Mengubah flag langsung berlaku di form dan compro (compro bisa tertunda sekitar 1 menit karena cache CDN).
- Menyembunyikan paket terakhir yang publik membuat form booking mati sementara (404 di publik); `GET /api/booking-form` menunjukkan `is_live: false` dan `public_package_count: 0`.
- Permintaan yang sudah masuk tetap menyimpan snapshot nama dan harga paketnya. Saat diterima, paket dicek seperti booking biasa (aktif, bukan harus publik).

## Respons compro publik (tambahan)

`GET /api/public/company-profile/:slug` sekarang memuat:

```json
{ "data": { "…": "…", "packages": [{ "id": "uuid", "name": "…", "price": 500000, "tag": null, "items": [{ "name": "…", "note": null }] }], "booking_form": { "slug": "studio-hann" } } }
```

- `packages`: paket publik urut harga termurah; `[]` kalau tidak ada. Tampil untuk semua plan (compro free pun).
- `booking_form`: `null` kalau form nonaktif, akun bukan PRO, atau tidak ada paket publik.
