# Render Chat Template Klien (tagih piutang)

`GET /api/customers/:id/chat-templates/:templateId/render`

Auth: Cookie sesi (login). Selalu boleh (tidak butuh trial / PRO aktif).

Mengisi template chat (jenis apa pun, biasanya `PAYMENT_REMINDER`) dengan data satu klien: piutangnya dari **semua booking klien itu yang belum lunas**. Tidak menyimpan apa pun. FE yang membuka WhatsApp (`https://wa.me/<nomor>?text=<text yang di-encode>`; nomor ada di `customer.whatsapp`, bisa `null` kalau klien tanpa nomor).

Untuk tombol di data klien dan di dashboard "klien belum lunas" (`unpaid_clients[].customer_id`). Pesan per **booking** tetap lewat [render booking](render-chat-template.md).

## Request

Path:

| Param        | Tipe   | Aturan                                                                                                       |
| ------------ | ------ | ------------------------------------------------------------------------------------------------------------ |
| `id`         | string | id klien (uuid), milik user                                                                                  |
| `templateId` | string | id template (uuid), milik user atau bawaan aktif, jenis apa pun (FE biasanya menampilkan `PAYMENT_REMINDER`) |

Query:

| Param | Tipe   | Wajib | Aturan                                                                                  |
| ----- | ------ | ----- | --------------------------------------------------------------------------------------- |
| `tz`  | string | tidak | zona IANA (mis. `Asia/Makassar`), menimpa zona akun untuk format tanggal di `{rincian}` |

Contoh: `GET /api/customers/6f1e…/chat-templates/10000000-0000-4000-8000-000000000009/render`

## Response sukses

`200 OK`

```json
{
  "data": {
    "template": {
      "id": "10000000-0000-4000-8000-000000000009",
      "name": "Tagih piutang",
      "kind": "PAYMENT_REMINDER"
    },
    "customer": {
      "id": "6f1e…",
      "name": "Andi Pratama",
      "whatsapp": "081234567890"
    },
    "text": "Halo Andi, ada sisa pembayaran Rp500.000 (2 booking):\n• Wisuda, 10 Des 2026 — sisa Rp200.000\n• Prewedding, 20 Des 2026 — sisa Rp300.000\nBCA 1234567890 a.n. Hann",
    "missing": [],
    "receivable": { "total": 500000, "booking_count": 2 },
    "timezone": "Asia/Jakarta"
  }
}
```

Template untuk contoh di atas: `Halo {panggilan}, ada sisa pembayaran {piutang} ({jumlah_booking} booking):\n{rincian}\n{rekening}`.

- `text`: isi pesan. Placeholder yang tidak bisa diisi **dibiarkan** dan dicatat di `missing`. Lihat tabel di bawah.
- `receivable`: total dan jumlah booking yang dipakai, untuk ditampilkan di FE.

## Placeholder di render klien

Semua angka di bawah dihitung dari booking klien yang **belum lunas** saja (aturan piutang di bawah), jadi template pengingat pelunasan yang dibuat untuk booking tetap terisi:

| Placeholder             | Isi di render klien                                                                |
| ----------------------- | ---------------------------------------------------------------------------------- |
| `{nama}`, `{panggilan}` | nama klien (data klien), kata pertama                                              |
| `{piutang}`, `{sisa}`   | total sisa semua booking belum lunas (dua-duanya angka yang sama)                  |
| `{info_sisa}`           | `Sisa pembayaran <piutang>`                                                        |
| `{total}`               | jumlah `total_price` booking yang belum lunas                                      |
| `{dibayar}`             | jumlah pembayaran di booking yang belum lunas (`{total}` - `{dibayar}` = `{sisa}`) |
| `{status_bayar}`        | `Belum bayar` (belum ada pembayaran sama sekali) atau `Belum lunas`                |
| `{jumlah_booking}`      | jumlah booking yang belum lunas                                                    |
| `{rincian}`             | satu baris per booking belum lunas, sesi terlama dulu                              |
| `{rekening}`            | daftar rekening (`missing` kalau belum ada rekening)                               |

**Dibiarkan + `missing`** (khusus satu sesi / satu pembayaran, klien dengan banyak booking tidak punya satu nilai): `{paket}`, `{jenis_sesi}`, `{universitas}`, `{tanggal}`, `{tanggal_pendek}`, `{jam}`, `{lokasi}`, `{jumlah_orang}`, `{hari_lagi}`, `{dp}`, `{link_drive}`, `{no_nota}`, `{judul_nota}`, `{label_bayar}`, `{catatan_nota}`, `{jam_nota}`. FE: kalau `missing` berisi selain `rekening`, tampilkan peringatan (template itu dibuat untuk satu booking) dan jangan kirim teksnya apa adanya.

## Apa yang dihitung sebagai piutang

Sama persis dengan `unpaid_clients` di [dashboard](../dashboard/overview.md), jadi `{piutang}` selalu sama dengan `receivable` klien itu di dashboard:

- booking milik user dan milik klien itu, status `PENDING_DP`, `CONFIRMED`, atau `COMPLETED` (`INQUIRY` dan `CANCELLED` tidak dihitung),
- sisa = `total_price` dikurangi jumlah semua pembayaran booking itu,
- hanya booking yang sisanya **lebih dari 0** (lunas atau kelebihan bayar tidak masuk).

Dihitung ulang setiap render, jadi selalu kondisi saat ini. Urutan `{rincian}`: sesi terlama dulu. Nama di `{rincian}`: jenis sesi booking (kalau kosong: nama paket). Tanggal sesi memakai zona waktu akun (atau `?tz=`).

## Error

| Status | Code                               | Kapan                                                                                                                                                                                     |
| ------ | ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 400    | pesan validasi                     | `id` / `templateId` bukan uuid, atau `tz` tidak valid                                                                                                                                     |
| 401    | `UNAUTHORIZED` / `SESSION_EXPIRED` | Belum login / sesi habis                                                                                                                                                                  |
| 404    | `CUSTOMER_NOT_FOUND`               | Klien nggak ada / bukan milik user                                                                                                                                                        |
| 404    | `CHAT_TEMPLATE_NOT_FOUND`          | Template nggak ada, milik user lain, atau bawaan nonaktif                                                                                                                                 |
| 409    | `NO_RECEIVABLE`                    | Klien tidak punya booking yang belum lunas (mis. baru saja dilunasi). Tidak ada pesan tagihan yang dibuat; FE menampilkan "klien ini sudah tidak punya piutang" dan menyegarkan dashboard |

## Catatan untuk FE

- `customer_id` di `unpaid_clients` bisa `null` untuk booking lama tanpa klien tertaut; tombolnya tidak bisa dipanggil untuk baris itu.
- Endpoint ini tidak memakai `payment_id` (placeholder nota `{no_nota}` dst. level booking); kalau terkirim, diabaikan.
