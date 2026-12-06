# Langganan: trial dan pembayaran (Midtrans)

Token **dihapus**. PRO dibeli lewat Midtrans (Snap), sekali bayar per pembelian, tanpa auto-debit. Tiap pembayaran yang lunas menambah masa PRO.

| Method | Path                                | Auth                                      | Dokumen                                                     |
| ------ | ----------------------------------- | ----------------------------------------- | ----------------------------------------------------------- |
| GET    | `/api/subscription`                 | cookie                                    | [get-subscription](get-subscription.md)                     |
| GET    | `/api/subscription/plans`           | cookie                                    | [get-plans](get-plans.md)                                   |
| POST   | `/api/subscription/start-trial`     | cookie                                    | [start-trial](start-trial.md)                               |
| POST   | `/api/subscription/checkout`        | cookie                                    | [checkout](checkout.md)                                     |
| GET    | `/api/subscription/orders`          | cookie                                    | [list-orders](list-orders.md)                               |
| GET    | `/api/subscription/orders/:id`      | cookie                                    | [get-order](get-order.md)                                   |
| POST   | `/api/public/midtrans/notification` | **tanpa cookie** (diverifikasi signature) | [midtrans-notification](../public/midtrans-notification.md) |

Error dikembalikan sebagai **error code** (nilai error-nya persis seperti di tabel di bawah).

## Paket

Satu kasta PRO, bedanya cuma durasi. Dikonfigurasi di `config/billing.js`:

| `plan_code` | Durasi   | Harga      |
| ----------- | -------- | ---------- |
| `PRO_30`    | 30 hari  | Rp 20.000  |
| `PRO_365`   | 365 hari | Rp 200.000 |

Durasi dihitung dalam **hari** (bukan bulan / tahun): masa baru = waktu lunas + `days` x 24 jam, sampai milidetik. Beli jam 01:00 → habis jam 01:00 (30 / 365 hari kemudian), bukan 23:59. Frontend **jangan** menghitung sendiri, pakai `pro_ends_at` / `ends_at` dari server.

## Alur

```
Login → plan NONE
   ├─ "Coba gratis 7 hari"  POST /subscription/start-trial          → TRIAL
   └─ "Beli PRO"            GET  /subscription/plans                (pilihan + client key)
                            POST /subscription/checkout {plan_code} → snap_token
                            window.snap.pay(snap_token)             (user bayar di popup Midtrans)
                                   │
                  ┌────────────────┴─────────────────┐
        Midtrans → POST /api/public/midtrans/notification    onSuccess / onPending di frontend
        (server ke server, ini yang utama)                    GET /subscription/orders/:id (polling)
                  └────────────────┬─────────────────┘
                          order PAID, plan = PRO, pro_ends_at bertambah
```

- **Kapan akses diberikan?** Hanya setelah Midtrans mengonfirmasi lunas (backend menanyakan ulang ke Status API Midtrans, isi notifikasi saja nggak dipercaya). Callback `onSuccess` di browser **bukan** bukti bayar; setelah itu frontend polling `GET /subscription/orders/:id` sampai `status` bukan `PENDING`.
- **Masa PRO menumpuk.** Bayar saat PRO masih aktif: ditambah di belakang sisa masa (`pro_ends_at + days`). Bayar saat trial masih berjalan: sisa trial ikut dihitung (`trial_ends_at + days`), nggak hangus. Sudah habis / belum pernah: mulai dari waktu lunas.
- **Aman dari klik ganda.** Menekan "beli" berkali-kali untuk paket yang sama mengembalikan order PENDING yang sama (satu halaman bayar).
- **Aman dari notifikasi ganda / terlambat / urutan terbalik.** Masa PRO ditambah paling banyak **sekali per order**, apa pun yang terjadi.
- **Webhook terlewat** (server mati / deploy, URL notifikasi salah): `GET /subscription`, `GET /subscription/orders`, dan `GET /subscription/orders/:id` menanyakan sendiri order yang masih PENDING ke Midtrans, jadi user yang sudah bayar tetap jadi PRO begitu membuka aplikasi. Cadangan lain: skrip `scripts/reconcile-subscription-orders.js`.
- **PRO permanen** (peninggalan token lama): `POST /checkout` ditolak `PLAN_ALREADY_PERMANENT` supaya nggak ada yang bayar percuma.

## Status order

