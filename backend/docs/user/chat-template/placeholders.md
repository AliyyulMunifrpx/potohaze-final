# Placeholder template chat

`GET /api/chat-templates/placeholders`

Auth: Cookie sesi (login). Selalu boleh.

Daftar placeholder yang bisa dipakai di isi template, jenis template, dan batas panjang isi. Untuk editor di FE (tombol sisipkan placeholder).

## Response sukses

`200 OK`

```json
{
  "data": {
    "placeholders": [
      {
        "key": "panggilan",
        "example": "Andi",
        "description": "Panggilan klien = kata pertama dari nama",
        "needs": null
      },
      {
        "key": "dp",
        "example": "Rp150.000",
        "description": "DP yang MASIH harus dibayar = DP diminta dikurangi DP yang sudah dibayar",
        "needs": "dp_amount"
      }
    ],
    "kinds": [
      "DP_REQUEST",
      "FOLLOW_UP",
      "PAYMENT_REMINDER",
      "SESSION_REMINDER",
      "SEND_INVOICE",
      "SEND_GALLERY",
      "THANK_YOU",
      "GENERAL"
    ],
    "max_body_length": 2000
  }
}
```

`needs`: `null` = selalu terisi; `"dp_amount"` / `"bank_account"` / `"gallery"` / `"payment"` = hanya terisi kalau datanya ada (kalau belum, placeholder masuk `missing` saat render). `"client"` = hanya terisi di [render klien](render-customer-chat-template.md) (level klien); di render booking tidak terisi.

## Daftar placeholder

Tulis di template dengan kurung kurawal, mis. `{panggilan}`.

| Placeholder        | Isi                                                                                                 | Contoh                                   | Syarat data                        |
| ------------------ | --------------------------------------------------------------------------------------------------- | ---------------------------------------- | ---------------------------------- |
| `{nama}`           | Nama klien (di booking)                                                                             | `Andi Pratama`                           | -                                  |
| `{panggilan}`      | Panggilan klien = kata pertama dari nama                                                            | `Andi`                                   | -                                  |
| `{paket}`          | Nama paket                                                                                          | `Wisuda Silver`                          | -                                  |
| `{jenis_sesi}`     | Jenis sesi                                                                                          | `Wisuda`                                 | -                                  |
| `{universitas}`    | Universitas / instansi                                                                              | `UGM`                                    | -                                  |
| `{tanggal}`        | Tanggal sesi (hari, tanggal bulan tahun)                                                            | `Kamis, 10 Desember 2026`                | -                                  |
| `{tanggal_pendek}` | Tanggal sesi singkat                                                                                | `10 Des 2026`                            | -                                  |
| `{jam}`            | Jam mulai - selesai sesi + zona waktu                                                               | `09.00 - 11.00 WIB`                      | -                                  |
| `{lokasi}`         | Lokasi sesi                                                                                         | `Kampus UGM`                             | -                                  |
| `{jumlah_orang}`   | Jumlah orang                                                                                        | `2`                                      | -                                  |
| `{hari_lagi}`      | Berapa hari lagi sesi (hari ini / besok / N hari lagi / N hari yang lalu)                           | `3 hari lagi`                            | -                                  |
| `{total}`          | Total tagihan booking                                                                               | `Rp450.000`                              | -                                  |
| `{dp}`             | DP yang MASIH harus dibayar = DP diminta dikurangi DP yang sudah dibayar                            | `Rp150.000`                              | `dp_amount` di booking diisi       |
| `{dibayar}`        | Total yang sudah dibayar (semua pembayaran)                                                         | `Rp250.000`                              | -                                  |
| `{sisa}`           | Sisa tagihan (total dikurangi dibayar)                                                              | `Rp200.000`                              | -                                  |
| `{info_sisa}`      | Kalimat sisa tagihan, atau "Pembayaran sudah lunas"                                                 | `Sisa pembayaran Rp200.000`              | -                                  |
| `{status_bayar}`   | Belum bayar / Belum lunas / Lunas                                                                   | `Belum lunas`                            | -                                  |
| `{rekening}`       | Daftar rekening (satu baris per rekening)                                                           | `BCA 1234567890 a.n. Hann`               | minimal satu rekening              |
| `{link_drive}`     | Link Google Drive gallery booking                                                                   | `https://drive.google.com/...`           | booking punya gallery (link Drive) |
| `{piutang}`        | Total sisa tagihan **semua** booking klien yang belum lunas (sama dengan `receivable` di dashboard) | `Rp450.000`                              | hanya di render klien (`client`)   |
| `{jumlah_booking}` | Jumlah booking klien yang masih punya sisa tagihan                                                  | `2`                                      | hanya di render klien (`client`)   |
| `{rincian}`        | Satu baris per booking yang belum lunas (jenis sesi, tanggal sesi, sisa), urut dari sesi terlama    | `• Wisuda, 10 Des 2026 — sisa Rp200.000` | hanya di render klien (`client`)   |
| `{no_nota}`        | Nomor invoice pembayaran                                                                            | `INV-5YNPQD9A-002`                       | booking punya pembayaran           |
| `{judul_nota}`     | Invoice DP / Invoice Cicilan / Invoice Lunas (sesuai jenis pembayaran)                              | `Invoice Cicilan`                        | booking punya pembayaran           |
| `{label_bayar}`    | DP / Cicilan N / Pelunasan                                                                          | `Cicilan 2`                              | booking punya pembayaran           |
| `{catatan_nota}`   | Catatan pembayaran (kosong kalau tidak ada catatan)                                                 | `Transfer BCA`                           | booking punya pembayaran           |
| `{jam_nota}`       | Jam pembayaran dicatat                                                                              | `14.05 WIB`                              | booking punya pembayaran           |

