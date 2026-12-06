# Cookie Session (pengganti header Bearer + auto-refresh.md)

Token **tidak pernah** dikirim ke JavaScript. Backend menaruhnya di cookie `httpOnly`, browser mengirimnya sendiri di setiap request. Frontend tidak perlu menyimpan token, memasang header `Authorization`, atau memanggil `/refresh`.

## Cookie yang dipakai

| Cookie          | Isi                    | Umur                                |
| --------------- | ---------------------- | ----------------------------------- |
| `access_token`  | JWT Supabase           | `expires_in` (default 1 jam)        |
| `refresh_token` | refresh token Supabase | 30 hari (diperpanjang tiap refresh) |

Atribut: `HttpOnly`, `Secure` (hanya saat `NODE_ENV=production`), `SameSite=Lax`, `Path=/`, **tanpa** `Domain` (host-only).

## Cara kerja

1. `POST /api/auth/login` → backend set 2 cookie, body hanya `{ data: { user } }`.
2. Request berikutnya otomatis membawa cookie.
3. `authMiddleware` cek `access_token`. Kalau expired / sudah dihapus browser, dia refresh pakai `refresh_token`, lalu set cookie baru di response yang sama. Request tetap sukses, frontend tidak sadar.
4. Refresh gagal (refresh token mati / dicabut) → kedua cookie dihapus, `401 SESSION_EXPIRED`. Frontend redirect ke login.
5. `POST /api/auth/logout` → session dicabut di Supabase, cookie dihapus.

Request paralel yang membawa refresh token sama hanya memicu **satu** refresh (hasilnya dibagi), jadi tidak ada session mati karena rotasi token.

## Domain FE dan BE beda → pakai proxy Next.js

Cookie hanya dikirim ke host yang menerimanya. Kalau browser memanggil `api.backend.com` langsung dari `app.frontend.com`, itu cross-site: kena SameSite, CORS, dan blokir third-party cookie. Solusinya: browser **hanya bicara ke domain frontend**, Next yang meneruskan ke backend.

`next.config.js`:

```js
/** @type {import('next').NextConfig} */
module.exports = {
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${process.env.BACKEND_URL}/api/:path*`,
      },
    ];
  },
};
```

Hasilnya cookie menempel di domain frontend (first-party), tidak butuh CORS, tidak butuh `SameSite=None`.

Frontend (axios):

```js
const api = axios.create({ baseURL: "/api" }); // tanpa withCredentials, tanpa token
```

Alternatif tanpa proxy: taruh backend di subdomain domain frontend (`api.contoh.com` + `app.contoh.com`), set cookie `domain=.contoh.com`, dan aktifkan CORS `credentials: true`. Untuk setup kamu, rewrites lebih simpel.

### Catatan

- Rewrites Next dipakai untuk request dari browser. Pastikan hosting FE tidak membatasi ukuran body / timeout proxy (penting kalau nanti ada upload besar).
- **SSR / Server Component**: fetch dari server Next tidak otomatis membawa cookie browser. Kalau perlu, teruskan manual header `cookie` dari `cookies()`. Cookie hasil auto-refresh yang terjadi saat SSR tidak sampai ke browser, jadi data user sebaiknya diambil di client (React Query).
- Browser menolak cookie `Secure` di `http://` selain `localhost`. Pakai HTTPS di production.

## Setup backend

```bash
npm i cookie-parser
```

```js
import cookieParser from "cookie-parser";
import { originGuard } from "./middleware/origin-middleware.js";

app.set("trust proxy", 1); // di belakang proxy Next: req.ip / X-Forwarded-For dipercaya (Turnstile remoteip, rate limit)
app.use(express.json());
app.use(cookieParser()); // WAJIB sebelum route (kalau lupa: 500 COOKIE_PARSER_MISSING)
app.use(originGuard); // proteksi CSRF tambahan
```

`.env` backend:

```
FRONTEND_URL=https://app.contoh.com,http://localhost:3000
NODE_ENV=production
```

`.env` frontend: `BACKEND_URL=https://api.backend.com`

`FRONTEND_URL` harus origin **browser** (domain frontend), karena header `Origin` berasal dari halaman yang dibuka user. Karena request lewat proxy, header `Origin` tetap diteruskan.

Karena request lewat proxy server-ke-server, CORS di backend tidak diperlukan lagi. Boleh dihapus.

## Perubahan dibanding versi sebelumnya

| Endpoint                   | Sebelum                                       | Sekarang                                                       |
| -------------------------- | --------------------------------------------- | -------------------------------------------------------------- |
| `POST /auth/login`         | body `{ user, session }`                      | body `{ user }`, token di cookie                               |
| `POST /auth/refresh`       | body `{ refresh_token }` → `{ session }`      | tanpa body, baca cookie, balas `"OK"` (jarang perlu dipanggil) |
| `POST /auth/logout`        | header Bearer                                 | cookie, balas `"OK"`                                           |
| semua endpoint terproteksi | header `Authorization` + `X-New-Access-Token` | cookie saja                                                    |

Header `Authorization`, `X-New-Access-Token`, dan `auto-refresh.md` tidak dipakai lagi.

## Error code

| Status | Code                    | Arti                                                             | Aksi FE                 |
| ------ | ----------------------- | ---------------------------------------------------------------- | ----------------------- |
| 401    | `UNAUTHORIZED`          | tidak ada cookie sama sekali                                     | redirect login          |
| 401    | `SESSION_EXPIRED`       | refresh gagal, cookie sudah dihapus                              | redirect login          |
| 403    | `EMAIL_NOT_VERIFIED`    | email belum diverifikasi                                         | halaman verifikasi      |
| 403    | `ACCOUNT_DISABLED`      | akun dinonaktifkan                                               | pesan akun nonaktif     |
| 403    | `FORBIDDEN`             | role tidak cukup                                                 | pesan tidak punya akses |
| 403    | `ORIGIN_NOT_ALLOWED`    | request tulis dari origin yang tidak terdaftar di `FRONTEND_URL` | cek konfigurasi         |
| 500    | `COOKIE_PARSER_MISSING` | `cookieParser()` belum dipasang                                  | bug setup backend       |

## Test di Postman

Postman menyimpan cookie otomatis (cookie jar) setelah login. Origin tidak dikirim Postman, jadi `originGuard` melewatkannya. Untuk test `Secure` di localhost, jalankan dengan `NODE_ENV` selain `production`.
