# List Orders

`GET /api/subscription/orders`

Auth: cookie. Selalu boleh.

Riwayat pembelian milik akun ini, terbaru dulu (maks 50). Sebelum menjawab, order `PENDING` yang dibuat dalam 7 hari terakhir ditanyakan ke Midtrans (paling sering sekali per 30 detik per order), jadi pembayaran yang notifikasinya terlewat ikut beres. Kalau Midtrans sedang bermasalah, endpoint ini **tetap sukses** dengan data tersimpan.

## Response sukses

`200 OK` — `{ "data": [ <Order>, ... ] }`. Bentuk `<Order>` sama dengan respons [checkout](checkout.md); `snap_token` dan `redirect_url` hanya terisi saat `status === "PENDING"`, selain itu `null`.
