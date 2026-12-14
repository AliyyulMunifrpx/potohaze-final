# Format blok bantuan

`blocks` = array 1–100 blok. Urutan array = urutan tampil. Backend menormalisasi (default diisi eksplisit) dan menolak isi yang salah dengan `400 HELP_BLOCKS_INVALID` + `details: { path, reason }`, mis. `{ "path": "blocks[2].items", "reason": "must be an array of 1-50 items" }`. Properti di luar daftar ditolak. Total ukuran maks 64.000 byte.

Semua teks: dipangkas (spasi di ujung dibuang), tidak boleh kosong, tanpa karakter kontrol, baris baru dinormalisasi ke `\n`. **Teks polos**: tidak ada HTML / markdown, FE merender apa adanya (untuk `paragraph` dan `callout` pakai `white-space: pre-line` supaya `\n` jadi baris baru).

| `type` | Properti | Keterangan |
|---|---|---|
| `heading` | `text` (1–150, satu baris), `level` `2` / `3` (default `2`) | Sub-judul. Judul halaman ada di `title`, jadi mulai dari level 2 |
| `paragraph` | `text` (1–2000, boleh banyak baris) | Paragraf |
| `list` | `items` (1–50 teks, tiap 1–500, satu baris), `ordered` boolean (default `false`) | `ordered: true` = langkah bernomor, `false` = poin |
| `callout` | `text` (1–1000, boleh banyak baris), `tone` `info` / `tip` / `warning` (default `info`) | Kotak catatan / tips / peringatan |
| `image` | `asset` (id gambar, wajib), `caption` (maks 200, opsional), `alt` (maks 200, opsional) | Gambar dari [perpustakaan gambar](admin/upload-asset.md). `caption` / `alt` yang kosong menjadi `null` |

Khusus respons: blok `image` membawa `url` (URL publik gambar, `null` kalau gambarnya hilang). `url` dihitung server, tidak disimpan, dan kalau ikut terkirim di `POST` / `PATCH` diabaikan.

Gambar yang sama boleh dipakai berkali-kali dan di halaman mana pun.

## Contoh

```json
[
  { "type": "paragraph", "text": "Halaman ini menampilkan ringkasan pekerjaanmu hari ini." },
  { "type": "image", "asset": "6f1c0e3a-....", "caption": "Kartu ringkasan di bagian atas" },
  { "type": "heading", "text": "Menambah booking" },
  { "type": "list", "ordered": true, "items": ["Klik tombol Tambah booking", "Isi data klien", "Simpan"] },
  { "type": "callout", "tone": "warning", "text": "Akun free dibatasi 3 booking." }
]
```
