# Format template kolase

Dikirim super admin lewat `POST` / `PATCH /api/admin/collage-templates`. Backend menormalisasi (mengisi nilai bawaan secara eksplisit) dan menolak definisi yang salah dengan `400 COLLAGE_TEMPLATE_INVALID` + `details: { path, reason }`.

```json
{
  "key": "wisuda-3",
  "name": "Wisuda 3 Foto",
  "description": "Satu foto besar dan dua foto kecil, dengan judul",
  "preview_url": "https://.../wisuda-3.png",
  "pro_required": false,
  "fields": [ <field>, ... ],
  "layout": { "canvas": { ... }, "elements": [ <elemen>, ... ] }
}
```

Batas: total `fields` + `layout` maks 64.000 byte (setelah dinormalisasi). `key` tidak bisa diubah setelah dibuat.

## `fields` (opsi yang bisa diubah user)

Array, boleh kosong (template yang tidak bisa dikustom). Maks 30. Memakai format field yang sama dengan [compro](../compro/template-schema.md#field) (`key`, `type`, `label`, `help`, `required`, `default`, dan properti per tipe), tapi tipe yang diizinkan hanya:

`text`, `textarea`, `color`, `select`, `boolean`, `number`

(`image` dan `list` ditolak: foto datang dari input foto di atas halaman; `url` / `email` / `phone` tidak relevan untuk kolase.)

Nilai yang diisi user hidup di frontend saja, backend tidak menyimpannya. `required` hanya petunjuk untuk form di FE.

## `layout.canvas`

| Prop              | Wajib | Keterangan                                                                                                            |
| ----------------- | ----- | --------------------------------------------------------------------------------------------------------------------- |
| `width`, `height` | ya    | integer 200–4000 (piksel hasil unduhan). Rasio = `width / height`: 1080x1350 (4:5), 1080x1080 (1:1), 1080x1920 (9:16) |
| `background`      | tidak | warna `#RRGGBB` atau `{ "bind": "<field color>" }`. Default `#ffffff`                                                 |

## `layout.elements`

Array 1–60 elemen, **minimal satu `photo`**. `id` unik di dalam template (`^[a-z][a-z0-9_]{0,39}$`).

Properti umum:

| Prop       | Wajib | Keterangan                                                                                                            |
| ---------- | ----- | --------------------------------------------------------------------------------------------------------------------- |
| `id`       | ya    | unik                                                                                                                  |
| `type`     | ya    | `photo` / `text` / `box`                                                                                              |
| `x`, `y`   | ya    | posisi sudut kiri atas, persen kanvas, -50..150 (boleh sedikit keluar kanvas)                                         |
| `w`, `h`   | ya    | ukuran, persen kanvas, 0.1..200                                                                                       |
| `rotation` | tidak | derajat, -360..360, default 0                                                                                         |
| `z`        | tidak | integer -1000..1000, default = urutan di array. Kecil = di belakang                                                   |
| `opacity`  | tidak | 0..1, default 1                                                                                                       |
| `visible`  | tidak | `true` / `false` atau `{ "bind": "<field boolean>" }`. Default `true`. Untuk teks / dekorasi yang bisa dimatikan user |

Angka dibulatkan 3 desimal.

### `photo`

| Prop           | Wajib | Keterangan                                                                                                                |
| -------------- | ----- | ------------------------------------------------------------------------------------------------------------------------- |
| `slot`         | ya    | integer 1..30. Slot harus **1..n tanpa lubang / duplikat** (n = jumlah elemen photo). Foto ke-N dari user masuk ke slot N |
| `fit`          | tidak | `cover` (default, dipotong memenuhi bingkai) / `contain`                                                                  |
| `shape`        | tidak | `rect` (default) / `ellipse`                                                                                              |
| `radius`       | tidak | 0..50, persen dari sisi terpendek bingkai (sudut membulat; diabaikan untuk `ellipse`). Default 0                          |
| `border_width` | tidak | 0..200 piksel kanvas, default 0                                                                                           |
| `border_color` | tidak | `#RRGGBB` atau bind ke field `color`. Default `#ffffff`                                                                   |

### `text`

| Prop          | Wajib | Keterangan                                                                                                                               |
| ------------- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `value`       | ya    | teks literal (maks 500, tanpa karakter kontrol) atau bind ke field `text` / `textarea` / `select`                                        |
| `size`        | ya    | ukuran font dalam piksel kanvas, 1..1000                                                                                                 |
| `font`        | tidak | nama font (huruf, angka, spasi, `_`, `-`, maks 50) atau bind ke field `select` / `text`. Default `sans-serif`. Font harus tersedia di FE |
| `weight`      | tidak | `normal` (default) / `bold`                                                                                                              |
| `italic`      | tidak | boolean atau bind ke field `boolean`. Default `false`                                                                                    |
| `color`       | tidak | `#RRGGBB` atau bind ke field `color`. Default `#000000`                                                                                  |
| `align`       | tidak | `left` (default) / `center` / `right`                                                                                                    |
| `valign`      | tidak | `top` (default) / `middle` / `bottom`                                                                                                    |
| `uppercase`   | tidak | boolean atau bind ke field `boolean`. Default `false`                                                                                    |
| `line_height` | tidak | 0.5..3, default 1.2                                                                                                                      |

Teks dibungkus (wrap) di dalam kotak `w x h` oleh FE.

### `box` (dekorasi)

| Prop     | Wajib | Keterangan                               |
| -------- | ----- | ---------------------------------------- |
| `color`  | ya    | `#RRGGBB` atau bind ke field `color`     |
| `shape`  | tidak | `rect` (default) / `ellipse`             |
| `radius` | tidak | 0..50 (persen sisi terpendek), default 0 |

## Binding (`{ "bind": "key" }`)

Hanya objek dengan satu key `bind`. `key` harus ada di `fields`, dan **tipe field harus cocok**:

| Properti                                             | Tipe field yang boleh        |
| ---------------------------------------------------- | ---------------------------- |
| warna (`canvas.background`, `border_color`, `color`) | `color`                      |
| `text.value`                                         | `text`, `textarea`, `select` |
| `text.font`                                          | `select`, `text`             |
| `visible`, `italic`, `uppercase`                     | `boolean`                    |

Properti numerik (`x`, `size`, dst) tidak bisa di-bind. Kalau perlu variasi tata letak, buat template terpisah.

Saat `PATCH` hanya `layout` (atau hanya `fields`), pasangannya diambil dari database dan keduanya divalidasi bersama. Menghapus field yang masih di-bind oleh layout ditolak (`path` menunjuk elemen yang masih memakainya).

## Contoh

- Dengan teks: [example-template-wisuda.json](example-template-wisuda.json)
- Tanpa teks, tanpa field: [example-template-grid-polos.json](example-template-grid-polos.json)
