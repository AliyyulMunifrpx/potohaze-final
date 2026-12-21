# Fintar Webhook

`POST /api/public/fintar/webhook`

**Tanpa cookie / login.** Dipanggil Fintar dari server mereka. Keamanan = verifikasi signature HMAC-SHA256, bukan auth.

Daftarkan URL lengkap endpoint ini di dashboard Fintar (bagian Webhook) di domain backend: HTTPS, **tanpa redirect**, nggak lewat auth / CSRF / Origin check / rate limiter. Mode sandbox dan production punya endpoint dan **secret** masing-masing. Secret-nya masuk env `FINTAR_WEBHOOK_SECRET`.

## Yang dilakukan server

1. Ambil body **mentah** persis seperti diterima (bukan hasil parse lalu stringify) dan header `Fintar-Signature-V1` (`t=<unix>,v1=<hex>`).
2. Hitung `HMAC-SHA256(secret, "<t>.<body mentah>")`, bandingkan dengan `v1` (timing-safe; kalau ada beberapa `v1`, satu yang cocok cukup). Timestamp melenceng lebih dari 5 menit dari jam server ditolak. Salah → `403`.
3. Body bukan JSON → `400`. Event yang tipenya bukan `payment.*` → `200 IGNORED`.
4. Cari order: dari `external_id` (harus berawalan `SUB-`; yang lain `200 IGNORED`, berguna kalau akun Fintar dipakai aplikasi lain), atau dari id transaksi (`payreq_...`) kalau `external_id` nggak ada. Order nggak ketemu → `200 IGNORED`. Sama sekali nggak ada petunjuk → `400 INVALID_EVENT` + isi body dicatat di log.
5. Tanya **API Fintar** untuk transaksi itu dan pakai hasilnya sebagai status sebenarnya (isi webhook nggak dipercaya: tahan webhook palsu, ganda, dan terbalik urutan).
6. Terapkan status. Saat lunas: nominal di Fintar harus sama persis dengan `amount` order, lalu **dalam satu transaksi database** (baris user dikunci): order jadi `PAID` + `pro_ends_at` ditambah. Paling banyak sekali per order.

## Balasan

| Status | Body | Arti | Fintar |
| --- | --- | --- | --- |
| 200 | `{ "data": "OK" }` | diproses (termasuk webhook ganda: aman, nggak menambah lagi) | berhenti |
| 200 | `{ "data": "IGNORED" }` | bukan urusan kita (event lain / order bukan milik kita) | berhenti |
| 400 | `INVALID_BODY` / `INVALID_EVENT` | body rusak / nggak bisa dikenali | mengulang |
| 403 | `INVALID_SIGNATURE` | signature salah, timestamp basi, atau header hilang | mengulang |
| 502 | `PAYMENT_GATEWAY_UNAVAILABLE` / `PAYMENT_GATEWAY_ERROR` | API Fintar gagal dihubungi atau menolak (termasuk batas baca 1x/detik per transaksi) | mengulang |
| 503 | `GATEWAY_STATUS_NOT_READY` | Fintar belum punya transaksi untuk order itu | mengulang |
| 500 | `PAYMENT_NOT_CONFIGURED` | `FINTAR_API_KEY` / `FINTAR_WEBHOOK_SECRET` belum diisi | mengulang |
| 500 | `RAW_BODY_MISSING` | salah pasang parser body (lihat INSTALL): sengaja gagal keras daripada melewatkan verifikasi | mengulang |
| 500 | - | error server (mis. database putus). Tidak ada yang berubah (transaksi dibatalkan) | mengulang |

Kalau semua ulangan Fintar habis, pembayaran tetap beres lewat sinkron otomatis ([get-subscription](../subscription/get-subscription.md), [list-orders](../subscription/list-orders.md), [get-order](../subscription/get-order.md)) atau skrip `scripts/reconcile-subscription-orders.js`.

## Pemetaan status

| Fintar (`status`) | Order |
| --- | --- |
| `succeeded` | `PAID` |
| `pending` | `PENDING` |
| `failed` | `FAILED` |
| `canceled` | `CANCELLED` |
| `expired` | `EXPIRED` |
| status lain yang belum dikenal | diabaikan |

Order yang sudah `PAID` hanya bisa pindah ke `NEEDS_REVIEW`. `EXPIRED` / `CANCELLED` / `FAILED` bisa menjadi `PAID` kalau Fintar benar-benar menyatakan uang masuk (pembayaran bisa datang setelah kedaluwarsa).

**Refund:** Fintar nggak punya status refund di transaksi; refund kamu transfer sendiri dari rekeningmu. Order tetap `PAID`, akses nggak dicabut otomatis. Catat sendiri kalau kamu me-refund (dan cabut PRO manual di database kalau perlu).
