# Notifikasi

Lonceng di pojok atas FE. Semua kejadian penting menulis satu baris ke tabel `notification`; FE membacanya lewat **polling**. Tidak perlu Socket.io di endpoint mana pun.

## Cara kerja

```
kejadian (klien pilih foto, Midtrans lunas, jadwal besok, ...)
        │  notify(...)            ← satu fungsi, src/lib/notify.js
        ▼
   tabel notification  ◄── FE: GET /api/notifications/unread-count tiap 60 detik
```

- Kejadian **langsung** (klien menyimpan pilihan foto, pembayaran langganan) memanggil `notify()` di service / webhook tempat kejadian itu terjadi.
- Kejadian **berbasis waktu** (sesi besok, deadline, PRO hampir habis, DP belum masuk) dibuat oleh penjadwal di dalam server (`startNotificationScheduler()`, tiap 10 menit).
- Semuanya **idempoten** lewat `dedupe_key` (unik per user): webhook diulang, penjadwal jalan dua kali, atau server lebih dari satu instance tidak menghasilkan notifikasi ganda.
- Notifikasi **tidak pernah menggagalkan** proses utamanya. Gagal menulis notifikasi hanya dicatat di log; pilihan foto klien dan pemberian PRO tetap jalan.

## Polling: seberapa ringan?

`GET /api/notifications/unread-count` = satu `count` terindeks `(user_id, read_at)` yang dibatasi 100 baris, jadi murah walau ribuan notifikasi menumpuk.

Aturan untuk FE:
- Interval **60 detik**, dan **hanya saat tab terlihat** (`document.visibilityState === "visible"`). Tab di background tidak polling.
- Ambil ulang saat tab kembali fokus (`visibilitychange` / `focus`), supaya angka langsung segar.
- Ambil daftar (`GET /api/notifications`) hanya saat lonceng dibuka.

Hitungan kasar: 5000 user, semuanya online dan tabnya terbuka, interval 60 detik ≈ 83 request/detik. Kenyataannya jauh lebih kecil (tidak semua online bersamaan, tab background tidak polling).

**Yang sebenarnya paling berat bukan query notifikasinya, tapi `authMiddleware`**: tiap request memanggil `supabase.auth.getUser()` (jaringan ke Supabase) lalu `syncUser` (satu query DB). Itu juga berlaku untuk semua endpoint lain, jadi polling menambah beban di bagian itu. Kalau nanti terasa, opsi yang paling berpengaruh adalah menyimpan hasil `getUser` per access token selama 30–60 detik di memori server. Konsekuensinya: sesi yang dicabut masih dianggap valid sampai TTL habis (status `is_active` tetap dicek ke DB). **Ini tidak kupasang**; middleware-mu tidak kuubah tanpa diminta.

Ke depan, kalau mau real-time, cukup tambah pengiriman di dalam `notify()`; tabel dan endpoint tidak berubah.

## Tipe notifikasi

| Tipe | Kapan | Kunci idempotensi |
|---|---|---|
| `GALLERY_SELECTED` | klien menyimpan pilihan foto (jumlah > 0). Simpan ulang **memperbarui** notifikasi yang sama dan memunculkannya lagi sebagai belum dibaca | `gallery_selected:{booking}` |
| `SUBSCRIPTION_PAID` | pembayaran langganan lunas dan PRO diberikan. Sekaligus menandai notifikasi `PLAN_ENDING` / `PLAN_EXPIRED` yang belum dibaca sebagai dibaca | `sub_order:{order}:paid` |
| `SUBSCRIPTION_PAYMENT_FAILED` | pesanan berubah ke gagal / kedaluwarsa. Dibatalkan user (`cancel`) dan perlu-review tidak diberi notifikasi | `sub_order:{order}:FAILED` / `:EXPIRED` |
| `SESSION_REMINDER` | sesi pemotretan **besok** atau **hari ini** (booking `INQUIRY` / `PENDING_DP` / `CONFIRMED`). Sekali per booking per jadwal; jadwal diubah = pengingat baru | `session:{booking}:{start_at}` |
| `DEADLINE_SOON` | deadline tahap workflow hari ini / besok, belum selesai | `deadline:{wb}:{deadline}:soon` |
| `DEADLINE_OVERDUE` | deadline terlewat dalam 3 hari terakhir dan belum selesai | `deadline:{wb}:{deadline}:overdue` |
| `PLAN_ENDING` | trial / PRO berakhir ≤ 3 hari, lalu ≤ 1 hari (dua notifikasi terpisah) | `plan_ending:{plan}:{ends_at}:{3\|1}` |
| `PLAN_EXPIRED` | trial / PRO sudah berakhir (dalam 3 hari terakhir) | `plan_expired:{plan}:{ends_at}` |
| `DP_UNPAID` | booking `PENDING_DP`, sesi ≤ 3 hari lagi, DP belum masuk | `dp_unpaid:{booking}` |
| `PAYMENT_DUE` | sesi sudah lewat (≤ 7 hari lalu), booking `PENDING_DP` / `CONFIRMED` / `COMPLETED` masih ada sisa pembayaran | `payment_due:{booking}` |

"Hari ini / besok" mengikuti **zona waktu akun** (`user.timezone`, bawaan `Asia/Jakarta`). Hanya akun aktif (`is_active`) yang diberi notifikasi berbasis waktu. Semua plan (termasuk free dan expired) menerima notifikasi.

Penjadwal yang mati lalu hidup lagi tidak membanjiri: jendela pindaian dibatasi (49 jam ke depan, 3 hari ke belakang, dst.), dan hanya satu pengingat per ambang.

## Retensi

Penjadwal juga membersihkan: notifikasi **sudah dibaca > 30 hari** atau **apa pun > 90 hari** dihapus.

## Menambah tipe baru

1. Tambah nama di `NOTIFICATION_TYPES` (`src/config/notification.js`). `type` di DB berupa `String`, jadi tidak perlu migrasi.
2. Di tempat kejadian, setelah proses utamanya sukses (dan **di luar transaksi DB**):
   ```js
   await safely(() => notify({
     user_id, type: NOTIFICATION_TYPES.XXX,
     dedupe_key: `xxx:${id}`,        // kejadian yang sama = kunci yang sama
     title: "…", body: "…",
     data: { booking_id },           // untuk FE membuka halaman terkait
   }));
   ```
3. Kalau berbasis waktu, tambah fungsi di `src/lib/notification-jobs.js` yang mengembalikan array notifikasi, lalu daftarkan di `runNotificationJobs`.

Jangan memanggil `notify()` di dalam `prisma.$transaction`: error SQL membatalkan seluruh transaksi.

## Endpoint

| Endpoint | Fungsi |
|---|---|
| [`GET /api/notifications/unread-count`](unread-count.md) | angka lonceng (di-polling) |
| [`GET /api/notifications`](list.md) | daftar, paginasi cursor |
| [`PATCH /api/notifications/:id/read`](mark-read.md) | tandai satu dibaca |
| [`POST /api/notifications/read-all`](read-all.md) | tandai semua dibaca |

Semua: cookie auth, semua plan, hanya notifikasi milik sendiri.
