# Tanggal, jam, dan zona waktu (WIB / WITA / WIT)

## Aturan

1. **Database menyimpan UTC.** Semua kolom tanggal-jam (`start_at`, `end_at`, `deadline`, `payment_at`, `finish_at`, ...).
2. **Response selalu ISO UTC**, contoh `"2026-12-01T02:00:00.000Z"`.
3. **Request wajib bawa offset zona waktu**: `Z` atau `+07:00` / `+08:00` / `+09:00`. Tanpa offset ditolak (400):

```
"start_at" must be an ISO 8601 date-time with timezone offset (e.g. "2026-12-01T09:00:00+07:00" or "2026-12-01T02:00:00Z")
```

Kenapa ditolak: `"2026-12-01T09:00:00"` ambigu. Server menganggapnya jam lokal server (biasanya UTC), jadi jam 09.00 WIB bisa tersimpan sebagai 09.00 UTC = 16.00 WIB. Tanggal yang tidak ada (`2026-02-30`) juga ditolak.

Berlaku untuk: `start_at`, `end_at`, `deadline` (booking), `from` / `to` (filter list booking), `payment_at`, `deadline` / `finish_at` (workflow booking).

## Frontend

Kirim: `new Date(...).toISOString()` (selalu UTC, aman), atau string dengan offset zona user.

Tampilkan dengan zona IANA, bukan hitung offset manual:

| Zona | IANA            | Offset |
| ---- | --------------- | ------ |
| WIB  | `Asia/Jakarta`  | +07:00 |
| WITA | `Asia/Makassar` | +08:00 |
| WIT  | `Asia/Jayapura` | +09:00 |

```js
const fmt = (iso, tz = "Asia/Jakarta") =>
  new Intl.DateTimeFormat("id-ID", {
    timeZone: tz,
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));

fmt("2026-12-01T02:00:00.000Z"); // 1 Des 2026 09.00 (WIB)
fmt("2026-12-01T02:00:00.000Z", "Asia/Makassar"); // 1 Des 2026 10.00 (WITA)
fmt("2026-12-01T02:00:00.000Z", "Asia/Jayapura"); // 1 Des 2026 11.00 (WIT)
```

Input dari form (user pilih jam 09.00 di zona X): ubah ke instan UTC dengan library yang paham zona (dayjs + plugin timezone, date-fns-tz, Temporal), jangan `new Date("2026-12-01T09:00")` karena itu memakai zona browser.

Filter "hari ini" / "bulan ini": hitung batas awal dan akhir di zona user, kirim `from` / `to` dengan offset:

```
GET /api/bookings?from=2026-12-01T00:00:00%2B07:00&to=2026-12-31T23:59:59%2B07:00
```

(`+` di query string harus di-encode jadi `%2B`; axios `params` otomatis meng-encode.)

Zona waktu user disimpan di akun (`user.timezone`, default `Asia/Jakarta`), diubah lewat `PATCH /me` dan dibaca dari `GET /me`. Frontend memakai nilai ini untuk menampilkan jam (`Intl.DateTimeFormat` dengan `timeZone`). Backend memakainya untuk menentukan "hari ini" / "bulan ini" di dashboard. Waktu di database dan response tetap UTC, dan request tetap wajib bawa offset.

## Waktu server adalah satu-satunya acuan untuk langganan

Trial, PRO, dan token dicek memakai jam **server** (`new Date()` di backend) dan `trial_ends_at` / `pro_ends_at` yang tersimpan di database. Jam perangkat user tidak pernah dipakai.
