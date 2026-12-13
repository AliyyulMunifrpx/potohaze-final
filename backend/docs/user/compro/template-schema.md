# Format schema template

Schema disimpan di `comproTemplate.schema` dan dikirim super admin lewat `POST` / `PATCH /api/admin/compro-templates`. Backend menormalisasi (mengisi nilai default eksplisit) dan menolak schema yang salah dengan `400 TEMPLATE_SCHEMA_INVALID` + `details: { path, reason }`.

```json
{
  "theme":    [ <field>, ... ],
  "sections": [ { "key": "...", "label": "...", "help": "...", "fields": [ <field>, ... ] }, ... ]
}
```

- `theme` (opsional): field pengaturan tampilan (warna, font, logo). Isinya di `content.theme`.
- `sections` (minimal 1): bagian halaman. Isinya di `content.sections.<key>`.
- Urutan array = urutan tampil di form editor.

## Field

Properti umum:

| Prop       | Wajib | Keterangan                                                                        |
| ---------- | ----- | --------------------------------------------------------------------------------- |
| `key`      | ya    | `^[a-z][a-z0-9_]{0,39}$`, unik di dalam section / theme / item list-nya           |
| `type`     | ya    | salah satu tipe di bawah                                                          |
| `label`    | ya    | teks untuk form editor, 1–100 karakter                                            |
| `help`     | tidak | petunjuk di bawah input, maks 300                                                 |
| `required` | tidak | default `false`. Hanya dipaksa saat **publish**                                   |
| `default`  | tidak | nilai bawaan; diisi backend kalau field belum diisi. Tidak untuk `image` / `list` |

Tipe:

| type       | Properti tambahan                                                                   | Nilai yang disimpan                                     |
| ---------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `text`     | `min_length` (0..max), `max_length` (default 200, maks 500)                         | string satu baris                                       |
| `textarea` | `min_length`, `max_length` (default 2000, maks 10000)                               | string panjang                                          |
| `url`      | –                                                                                   | `http(s)://...` (maks 2048). `javascript:` ditolak      |
| `email`    | –                                                                                   | alamat email                                            |
| `phone`    | –                                                                                   | `+62 812-3456-7890` (8–20 karakter angka / spasi / `-`) |
| `color`    | –                                                                                   | `#RRGGBB`                                               |
| `select`   | `options`: `[{ "value", "label" }]` (1–30, value unik)                              | salah satu `value`                                      |
| `boolean`  | –                                                                                   | `true` / `false`                                        |
| `number`   | `min`, `max`, `integer`                                                             | angka                                                   |
| `image`    | –                                                                                   | id foto milik user (hasil upload)                       |
| `list`     | `min` (default 0), `max` (default 20, maks 50), `fields` (1–15, tipe selain `list`) | array objek, tiap item mengikuti `fields`               |

Catatan:

- `min_length` dan `min` pada list hanya berlaku saat publish (saat menyimpan draft, user boleh belum selesai mengetik). Batas atas (`max_length`, `max`, `number.min/max`) berlaku selalu.
- `list` tidak boleh bersarang di dalam `list`.
- Batas total: 30 section, 40 field per section, 30 field theme, schema maks 64 KB.
- Properti yang tidak dikenal ditolak (menangkap salah ketik seperti `maxlength`).

## Aturan validasi isi

| Situasi                                         | Simpan draft               | Publish                  |
| ----------------------------------------------- | -------------------------- | ------------------------ |
| field `required` kosong / hilang                | boleh                      | ditolak                  |
| string `""` atau `null`                         | = dikosongkan              | ditolak kalau `required` |
| key yang nggak ada di schema                    | ditolak (`object.unknown`) | dibuang diam-diam        |
| nilai salah tipe / format / melebihi batas atas | ditolak                    | ditolak                  |

## Contoh

Lihat [example-template-minimalis.json](example-template-minimalis.json) (theme, hero, tentang, galeri, paket, kontak).

Template yang beda total, misalnya brutalism dengan marquee teks dan 3 blok fitur, cukup schema lain:

```json
{
  "theme": [
    {
      "key": "accent",
      "type": "color",
      "label": "Warna aksen",
      "default": "#ffea00"
    }
  ],
  "sections": [
    {
      "key": "marquee",
      "label": "Teks berjalan",
      "fields": [
        {
          "key": "words",
          "type": "list",
          "label": "Kata",
          "min": 3,
          "max": 8,
          "fields": [
            {
              "key": "text",
              "type": "text",
              "label": "Kata",
              "required": true,
              "max_length": 24
            }
          ]
        }
      ]
    },
    {
      "key": "features",
      "label": "Keunggulan",
      "fields": [
        {
          "key": "blocks",
          "type": "list",
          "label": "Blok",
          "max": 3,
          "fields": [
            {
              "key": "heading",
              "type": "text",
              "label": "Judul",
              "required": true
            },
            {
              "key": "text",
              "type": "textarea",
              "label": "Isi",
              "max_length": 400
            },
            { "key": "photo", "type": "image", "label": "Foto" }
          ]
        }
      ]
    }
  ]
}
```

## Form editor generik (FE)

Pseudo-kode:

```tsx
{
  schema.theme.length > 0 && (
    <FieldGroup label="Tampilan" fields={schema.theme} value={content.theme} />
  );
}
{
  schema.sections.map((s) => (
    <FieldGroup
      key={s.key}
      label={s.label}
      fields={s.fields}
      value={content.sections?.[s.key]}
    />
  ));
}

// FieldGroup: untuk tiap field render input sesuai f.type
//   text/email/phone/url -> <input>, textarea -> <textarea>, color -> <input type="color">,
//   select -> <select> dari f.options, boolean -> switch, number -> <input type="number">,
//   image -> pemilih foto (upload ke /company-profile/assets, simpan id),
//   list -> daftar item dengan tombol tambah / hapus / urut, tiap item = FieldGroup(f.fields),
//           batasi tombol tambah sampai f.max
// f.required -> tanda wajib; error dari BE: details.errors[].path ("sections.hero.title") -> tampilkan di field itu
```
