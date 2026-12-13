# Kolase IG

Fotografer memilih foto di browser, melihat **pratinjau semua template kolase dengan foto itu**, memilih yang disuka dan boleh dia pakai, lalu mengatur isinya (teks, warna, dst) dan mengunduh hasilnya.

## Ide utama

- **Kolase dirender di frontend** (canvas / SVG / DOM). Foto user **tidak diupload** ke backend dan hasil kolase **tidak disimpan** di server. Backend hanya menyimpan **definisi template** yang dibuat super admin.
- Template = **data**, seperti compro: menambah template baru (dengan atau tanpa teks, jumlah foto berapa pun) cukup lewat `POST /api/admin/collage-templates`, tanpa mengubah kode backend maupun FE (satu renderer generik di FE membaca definisinya).
- Template punya dua bagian:
  - **`layout`**: kanvas (ukuran, latar) dan daftar elemen: `photo` (slot foto), `text`, `box` (kotak / elips dekorasi), `image` (gambar dekorasi tetap, mis. daun / pita; diunggah admin ke perpustakaan gambar).
  - **`fields`**: opsi yang boleh diubah user (judul, tanggal, warna, font, tampilkan / sembunyikan teks). Elemen layout bisa terhubung ke field lewat `{ "bind": "<key field>" }`. Form "customize" di FE digenerate dari `fields` (komponen yang sama dengan form compro).

Format lengkap: [template-format.md](template-format.md). Contoh: [example-template-wisuda.json](example-template-wisuda.json) (dengan teks), [example-template-grid-polos.json](example-template-grid-polos.json) (tanpa teks).

## Template khusus PRO (`pro_required`)

- `pro_required: true` = template khusus akun trial / PRO aktif. Di web ini **trial dan PRO setara**; yang tidak punya akses adalah akun expired dan akun yang belum memilih plan.
- Daftar untuk user membawa `pro_required` dan `locked` (`pro_required` **dan** akun tidak punya akses). Template terkunci **tetap dikirim lengkap**, termasuk `layout`, supaya pratinjau dengan foto user tetap jalan dan jadi pemicu upgrade. FE menampilkan gembok dan tombol upgrade, dan tidak membuka mode customize / unduh untuk template `locked`.
- **Keterbatasan (sengaja, sesuai keputusan "FE saja")**: karena kolase dirender dan diunduh di browser, server tidak bisa memaksa `locked`. Pengguna yang paham devtools bisa melewatinya. Kalau suatu saat ini perlu ditegakkan, tambahkan endpoint "pakai template" yang dipanggil sebelum unduh (atau simpan hasil kolase di server).
- Super admin tidak pernah `locked`.

## Alur frontend

1. Halaman "Kolase IG": input foto di atas (multiple, hanya di memori browser, mis. `URL.createObjectURL`).
2. `GET /api/collage-templates` sekali. Hasilnya dipakai untuk semua kartu pratinjau.
3. Untuk tiap template, render pratinjau kecil memakai `layout` + foto user + nilai `default` dari `fields`.
   - Foto ke-N diletakkan di slot ke-N. Kalau foto lebih sedikit dari `photo_count`, FE yang memutuskan (disarankan: ulang foto secara bergilir, atau tampilkan placeholder). Kalau lebih banyak, foto sisanya tidak dipakai (atau user memilih foto mana ke slot mana).
   - `photo_count` dan `has_text` ada di tiap template untuk filter / label ("4 foto", "tanpa teks").
