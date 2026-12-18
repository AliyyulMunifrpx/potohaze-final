# GET /api/public/tracking/:token

**Auth**: tidak ada. Dipakai halaman publik `/track/[token]` untuk klien.

```json
{
  "data": {
    "business": {
      "name": "Hann Photo",
      "logo_url": "https://xxxx.supabase.co/storage/v1/object/public/profile-images/logos/<user>/<uuid>.png",
      "whatsapp": "081234567890",
      "timezone": "Asia/Jakarta",
      "compro_slug": "hann"
    },
    "booking": {
      "client_name": "Siti",
      "status": "CONFIRMED",
      "session_type": "Wisuda",
      "package_name": "Paket A",
      "start_at": "2026-12-01T01:00:00.000Z",
      "end_at": "2026-12-01T03:00:00.000Z",
      "location": "Kampus"
    },
    "progress": { "done": 1, "total": 3, "percent": 33, "is_completed": false },
    "steps": [
      {
        "name": "Seleksi",
        "status": "DONE",
        "deadline": null,
        "finish_at": "2026-12-02T00:00:00.000Z"
      },
      {
        "name": "Edit",
        "status": "IN_PROGRESS",
        "deadline": "2026-12-05T00:00:00.000Z",
        "finish_at": null
      },
      {
        "name": "Cetak",
        "status": "PENDING",
        "deadline": null,
        "finish_at": null
      }
    ],
    "gallery": {
      "status": "OPEN",
      "quota": 30,
      "opens_at": "2026-12-01T03:00:00.000Z",
      "select_until": "2026-12-08T16:59:59.999Z",
      "drive_url": "https://drive.google.com/drive/folders/1AbC...",
      "drive_folder_id": "1AbC...",
      "selection": {
        "count": 2,
        "updated_at": "2026-12-02T08:15:00.000Z",
        "items": [
          { "id": "1XyZ_abcdef123", "name": "IMG_0012.jpg" },
          { "id": "1QrS_ghijkl456", "name": "IMG_0034.jpg" }
        ]
      }
    }
  }
}
```

- `steps`: tahap **booking itu sendiri**, urut sesuai urutan di booking itu. Bisa berisi tahap custom, tidak berisi tahap template yang dihapus dari booking itu, dan `name` memakai nama khusus booking kalau tahap diganti namanya. `status`: `DONE` | `IN_PROGRESS` | `PENDING`. `progress` dihitung dari daftar yang sama (tahap custom ikut dihitung).
- `business.logo_url` dan `business.whatsapp`: logo dan nomor WhatsApp **studio** (diisi fotografer di [`/business`](../../business/overview.md)), `null` kalau belum diisi. Pakai untuk tombol "Hubungi studio". Ini nomor fotografer, bukan nomor klien.
- `compro_slug` = slug akun fotografer (sama dengan slug compro dan form booking), terisi hanya kalau compro-nya benar-benar tayang di `/api/public/company-profiles/:slug` (sudah publish dan nggak terkunci template PRO), supaya tautannya nggak berujung 404. Selain itu `null`.
- `business.timezone`: zona waktu fotografer (IANA). Pakai untuk menampilkan jam sesi dan batas waktu memilih foto.
- `gallery`: bagian pilih foto, `null` kalau nggak ada yang perlu ditampilkan (belum ada gallery, belum dikirim ke klien, atau booking dibatalkan). Isinya:
  - `status`: `OPEN` | `EXPIRED`.
  - `quota`: jumlah foto yang boleh dipilih (informasi), `null` = tidak dibatasi.
  - `opens_at` / `select_until`: kapan dibuka dan batas akhir memilih (UTC). Tampilkan dengan `business.timezone`.
  - `drive_url` dan `drive_folder_id`: **hanya terisi saat `OPEN`**. Setelah `select_until` lewat (`EXPIRED`) server mengirim `null`, jadi link benar-benar hilang. `drive_url` selalu link folder `https://drive.google.com/...` yang sudah dicek publik; buka di tab baru dengan `rel="noopener noreferrer"`. `drive_folder_id` dipakai FE untuk menampilkan isi folder (foto-fotonya).
  - `selection`: pilihan terakhir klien, `null` kalau belum pernah menyimpan. Tetap terlihat saat `EXPIRED`. Disimpan lewat [PUT selection](../../gallery/selection.md).
- Link Drive tidak lagi ada di `steps` (dipindah ke `gallery`). Lihat [gallery](../../gallery/overview.md).
- Tanpa tahap: `steps: []`, `progress.total: 0`.
- Header: `Cache-Control: no-store`, `X-Robots-Tag: noindex, nofollow`, `Referrer-Policy: no-referrer`.

## Error

| Status | Code                 | Arti                                                                                                                |
| ------ | -------------------- | ------------------------------------------------------------------------------------------------------------------- |
| 404    | `TRACKING_NOT_FOUND` | token salah / format salah / link dimatikan / akun nonaktif (semuanya dijawab sama supaya token tidak bisa ditebak) |
