# GET /api/admin/dashboard

Ringkasan untuk dashboard super admin: pengguna, plan, pendapatan, order bermasalah, akun yang akan berakhir, penggunaan, dan aktivitas terbaru.

Auth: login (cookie), role `SUPER_ADMIN`. Respons `Cache-Control: no-store`.

Cakupan semua angka: akun role `USER` (super admin tidak dihitung sebagai pengguna). Semua angka dihitung dari **satu** waktu `generated_at`, jadi plan "habis" atau "masih aktif" konsisten di seluruh respons.

## Query (opsional)

| Param | Keterangan                                                                                                                                     |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `tz`  | Zona IANA (mis. `Asia/Jakarta`, `Asia/Makassar`) untuk batas "bulan ini". Tanpa `tz`: zona akun admin, lalu `Asia/Jakarta`. Tidak valid: `400` |

## Response 200

```json
{
  "data": {
    "timezone": "Asia/Jakarta",
    "generated_at": "2026-12-06T06:00:00.000Z",
    "users": {
      "total": 120,
      "suspended": 2,
      "new_this_month": 14,
      "new_last_month": 9,
      "active_last_30_days": 61
    },
    "plans": {
      "none": 20,
      "trial": 18,
      "pro": 55,
      "pro_permanent": 3,
      "expired_trial": 17,
      "expired_pro": 10
    },
    "revenue": {
      "currency": "IDR",
      "this_month": 840000,
      "last_month": 620000,
      "all_time": 3900000,
      "paid_orders_this_month": 30,
      "paid_orders_all_time": 190,
      "paying_customers": 72
    },
    "orders": {
      "pending": 3,
      "needs_review": { "count": 1, "amount": 200000 }
    },
    "monthly": [
      {
        "month": "2026-07",
        "revenue": 400000,
        "paid_orders": 20,
        "new_users": 8
      },
      {
        "month": "2026-12",
        "revenue": 840000,
        "paid_orders": 30,
        "new_users": 14
      }
    ],
    "expiring_soon": {
      "window_days": 7,
      "count": 6,
      "users": [
        {
          "id": "uuid",
          "name": "Siti",
          "email": "siti@mail.com",
          "business_name": "Siti Photo",
          "plan": "PRO",
          "ends_at": "2026-12-07T01:00:00.000Z",
          "days_left": 1
        }
      ]
    },
    "usage": { "bookings_total": 1480, "bookings_this_month": 210 },
    "recent": {
      "signups": [
        {
          "id": "uuid",
          "name": "Budi",
          "email": "budi@mail.com",
          "business_name": null,
          "status": "TRIAL",
          "created_at": "..."
        }
      ],
      "payments": [
        {
          "order_id": "SUB-...",
          "plan_code": "PRO_30",
          "days": 30,
          "amount": 20000,
          "paid_at": "...",
          "user": { "id": "uuid", "name": "Ani", "email": "ani@mail.com" }
        }
      ]
    }
  }
}
```

## Arti tiap angka

| Field                                     | Definisi                                                                                                                                                                                              |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `users.total`                             | Semua akun `USER` = jumlah semua bucket di `plans` kecuali `pro_permanent` (subset dari `pro`)                                                                                                        |
| `users.suspended`                         | `is_active = false` (tetap ikut dihitung di `plans`)                                                                                                                                                  |
| `users.new_this_month` / `new_last_month` | Dibuat di bulan kalender itu menurut `timezone`                                                                                                                                                       |
| `users.active_last_30_days`               | User **unik yang membuat minimal 1 booking** dalam 30 hari terakhir. Sengaja bukan "login 30 hari": sesi tetap hidup lewat refresh token, jadi `last_login_at` tidak menggambarkan pemakaian          |
| `plans.none`                              | Belum pilih trial / beli                                                                                                                                                                              |
| `plans.trial`                             | Trial berjalan (`trial_ends_at` > sekarang)                                                                                                                                                           |
| `plans.pro`                               | PRO aktif: permanen atau `pro_ends_at` > sekarang. Sudah termasuk `pro_permanent`                                                                                                                     |
| `plans.expired_trial`                     | Trial habis (termasuk `trial_ends_at` kosong). Pas di waktu habis = habis                                                                                                                             |
| `plans.expired_pro`                       | PRO habis. Ini pelanggan berbayar yang belum memperpanjang                                                                                                                                            |
| `revenue.*`                               | Dari order `PAID` saja. Bulan = `paid_at` menurut `timezone`. `all_time` mencakup juga di luar 6 bulan di `monthly`                                                                                   |
| `revenue.paying_customers`                | User unik dengan minimal 1 order `PAID` (bayar 3x tetap 1)                                                                                                                                            |
| `orders.pending`                          | Order `PENDING` yang dibuat dalam 24 jam terakhir (umur halaman Snap). Yang lebih lama dianggap ditinggalkan                                                                                          |
| `orders.needs_review`                     | Semua order `NEEDS_REVIEW` (nominal gateway beda, atau refund / cancel setelah dibayar) dan jumlah nominal ordernya. **Perlu dicek manual**                                                           |
| `monthly`                                 | 6 bulan kalender terakhir, paling lama dulu, yang terakhir = bulan ini. Bulan tanpa data = 0                                                                                                          |
| `expiring_soon`                           | Trial dan PRO **aktif** yang habis dalam 7 hari ke depan (pas 7 hari ikut). Tidak termasuk PRO permanen dan akun suspended. `count` = total; `users` = 5 paling dekat, `days_left` dibulatkan ke atas |
| `usage.bookings_*`                        | Booking milik akun `USER`; bulan ini menurut `timezone`                                                                                                                                               |
| `recent.signups`                          | 5 pendaftar terbaru. `status` = `NONE` / `TRIAL` / `ACTIVE` / `EXPIRED` (sama dengan `GET /api/subscription`)                                                                                         |
| `recent.payments`                         | 5 pembayaran `PAID` terbaru                                                                                                                                                                           |

## Catatan

- **Pendapatan = order `PAID`, belum dikurangi refund.** Kalau Midtrans melaporkan refund / cancel setelah dibayar, order masuk `NEEDS_REVIEW` (akses user tidak dicabut otomatis) tetapi pendapatannya masih terhitung sampai kamu menyelesaikannya. Karena itu `orders.needs_review` layak ditampilkan mencolok.
- Nominal selalu rupiah bulat (`IDR`, tanpa desimal).
- `monthly` cocok langsung untuk grafik batang (pendapatan) dan garis (user baru); kedua seri memakai bulan yang sama.
- Endpoint lama `GET /api/admin/stats` (jumlah user saja) tidak diubah dan angkanya sudah tercakup di sini.

## Error

| Status    | Kapan                                                    |
| --------- | -------------------------------------------------------- |
| 400       | `tz` bukan zona IANA yang valid, atau ada query lain     |
| 401 / 403 | Belum login / bukan `SUPER_ADMIN` (dari middleware auth) |
