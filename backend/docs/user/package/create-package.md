# Create Package

`POST /api/packages`

Auth: cookie. Boleh untuk semua akun, tapi jumlah paket dibatasi (lihat [Batas jumlah paket](#batas-jumlah-paket) dan [kuota plan](../plan/quota.md)).

Bikin paket beserta daftar item (isi paket).

## Request

Body (JSON):

| Field       | Tipe           | Wajib | Aturan                                                                                                                              |
| ----------- | -------------- | ----- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `name`      | string         | ya    | max 100                                                                                                                             |
| `price`     | number         | ya    | rupiah bulat, 0–500.000.000                                                                                                         |
| `is_active` | boolean        | tidak | default `true`                                                                                                                      |
| `tag`       | string \| null | tidak | label bebas, maks 30 karakter (mis. `Recommended`, `Best Seller`). Kosong / `null` = tanpa tag. Lihat [Perilaku tag](#perilaku-tag) |
| `items`     | array          | tidak | maks 100; urutan array = urutan tampil                                                                                              |

Item: `{ "name": string (max 150, wajib), "note": string? (max 500), "is_active": boolean? (default true) }`

```json
{
  "name": "Paket Wisuda Silver",
  "price": 300000,
  "tag": "Best Seller",
  "items": [
    { "name": "Foto 20 lembar" },
    { "name": "Soft file semua foto", "note": "via Google Drive" }
  ]
}
```

## Response sukses

`201 Created` — `{ "data": <Paket> }` (lihat [overview](../booking/overview.md#objek)).

## Batas jumlah paket

| Akun                                                  | Maks paket |
| ----------------------------------------------------- | ---------- |
| Free (belum pilih plan, atau trial / PRO sudah habis) | 1          |
| Trial berjalan, PRO aktif, super admin                | 15         |

- Semua paket dihitung, termasuk yang `is_active: false`. Hapus paket untuk mengosongkan slot.
- Akun yang turun ke free tapi punya paket lebih dari 1 **tidak kehilangan** paketnya: tetap bisa dilihat dan diubah, cuma nggak bisa bikin baru.
- Dicek sebelum tag dipindahkan, jadi request yang ditolak nggak mengubah tag paket lain.

## Perilaku tag

- Dari semua paket milik satu user, **hanya satu** yang boleh bertag.
- Kalau paket baru dibuat dengan `tag`, tag itu **pindah otomatis** dari paket yang sebelumnya bertag (paket lama jadi `tag: null`). Nggak ada error.
- Teks tag bebas; spasi di awal/akhir dibuang. Teks yang sama boleh dipakai user lain karena tiap user terpisah.
- Frontend: kalau ada paket lain yang sedang bertag, sebaiknya kasih info "tag akan dipindah dari _Nama Paket_" sebelum simpan.

## Error

| Status | Code                    | Kapan                                                                                                                                                                                                    |
| ------ | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 400    | pesan validasi          | Body nggak valid                                                                                                                                                                                         |
| 409    | `PACKAGE_TAG_CONFLICT`  | Dua permintaan memasang tag bersamaan; ulangi permintaan                                                                                                                                                 |
| 403    | `PACKAGE_LIMIT_REACHED` | Jumlah paket sudah mencapai batas plan. `details`: `{ "resource": "package", "limit": 1, "plan": "FREE" }` atau `{ "resource": "package", "limit": 15, "plan": "PRO" }` (trial dilaporkan sebagai `PRO`) |