4. User memilih template. Kalau `locked`: tampilkan gembok / ajakan upgrade.
5. Mode customize: form dari `fields` (satu form generik, lihat bagian "Form editor generik" di [compro/template-schema.md](../compro/template-schema.md#form-editor-generik-fe); tipe yang dipakai kolase hanya `text`, `textarea`, `color`, `select`, `boolean`, `number`). Nilai awal = `default`. Render ulang tiap perubahan.
6. Unduh: render ke canvas `layout.canvas.width x height`, lalu `canvas.toBlob(...)` (PNG / JPEG).

### Cara membaca layout

- `x, y, w, h` dalam **persen** kanvas (`left = x% * width`, dst). Sudut kiri atas elemen sebagai titik `rotation` (derajat, searah jarum jam) di sekitar pusat elemen.
- Urutan gambar: `z` kecil di belakang. Kalau sama, urutan array.
- `size` teks dalam **piksel kanvas** (kanvas 1080 lebar → `size: 56` = 56 px pada ukuran penuh). Saat pratinjau diperkecil, skala-kan: `size * (previewWidth / canvas.width)`.
- Nilai `{ "bind": "key" }` diganti dengan nilai field itu (atau `default`-nya kalau user belum mengubah). `visible` yang `false` = elemen tidak digambar.
- `value` teks yang kosong = tidak ada yang digambar.

Contoh pseudo-kode:

```ts
const val = (v) => (v && typeof v === "object" ? values[v.bind] : v);
for (const el of [...layout.elements].sort((a, b) => a.z - b.z)) {
  if (val(el.visible) === false) continue;
  const box = { x: el.x / 100 * W, y: el.y / 100 * H, w: el.w / 100 * W, h: el.h / 100 * H };
  if (el.type === "photo") drawPhoto(photos[el.slot - 1], box, el);   // fit, shape, radius, border_*
  if (el.type === "text") drawText(val(el.value), box, { ...el, font: val(el.font), color: val(el.color) });
  if (el.type === "box") drawBox(box, { ...el, color: val(el.color) });
  if (el.type === "image" && el.url) drawImage(decorations.get(el.asset), box, el); // fit: contain | cover
}
```

## Gambar dekorasi (`image`) dan CORS

Gambar disimpan di **Supabase Storage** (bucket publik), bukan di database; database hanya menyimpan metadata. Template menunjuk ke gambar lewat id, dan response template membawa `url`-nya di tiap elemen `image`.

Karena hasil kolase digambar ke `<canvas>` lalu diunduh, gambar dari domain lain wajib dimuat dengan CORS, kalau tidak canvas "tainted" dan `toBlob` / `toDataURL` melempar `SecurityError`:

```ts
function loadDecoration(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous"; // SEBELUM src
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}
```

- Muat semua gambar dekorasi (`await Promise.all`) sebelum menggambar. Gambar yang sama dipakai lebih dari satu elemen cukup dimuat sekali (kunci: `el.asset`).
- Pakai `crossOrigin="anonymous"` di **setiap** `<img>` yang menampilkan URL itu (juga di halaman admin / pratinjau lain). Browser menyimpan gambar yang dimuat tanpa CORS di cache dan kadang memakainya ulang untuk permintaan CORS, yang membuat gambar gagal dimuat.
- Foto user (`URL.createObjectURL`) bukan lintas domain, aman.
- `el.url` bisa `null` (gambar hilang): lewati elemennya, jangan melempar error.
- Format: PNG / WebP (transparan, untuk hiasan) atau JPEG, maks 2 MB. SVG tidak didukung.
- Bucket publik Supabase membalas dengan `Access-Control-Allow-Origin: *` sehingga tidak perlu setelan CORS di backend. Kalau FE memproksi lewat rewrites Next.js, URL tetap langsung ke Supabase (tidak lewat proksi).

## Endpoint

| Method | URL | Auth | Doc |
|---|---|---|---|
| GET | `/api/collage-templates` | user | [user/list-templates.md](user/list-templates.md) |
| GET | `/api/collage-templates/:id` | user | [user/get-template.md](user/get-template.md) |
| GET | `/api/admin/collage-templates` | super admin | [admin/list-templates.md](admin/list-templates.md) |
| GET | `/api/admin/collage-assets` | super admin | [admin/list-assets.md](admin/list-assets.md) |
| POST | `/api/admin/collage-assets` | super admin | [admin/upload-asset.md](admin/upload-asset.md) |
| DELETE | `/api/admin/collage-assets/:id` | super admin | [admin/delete-asset.md](admin/delete-asset.md) |
| GET | `/api/admin/collage-templates/:id` | super admin | [admin/get-template.md](admin/get-template.md) |
| POST | `/api/admin/collage-templates` | super admin | [admin/create-template.md](admin/create-template.md) |
| PATCH | `/api/admin/collage-templates/:id` | super admin | [admin/update-template.md](admin/update-template.md) |
| DELETE | `/api/admin/collage-templates/:id` | super admin | [admin/delete-template.md](admin/delete-template.md) |

Endpoint user hanya GET, jadi **tidak dicek plan** (akun expired tetap bisa melihat daftar dan pratinjau).

## Error code

| Status | Code | Arti |
|---|---|---|
| 404 | `COLLAGE_TEMPLATE_NOT_FOUND` | tidak ada (user: juga untuk yang nonaktif) |
| 409 | `COLLAGE_TEMPLATE_KEY_TAKEN` | (admin) key sudah ada |
| 400 | `COLLAGE_TEMPLATE_INVALID` | (admin) definisi salah; `details = { path, reason }`, `path` mis. `layout.elements[3].value` atau `fields[0].key` |
| 400 | pesan validasi | (admin) field umum salah (key, name, pro_required, dst) |

## Setup

1. Tambahkan model dari `prisma/collage-additions.prisma` ke `schema.prisma`, lalu `npx prisma migrate dev --name collage_templates`.
2. Mount router (lihat [../../INSTALL.md](../../INSTALL.md)). Tidak ada bucket storage atau env baru.
3. Fitur ini memakai `src/lib/compro-schema.js` (validator field dari compro) dan `src/lib/plan-access.js` (sudah ada). Pasang paket compro dulu.