## Aturan isi

- **Panggilan** = kata pertama `nama` booking (`"Andi Pratama"` -> `Andi`). Belum ada kolom panggilan khusus.
- **Tanggal dan jam** memakai zona waktu akun (atau `?tz=` saat render). Jam menyertakan label `WIB` / `WITA` / `WIT`.
- **`{dp}`** = DP yang masih kurang (DP diminta dikurangi pembayaran bertipe `DP`), bukan DP yang diminta penuh. Kalau sudah terpenuhi isinya `Rp0`.
- **Angka bayar** (`{dibayar}`, `{sisa}`, `{status_bayar}`, `{info_sisa}`, `{dp}`) = kondisi booking saat ini, dari semua pembayaran.
- **Placeholder nota** (`{no_nota}`, `{judul_nota}`, `{label_bayar}`, `{catatan_nota}`, `{jam_nota}`) = dari satu pembayaran: yang dipilih lewat `payment_id`, atau pembayaran terakhir.
- **`{catatan_nota}`** kosong ("") kalau pembayaran tidak punya catatan; itu **bukan** `missing`.
- **`{rekening}`** = satu baris per rekening: `BCA 1234567890 a.n. Hann`.
- **`{link_drive}`** = link Drive gallery booking, terisi walau gallery belum dikirim ke klien.
- **`{hari_lagi}`** = `hari ini` / `besok` / `3 hari lagi` / `2 hari yang lalu` (selisih hari kalender di zona user).
- **`{label_bayar}`** = `DP` / `Cicilan 2` (urutan cicilan) / `Pelunasan`. **`{judul_nota}`** = `Invoice DP` / `Invoice Cicilan` / `Invoice Lunas`.

## Error

| Status | Code                               | Kapan                    |
| ------ | ---------------------------------- | ------------------------ |
| 401    | `UNAUTHORIZED` / `SESSION_EXPIRED` | Belum login / sesi habis |

## Catatan placeholder booking vs klien

Satu template bisa dirender di dua tempat: [render booking](render-chat-template.md) (tombol di detail booking) dan [render klien](render-customer-chat-template.md) (tombol tagih di data klien / dashboard). Di render klien, angka bayar (`{total}`, `{dibayar}`, `{sisa}`, `{info_sisa}`, `{status_bayar}`) diisi dengan jumlah semua booking klien yang belum lunas, jadi template pengingat pelunasan biasa langsung bisa dipakai. Placeholder khusus satu sesi / satu pembayaran (`{paket}`, `{tanggal}`, `{jam}`, `{lokasi}`, `{dp}`, `{no_nota}`, dst) nggak terisi di render klien, dan `{piutang}` / `{jumlah_booking}` / `{rincian}` nggak terisi di render booking: yang nggak terisi dibiarkan apa adanya dan masuk `missing`. Daftar lengkap: [render klien](render-customer-chat-template.md#placeholder-di-render-klien).
