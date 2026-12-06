# Auto Refresh di Auth Middleware

Frontend **nggak perlu** manggil `/auth/refresh` sendiri. Kalau access token expired, `authMiddleware` me-refresh session saat itu juga, request tetap diproses, dan token baru dikirim balik lewat header respons.

## Header

Request (kirim di **setiap** request ber-Bearer):

```
Authorization: Bearer <access_token>
X-Refresh-Token: <refresh_token>
```

Respons (hanya muncul kalau session barusan di-refresh):

```
X-New-Access-Token: <access_token baru>
X-New-Refresh-Token: <refresh_token baru>
```

Kalau header `X-New-*` ada di respons, **wajib** simpan keduanya dan pakai di request berikutnya. Refresh token lama jangan dipakai lagi.

## Syarat di server (CORS)

```js
app.use(
  cors({
    origin: process.env.FRONTEND_URL,
    allowedHeaders: ["Content-Type", "Authorization", "X-Refresh-Token"],
    exposedHeaders: ["X-New-Access-Token", "X-New-Refresh-Token"],
  }),
);
```

Tanpa `exposedHeaders`, browser menyembunyikan header `X-New-*` dari JavaScript.

## Contoh axios interceptor

```js
function saveNewTokens(headers) {
  const access = headers?.["x-new-access-token"];
  const refresh = headers?.["x-new-refresh-token"];
  if (access && refresh) {
    localStorage.setItem("access_token", access);
    localStorage.setItem("refresh_token", refresh);
  }
}

api.interceptors.request.use((config) => {
  const access = localStorage.getItem("access_token");
  const refresh = localStorage.getItem("refresh_token");
  if (access) config.headers.Authorization = `Bearer ${access}`;
  if (refresh) config.headers["X-Refresh-Token"] = refresh;
  return config;
});

api.interceptors.response.use(
  (res) => {
    saveNewTokens(res.headers);
    return res;
  },
  (err) => {
    // respons error (mis. 403 PLAN_EXPIRED) juga bisa bawa token baru
    saveNewTokens(err.response?.headers);

    // sesuaikan field error dengan handler error lu
    const code = err.response?.data?.errors;
    if (["SESSION_EXPIRED", "UNAUTHORIZED", "TOKEN_INVALID"].includes(code)) {
      localStorage.clear();
      window.location.href = "/login";
    }
    throw err;
  },
);
```

## Kode error middleware

| Status | Code | Arti | Aksi frontend |
| --- | --- | --- | --- |
| 401 | `UNAUTHORIZED` | Header Bearer nggak ada | Ke halaman login |
| 401 | `TOKEN_INVALID` | Access token invalid/expired dan `X-Refresh-Token` nggak dikirim | Ke login (atau pastikan header refresh selalu dikirim) |
| 401 | `SESSION_EXPIRED` | Refresh token juga nggak valid / kadaluarsa | Hapus session, ke login |
| 403 | `EMAIL_NOT_VERIFIED` | Akun belum verifikasi email | Info + kirim ulang email |
| 403 | `ACCOUNT_DISABLED` | Di-suspend super admin | Logout paksa + pesan |
| 403 | `FORBIDDEN` | Role nggak cukup | Halaman 403 |

## Catatan

- Request paralel yang sama-sama membawa token expired dipakai bersama satu proses refresh di server, jadi nggak saling merusak rotasi token.
- Refresh token sekarang ikut terkirim di tiap request. **Jangan log header `x-refresh-token`** di logger / proxy.
- Setelah memanggil logout, hapus token lokal *setelah* respons logout selesai diproses (interceptor di atas bisa saja menyimpan token baru dari respons itu).
- Endpoint `POST /auth/refresh` tetap ada sebagai cadangan.
