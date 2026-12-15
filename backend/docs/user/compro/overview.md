# Company profile (compro)

Fotografer bisa punya halaman profil usaha yang bisa dilihat publik / klien, dipilih dari template buatan super admin, dengan warna, teks, logo, dan foto yang bisa diisi sendiri.

## Ide utama: template = data, bukan kode backend

Tiap template punya **schema**: daftar bagian (section) dan field yang boleh diisi user ("hero punya judul + foto sampul", "galeri maksimal 12 foto", "warna utama"). Schema disimpan di database sebagai JSON. Isi compro user juga JSON, dan backend memvalidasinya terhadap schema itu secara generik.

Akibatnya, template baru dengan kebutuhan data yang beda total **tidak perlu menyentuh backend**:

1. **Frontend**: bikin komponen tampilan template itu (mis. `BrutalismProfile`) dan daftarkan ke `key`-nya.
2. **Super admin**: `POST /api/admin/compro-templates` dengan `key` + `schema` baru.

Form editor di dashboard fotografer juga **digenerate dari schema** (satu komponen form generik: loop section → field → input sesuai `type`). Jadi nggak ada form per template.

```
schema (template)  ──►  FE bikin form editor otomatis
                   └──►  BE memvalidasi isi compro (tipe, panjang, wajib, maks item)
isi compro (JSON)  ──►  komponen tampilan template (dipilih lewat template.key)
```

Format schema + tipe field: [template-schema.md](template-schema.md). Contoh lengkap: [example-template-minimalis.json](example-template-minimalis.json).

## Bentuk isi compro

```json
{
  "theme":    { "primary_color": "#111111", "font": "serif", "logo": "<id foto>" },
  "sections": {
    "hero":    { "title": "Studio Hann", "cover": "<id foto>" },
    "gallery": { "items": [ { "image": "<id foto>", "caption": "Wisuda UGM" } ] }
  }
}
```

Field bertipe `image` berisi **id foto** (hasil upload). Response compro (draft maupun publik) selalu membawa `assets`, peta `{ id: url }`, supaya tampilan tinggal `assets[content.sections.hero.cover]`.

## Draft dan publish

- `content` = draft yang diedit user. Simpan draft **boleh belum lengkap**: field wajib belum dipaksa, string kosong / `null` = dikosongkan.
- `POST /publish` memvalidasi **ketat** (field wajib harus terisi), lalu menyalin draft ke versi yang tayang. Halaman publik hanya menampilkan versi tayang. Mengedit draft nggak mengubah halaman publik sampai publish lagi.
- `has_unpublished_changes` memberi tahu FE kalau draft beda dengan yang tayang.
- `unpublish` menurunkan halaman (404 di publik), draft dan salinan tayang tetap tersimpan.

## Alur frontend

**Fotografer (dashboard)**
1. `GET /company-profile` → `null` = belum punya: tampilkan pemilih template (`GET /company-profile/templates`).
2. `POST /company-profile` dengan `template_id` (+ `content` opsional). Slug (alamat publik) bukan isian compro: diatur sekali di pengaturan bisnis (`PATCH /api/business` `{ slug }`), dan dipakai bersama form booking publik.
3. Editor: ambil `template.schema` dari `GET /company-profile`, render form, simpan dengan `PATCH /company-profile` `{ content }` (kirim **seluruh** isi, bukan sebagian).
4. Upload foto: `POST /company-profile/assets` (multipart, field `file`) → dapat `id` + `url`, taruh `id` di field `image`.
5. `POST /company-profile/publish`. Kalau `400 COMPANY_PROFILE_INCOMPLETE`, `details.errors[].path` menunjuk field yang belum terisi (mis. `sections.hero.title`).
6. Ganti template: `PATCH` dengan `template_id` **dan** `content` baru. Salin field yang sama dari template lama dilakukan FE (FE tahu schema kedua template).

**Publik / klien**
`GET /api/public/company-profiles/:slug` → pilih komponen dari `template.key`, render `content` + `assets`. Contoh Next.js: halaman `app/[slug]/page.tsx` yang fetch endpoint itu; 404 → `notFound()`.

## Menambah / mengubah template

- **Tambah**: `POST /api/admin/compro-templates`. Bikin dulu komponen FE untuk `key`-nya.
- **Ubah schema** (`PATCH` dengan `schema`): `schema_version` naik. Draft user yang sudah ada tidak berubah. Halaman yang sedang tayang tidak berubah sampai user publish lagi. Aturan praktis:
  - menambah field opsional: aman;
  - menambah field **wajib**: user lama baru kena saat publish berikutnya (`COMPANY_PROFILE_INCOMPLETE`);
  - menghapus field: key lama dibuang otomatis saat publish; saat simpan draft, key yang nggak ada di schema ditolak, jadi FE harus mengirim hanya key dari schema terbaru;
  - mengganti tipe / batasan field: nilai lama yang nggak cocok ditolak saat simpan atau publish.
