# GET /api/customers

**Auth**: cookie. **Plan**: tidak dicek.

Daftar klien milik user + angka ringkasan (`metrics`) untuk kartu di atas daftar.

| Query | Default | Keterangan |
|---|---|---|
| `page` / `limit` | 1 / 20 | limit maks 100 |
| `search` | | nama, WA (format `+62` juga cocok), Instagram (`@` boleh), email, instansi |
| `source` | | asal klien persis sama (tanpa beda huruf besar/kecil) |
| `has_booking` | | `true` = pernah booking, `false` = belum pernah |
| `sort` | `created_at` | `created_at` \| `name` |
| `order` | `desc` | `asc` \| `desc` |
| `tz` | zona akun | nama zona IANA (`Asia/Jakarta`). Hanya menentukan batas "bulan ini" untuk `metrics.new_this_month`. Biasanya **tidak perlu dikirim** |

```json
{
  "metrics": { "total": 120, "new_this_month": 4, "no_booking": 18, "repeat": 25 },
  "data": [
    {
      "id": "uuid", "name": "Siti Aminah", "whatsapp": "081234567890", "email": "siti@mail.com",
      "instagram": "siti.foto", "source": "Instagram", "organization": "UGM",
      "created_at": "2026-11-28T10:00:00.000Z",
      "booking_count": 2, "last_booking_at": "2026-12-01T01:00:00.000Z"
    }
  ],
  "paging": { "page": 1, "limit": 20, "total": 1, "total_pages": 1 }
}
```

`last_booking_at` = kapan booking terakhir klien itu **dibuat** (`created_at`), bukan tanggal sesinya. `booking_count` 0 dan `last_booking_at: null` untuk klien yang belum pernah booking. Alamat dan catatan hanya ada di detail.

## `metrics`

Dihitung untuk **semua klien milik user**: tidak ikut filter, pencarian, maupun halaman. Angkanya tetap sama saat user mengetik di kolom cari atau pindah halaman (beda dengan `paging.total`, yang mengikuti filter).

| Field | Arti |
|---|---|
| `total` | semua klien |
| `new_this_month` | klien yang dibuat di **bulan kalender ini** menurut zona waktu akun: dari tanggal 1 pukul 00.00 sampai akhir bulan. Bukan 30 hari terakhir; kalau hari ini tanggal 4, yang dihitung cuma klien dari tanggal 1–4 |
| `no_booking` | klien yang belum punya booking sama sekali (semua klien, bukan per halaman) |
| `repeat` | klien yang punya **2 booking atau lebih** |

- Semua booking dihitung, **termasuk yang `CANCELLED`**: aturan yang sama dengan `booking_count` dan filter `has_booking`. Klien dengan 1 booking selesai + 1 batal terhitung `repeat`.
- `new_this_month` memakai `created_at` klien. Klien yang otomatis dibuat saat booking baru ikut terhitung.
- `no_booking` + klien yang punya booking = `total`. `repeat` adalah bagian dari klien yang punya booking.

## Error

| Status | Code | Kapan |
|---|---|---|
| 400 | pesan validasi | query nggak valid (mis. `limit` > 100, `sort` tidak dikenal, `tz` bukan zona IANA) |
