# Midtrans Notification (webhook)

`POST /api/public/midtrans/notification`

**Tanpa cookie / login.** Dipanggil Midtrans dari server mereka. Keamanan = verifikasi `signature_key` (SHA512), bukan auth.

Daftarkan di pengaturan dashboard Midtrans (**Payment Notification URL**), isi URL lengkap endpoint ini di domain backend (HTTPS, port standar, **tanpa redirect**: kalau URL ini mengalihkan, notifikasi gagal). Sandbox dan production punya pengaturan sendiri-sendiri. Alternatif: isi env `MIDTRANS_NOTIFICATION_URL` supaya URL dikirim per transaksi (`X-Override-Notification`).

## Yang dilakukan server

1. Validasi body (field tambahan dari Midtrans diabaikan).
2. Hitung `SHA512(order_id + status_code + gross_amount + server_key)`, bandingkan dengan `signature_key` (timing-safe). Salah → `403`.
3. `order_id` bukan berawalan `SUB-` atau nggak ada di database → `200 IGNORED` (supaya Midtrans nggak mengulang; berguna kalau akun Midtrans dipakai juga aplikasi lain).
4. Tanya **Status API** Midtrans untuk order itu dan pakai hasilnya sebagai status sebenarnya (isi notifikasi nggak dipercaya: tahan notifikasi palsu, ganda, dan terbalik urutan).
5. Terapkan status. Saat lunas: nominal di Midtrans harus sama persis dengan `amount` order, lalu **dalam satu transaksi database** (baris user dikunci): order jadi `PAID` + `pro_ends_at` ditambah. Paling banyak sekali per order.

## Balasan

| Status | Body                                                    | Arti                                                                              | Midtrans  |
| ------ | ------------------------------------------------------- | --------------------------------------------------------------------------------- | --------- |
| 200    | `{ "data": "OK" }`                                      | diproses (termasuk notifikasi ganda: aman, nggak menambah lagi)                   | berhenti  |
| 200    | `{ "data": "IGNORED" }`                                 | bukan order langganan kita                                                        | berhenti  |
| 400    | pesan validasi                                          | body rusak                                                                        | mengulang |
| 403    | `INVALID_SIGNATURE`                                     | signature salah (palsu)                                                           | mengulang |
| 502    | `PAYMENT_GATEWAY_UNAVAILABLE` / `PAYMENT_GATEWAY_ERROR` | Status API Midtrans gagal dihubungi                                               | mengulang |
| 503    | `GATEWAY_STATUS_NOT_READY`                              | Status API belum punya transaksinya                                               | mengulang |
| 500    | -                                                       | error server (mis. database putus). Tidak ada yang berubah (transaksi dibatalkan) | mengulang |

Midtrans mengulang notifikasi yang gagal sampai 5 kali dalam ±5,5 jam. Kalau semua ulangan habis, pembayaran tetap beres lewat sinkron otomatis ([get-subscription](../subscription/get-subscription.md), [list-orders](../subscription/list-orders.md), [get-order](../subscription/get-order.md)) atau skrip `scripts/reconcile-subscription-orders.js`.

## Pemetaan status

| Midtrans                                                       | Order                                         |
| -------------------------------------------------------------- | --------------------------------------------- |
| `settlement`, `capture` + `fraud_status` `accept`              | `PAID`                                        |
| `capture` + `challenge`, `pending`, `authorize`                | `PENDING`                                     |
| `deny`, `failure`, `capture` + `deny`                          | `FAILED`                                      |
| `cancel`                                                       | `CANCELLED`                                   |
| `expire`                                                       | `EXPIRED`                                     |
| `refund`, `partial_refund`, `chargeback`, `partial_chargeback` | `NEEDS_REVIEW` (akses nggak dicabut otomatis) |
| status lain yang belum dikenal                                 | diabaikan                                     |

Order yang sudah `PAID` hanya bisa pindah ke `NEEDS_REVIEW`. `EXPIRED` / `CANCELLED` bisa menjadi `PAID` kalau Midtrans benar-benar menyatakan uang masuk.