- **Nonaktifkan** (`is_active: false`): template hilang dari pilihan user baru, compro yang sudah memakainya tetap jalan. Template yang masih dipakai nggak bisa dihapus (`TEMPLATE_IN_USE`).
- `key` tidak bisa diubah setelah dibuat (FE memakainya untuk memilih komponen).

## Aturan

- 1 akun = 1 compro. Slug adalah slug **akun** (huruf kecil, angka, tanda hubung, 3–40 karakter, unik, bukan kata yang dicadangkan), diatur di `PATCH /api/business` dan dipakai bersama form booking publik. Publish tanpa slug ditolak `400 PUBLIC_SLUG_REQUIRED`. Mengganti slug **langsung** mengubah URL publik (link lama jadi 404).
- Foto: JPEG / PNG / WebP, maks 5 MB, maks 100 foto per user. Tipe dicek dari isi file, bukan nama / header. SVG ditolak. Foto yang masih dipakai (di draft atau yang tayang) nggak bisa dihapus.
- Isi compro maks 80.000 byte (JSON).
- Plan: **tidak dicek** untuk semua endpoint compro. Akun free (belum pilih plan / trial habis / PRO habis) tetap bisa membuat, mengisi, upload, dan publish compro dengan template **free**; template **PRO** dibatasi ([bagian di bawah](#template-free-dan-pro-pro_required)), termasuk yang sudah terlanjur dipakai ([turun ke free](#turun-ke-free-compro-template-pro-mati)). Soal halaman publik saat langganan habis: lihat `PUBLIC_PROFILE_REQUIRES_ACTIVE_PLAN` di `src/config/compro.js` (default `false` = tetap tayang).
- Halaman publik tidak pernah menampilkan data booking, klien, atau data akun. Hanya isi compro yang sudah dipublish.

## Template free dan PRO (`pro_required`)

Tiap template punya `pro_required` (default `false`, diatur super admin lewat create / update template). Compro **bukan** fitur khusus berbayar: template free boleh dipakai siapa saja, template PRO khusus akun yang punya akses.

- Di web ini **trial dan PRO setara**: "punya akses PRO" = trial berjalan atau PRO aktif (super admin selalu). Akun expired / belum memilih plan = akun free.
- Daftar template untuk user membawa `pro_required` dan `locked` (`pro_required` dan akun tidak punya akses). Template terkunci **tetap tampil** dan detailnya tetap bisa dibuka (pratinjau), FE tinggal menampilkan gembok / ajakan upgrade.
- Yang ditolak: membuat compro dengan template terkunci, atau `PATCH` pindah ke template terkunci, mengembalikan `403 PRO_REQUIRED`. Akun free tetap bisa semua hal lain (isi konten, upload foto, publish, ganti slug, pindah ke template free).
- **Turun ke free = compro bertemplate PRO mati** (lihat [bagian di bawah](#turun-ke-free-compro-template-pro-mati)). Tidak ada data yang dihapus; user harus pindah ke template free.
- Batas bawaan yang tetap berlaku untuk semua akun: maks 100 foto (5 MB per file) dan isi maks 80 KB.

## Turun ke free: compro template PRO mati

Akun yang **bukan** trial berjalan / PRO aktif (trial habis, PRO habis, belum pilih plan) tidak boleh menjalankan compro bertemplate PRO. Dihitung **tiap request** dari tanggal habis (tanpa cron), jadi mati tepat saat masa habis dan **hidup lagi otomatis** begitu akun trial / PRO lagi (data tidak pernah dihapus).

| Hal | Saat template compro PRO dan akun bukan trial / PRO |
|---|---|
| Halaman publik `GET /api/public/company-profiles/:slug` | `404 COMPANY_PROFILE_NOT_FOUND` (sama dengan alasan 404 lain) |
| `GET /api/company-profile` | tetap jalan. Ada `locked: true` dan `is_live: false` |
| `PATCH /api/company-profile` (isi, slug, atau tetap di template PRO) | `403 PRO_REQUIRED` |
| `POST /api/company-profile/publish` | `403 PRO_REQUIRED` |
| `PATCH` dengan `template_id` template **free** + `content` | **boleh**. Ini jalan keluarnya |
| `unpublish`, `DELETE`, upload / hapus foto | boleh |

Alurnya: FE melihat `locked: true` → tampilkan "Template ini khusus PRO, pilih template free atau perpanjang" → user `PATCH` ke template free (kirim `template_id` + `content` baru) → `POST /publish`. Setelah `PATCH` ke template free halaman publik **masih mati** sampai `publish`, karena yang tayang masih versi template PRO (`is_live` tetap `false`).

Dua flag di response compro user:
- `locked`: **template draft** terkunci untuk akun ini → edit dan publish ditolak.
- `is_live`: halaman publik benar-benar tampil sekarang (sudah publish **dan** template yang **tayang** tidak terkunci). Bisa beda dengan `locked`: mis. yang tayang template free tapi draft sudah dipindah ke template PRO → `locked: true`, `is_live: true`.

Yang menentukan halaman publik mati adalah template yang **tayang** (template saat publish terakhir), bukan template draft.

Catatan:
- Super admin tidak pernah terkunci. Trial = PRO, jadi **trial yang habis juga mematikan** compro template PRO.
- Admin yang mengubah template free menjadi `pro_required: true` ikut mematikan compro akun free yang sedang memakainya (dan menghidupkannya lagi kalau dikembalikan). Menonaktifkan template (`is_active: false`) tidak mematikan compro yang memakainya.
- Halaman publik diberi `Cache-Control: public, max-age=60, stale-while-revalidate=300`, jadi di CDN / cache Next (ISR) bisa terlambat mati sampai beberapa menit. Kalau FE memakai ISR / `revalidate`, perhatikan angkanya.

## Setup

1. Tambahkan model dari `prisma/compro-additions.prisma` ke `schema.prisma` (+ 2 baris relasi di model `user`), lalu `npx prisma migrate dev`.
2. `npm i multer`
3. Supabase Storage: buat bucket **`compro-assets`** (atau isi env `COMPRO_BUCKET`), **Public**, file size limit 5 MB, allowed MIME types `image/jpeg, image/png, image/webp`. Backend mengunggah memakai service-role key (`src/application/supabase.js`).
4. Mount router:
   - `route/user/index.js` sudah menambahkan `/company-profile` (di bawah `guard`);
   - admin: `adminRouter.use("/compro-templates", comproTemplateRouter)`;
   - publik: `app.use("/api/public", publicRouter)` (**tanpa** auth). Pasang rate limit di prefix ini.
5. Upload lewat proxy Next: batas ukuran body di hosting FE harus ≥ 5 MB. Saran: kompres foto di FE sebelum upload (mis. lebar maks 2000 px).

## Error code

| Status | Code | Arti |
|---|---|---|
| 404 | `COMPANY_PROFILE_NOT_FOUND` | belum punya compro (endpoint publik: juga untuk belum publish / akun nonaktif / slug salah) |
| 409 | `COMPANY_PROFILE_EXISTS` | akun sudah punya compro |
| 400 | `PUBLIC_SLUG_REQUIRED` | publish compro tapi akun belum punya slug |
| 404 | `TEMPLATE_NOT_FOUND` | template tidak ada / nonaktif |
| 400 | `COMPANY_PROFILE_INVALID` | isi tidak sesuai schema; `details.errors[] = { path, type, limit? }` |
| 400 | `COMPANY_PROFILE_INCOMPLETE` | publish: ada field wajib / minimal panjang yang belum terpenuhi; bentuk `details` sama |
| 400 | `CONTENT_TOO_LARGE` | `details.max_bytes` |
| 400 | `ASSET_NOT_FOUND` | foto yang dipakai di isi bukan milik user; `details.ids` |
| 400 | `ASSET_FILE_REQUIRED` | upload tanpa field `file` |
| 400 | `ASSET_INVALID_TYPE` | bukan JPEG / PNG / WebP |
| 413 | `ASSET_TOO_LARGE` | `details.max_bytes` |
| 400 | `ASSET_LIMIT_REACHED` | `details.max` |
| 409 | `ASSET_IN_USE` | `details.in_draft`, `details.in_published` |
| 400 | `UPLOAD_FAILED` | upload multipart rusak |
| 502 | `STORAGE_ERROR` | Supabase Storage gagal |
| 400 | `TEMPLATE_SCHEMA_INVALID` | (admin) schema salah; `details = { path, reason }` |
| 409 | `TEMPLATE_KEY_TAKEN` | (admin) key sudah ada |
| 409 | `TEMPLATE_IN_USE` | (admin) `details.used_by` |
| 403 | `PRO_REQUIRED` | memilih template `pro_required` tanpa trial / PRO aktif (akun free) |

`details.errors[].type` memakai kode Joi, yang paling sering: `any.required`, `string.empty`, `string.max`, `string.min`, `string.uri`, `string.email`, `string.pattern.base`, `any.only` (nilai select salah), `object.unknown` (key asing), `array.max`, `array.min`, `number.min`, `number.max`.
