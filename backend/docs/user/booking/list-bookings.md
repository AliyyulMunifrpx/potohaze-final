# List Bookings

`GET /api/bookings`

Auth: cookie. Selalu boleh (termasuk akun expired).

Daftar booking milik user + angka ringkasan (`metrics`) untuk kartu di atas daftar.

## Request

Query:

| Param | Tipe | Wajib | Default | Aturan |
| --- | --- | --- | --- | --- |
| `search` | string | tidak | - | cocok ke **nama** atau **lokasi** (tidak peka huruf besar/kecil), maks 100 karakter. Nomor WhatsApp tidak dicari |
| `status` | string | tidak | semua | `INQUIRY`, `PENDING_DP`, `CONFIRMED`, `COMPLETED`, `CANCELLED` |
| `from` | ISO 8601 + offset | tidak | - | `start_at` ≥ `from` |
| `to` | ISO 8601 + offset | tidak | - | `start_at` ≤ `to` |
| `order` | string | tidak | `desc` | `asc` / `desc`, urut berdasarkan `start_at` |
| `page` | number | tidak | 1 | min 1 |
| `limit` | number | tidak | 20 | 1-100 |
| `tz` | string | tidak | zona akun | nama zona IANA (`Asia/Jakarta`). Hanya menentukan "hari ini" untuk `metrics.today`. Biasanya **tidak perlu dikirim** |

`from` / `to` wajib pakai offset zona waktu (`Z` atau `+07:00`), lihat [datetime-timezone.md](../general/datetime-timezone.md). Semua filter bisa digabung (AND).

Contoh: `GET /api/bookings?search=kampus&status=CONFIRMED&from=2026-12-01T00:00:00%2B07:00&to=2026-12-31T23:59:59%2B07:00&page=1`

## Response sukses

`200 OK`

```json
{
  "metrics": { "total": 41, "today": 2, "paid": 30, "unpaid": 8 },
  "data": [
    {
      "id": "01JD8ZQ4M7K3V9X2T5B6N1C0HW",
      "name": "Budi Santoso",
      "status": "CONFIRMED",
      "start_at": "2026-12-10T01:00:00.000Z",
      "end_at": "2026-12-10T03:00:00.000Z",
      "location": "Kampus UGM",
      "total_price": 350000,
      "payment_status": "UNPAID",
      "total_modal": 120000,
      "profit": 230000
    }
  ],
  "paging": { "page": 1, "limit": 20, "total": 12, "total_pages": 1 }
}
```

### `metrics`

Dihitung untuk **semua booking milik user**: tidak ikut filter, pencarian, maupun halaman. Cocok untuk kartu ringkasan yang tetap sama saat user mengetik di kolom cari.

| Field | Arti |
| --- | --- |
| `total` | semua booking, semua status (termasuk `CANCELLED`) |
| `today` | booking yang sesinya (`start_at`) jatuh **hari ini** menurut zona waktu akun, tanpa `CANCELLED` |
| `paid` | lunas: total pembayaran ≥ `total_price`, tanpa `CANCELLED` |
| `unpaid` | belum lunas: total pembayaran < `total_price` (termasuk yang baru bayar DP), tanpa `CANCELLED` |

`paid + unpaid = total - jumlah booking CANCELLED`. Booking yang dibatalkan sengaja nggak dihitung lunas / belum lunas supaya nggak menggelembungkan angka "belum lunas".

### `data[]`

| Field | Keterangan |
| --- | --- |
| `payment_status` | `PAID` (lunas) atau `UNPAID` (belum lunas, termasuk yang baru bayar sebagian). Aturan sama dengan `paid` / `unpaid` di atas |
| `total_modal` | jumlah semua item modal booking itu (0 kalau belum ada) |
| `profit` | `total_price - total_modal`, dari harga booking (bukan uang yang sudah dibayar). Negatif = rugi. Lihat [modal](../modal/overview.md#keuntungan) |

Detail lengkap (WhatsApp, paket, biaya tambahan, jumlah dibayar, sisa tagihan, dst) ada di `GET /api/bookings/:id`.

### `paging`

`total` = jumlah booking yang cocok dengan filter (bukan `metrics.total`).

## Error

| Status | Code | Kapan |
| --- | --- | --- |
| 400 | pesan validasi | Query nggak valid (`status=foo`, `limit=500`, `from` tanpa offset, `tz` bukan zona IANA, query asing) |

## Catatan frontend

- Filter tanggal: kirim batas awal dan akhir hari lokal user dengan offset (`2026-12-01T00:00:00+07:00`). Di query string `+` harus di-encode `%2B` (axios `params` otomatis).
- Debounce input `search` (±400 ms).
- Zona waktu: ambil dari data akun (`GET /me`), nggak perlu dikirim ke endpoint ini.