| `status`       | Arti                                                                                                                                                     | Akses diberikan? |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| `PENDING`      | menunggu bayar (halaman Snap terbuka / VA sudah dibuat)                                                                                                  | belum            |
| `PAID`         | lunas, masa PRO sudah ditambahkan                                                                                                                        | ya               |
| `FAILED`       | ditolak (mis. kartu), user masih bisa mencoba lagi di Snap yang sama                                                                                     | belum            |
| `EXPIRED`      | kedaluwarsa tanpa bayar                                                                                                                                  | tidak            |
| `CANCELLED`    | dibatalkan                                                                                                                                               | tidak            |
| `NEEDS_REVIEW` | perlu dicek manual: nominal di Midtrans beda dengan order, atau status berubah **setelah** lunas (refund / chargeback). Akses **tidak** dicabut otomatis | tidak diubah     |

## Status akun

`GET /subscription` memberi `plan` + `status`:

| `plan`  | `status`  | Arti                     | Boleh nulis data?                                                                                    |
| ------- | --------- | ------------------------ | ---------------------------------------------------------------------------------------------------- |
| `NONE`  | `NONE`    | Baru daftar, belum pilih | Kuota **free** (booking, klien, paket, checklist, modal). Fitur lain read-only (`PLAN_NOT_SELECTED`) |
| `TRIAL` | `TRIAL`   | Trial berjalan           | Ya, kuota PRO (sama dengan PRO)                                                                      |
| `TRIAL` | `EXPIRED` | Trial habis              | Kuota **free**. Fitur lain read-only (`TRIAL_EXPIRED`)                                               |
| `PRO`   | `ACTIVE`  | Langganan aktif          | Ya, kuota PRO                                                                                        |
| `PRO`   | `EXPIRED` | Langganan habis          | Kuota **free**. Fitur lain read-only (`PLAN_EXPIRED`)                                                |

Super admin selalu `ACTIVE` (kuota PRO). Data selalu bisa dibaca (GET) walaupun expired.

## Daftar error code

| Status | Code                                                   | Muncul di             | Aksi frontend                                                                                    |
| ------ | ------------------------------------------------------ | --------------------- | ------------------------------------------------------------------------------------------------ |
| 409    | `TRIAL_NOT_AVAILABLE`                                  | start-trial           | Trial sudah pernah dipakai / sudah punya plan; sembunyikan tombolnya                             |
| 409    | `PLAN_ALREADY_PERMANENT`                               | checkout              | Akun sudah PRO permanen, sembunyikan tombol beli                                                 |
| 429    | `TOO_MANY_PENDING_ORDERS`                              | checkout              | Terlalu banyak order menunggu bayar (maks 10 per 24 jam); minta user menyelesaikan atau menunggu |
| 404    | `ORDER_NOT_FOUND`                                      | get-order             | Order nggak ada / bukan milik user                                                               |
| 500    | `PAYMENT_NOT_CONFIGURED`                               | checkout              | Server key Midtrans belum diisi di env (masalah deploy, bukan user)                              |
| 502    | `PAYMENT_GATEWAY_ERROR`                                | checkout              | Midtrans menolak / error. Tampilkan "coba lagi sebentar lagi"                                    |
| 502    | `PAYMENT_GATEWAY_UNAVAILABLE`                          | checkout              | Midtrans nggak bisa dihubungi. Sama: coba lagi                                                   |
| 403    | `PLAN_NOT_SELECTED` / `TRIAL_EXPIRED` / `PLAN_EXPIRED` | endpoint tulis        | Arahkan ke halaman beli                                                                          |
| 403    | `BOOKING_LIMIT_REACHED` dst                            | endpoint pembuat data | Kuota plan habis. Lihat [kuota plan](../plan/quota.md)                                           |

Kode token (`TOKEN_NOT_FOUND`, `TOKEN_ALREADY_USED`, `TOKEN_REVOKED`) **sudah dihapus**. Error auth dari middleware: lihat [auto-refresh](../auth/auto-refresh.md#kode-error-middleware).

## Catatan frontend

- Midtrans Snap: muat `snap_js_url` dengan `data-client-key` dari [get-plans](get-plans.md), lalu `window.snap.pay(snap_token, { onSuccess, onPending, onError, onClose })`. Di semua callback, lakukan hal yang sama: polling `GET /subscription/orders/:id` tiap ±3 detik (maks ±2 menit untuk kartu / e-wallet; VA bisa lebih lama karena user transfer dulu) dan berhenti kalau `status !== "PENDING"`.
- Setelah `PAID`, respons order sudah membawa `subscription` terbaru: update cache (`["subscription"]`, `["me"]`).
- Tombol "Beli" aman ditekan lagi: dapat order yang sama (`200`) atau order baru (`201`).
- Tampilkan riwayat dari [list-orders](list-orders.md); order `PENDING` punya `snap_token` / `redirect_url` kalau user mau melanjutkan.
