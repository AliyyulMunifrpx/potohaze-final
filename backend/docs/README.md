# API Docs — Auth & Admin

Base URL (sesuaikan dengan cara mount di app): `/api`

| Method | Path                            | Auth                  | Dokumen                                            |
| ------ | ------------------------------- | --------------------- | -------------------------------------------------- |
| POST   | `/api/auth/register`            | -                     | [register](auth/register.md)                       |
| POST   | `/api/auth/resend-verification` | -                     | [resend-verification](auth/resend-verification.md) |
| POST   | `/api/auth/login`               | -                     | [login](auth/login.md)                             |
| POST   | `/api/auth/refresh`             | -                     | [refresh](auth/refresh.md)                         |
| POST   | `/api/auth/logout`              | Bearer                | [logout](auth/logout.md)                           |
| GET    | `/api/auth/me`                  | Bearer                | [me](auth/me.md)                                   |
| GET    | `/api/admin/users`              | Bearer, `SUPER_ADMIN` | [list-users](admin/list-users.md)                  |
| GET    | `/api/admin/stats`              | Bearer, `SUPER_ADMIN` | [stats](admin/stats.md)                            |
| PATCH  | `/api/admin/users/:id/status`   | Bearer, `SUPER_ADMIN` | [update-user-status](admin/update-user-status.md)  |

## Konsep singkat

- **Role**: `USER` (pemilik usaha fotografi, daftar sendiri) dan `SUPER_ADMIN` (dibuat lewat script, bukan lewat register).
- **Sumber kebenaran**: Supabase Auth (email, password, status verifikasi). Data `role`, `is_active`, `name`, `business_name` ada di Postgres.
- **Auth header**: semua endpoint bertanda Bearer butuh `Authorization: Bearer <access_token>`.

## Alur di frontend

```
Register ──► (email verifikasi terkirim) ──► user klik link ──► redirect ke EMAIL_REDIRECT_URL
                                                                  │
                                      halaman sukses → arahkan ke Login
                                                                  │
Login ──► simpan session ──► cek user.role ──► SUPER_ADMIN → /admin | USER → /dashboard
```

1. **Register** → tampilkan "cek email kamu". Belum ada session, user belum bisa login.
2. **Halaman verifikasi** (URL = `EMAIL_REDIRECT_URL`): cukup tampilkan "Email terverifikasi" lalu arahkan ke login. Token di URL hash nggak perlu dipakai.
   - Link kadaluarsa/invalid: Supabase redirect dengan hash seperti `#error=access_denied&error_code=otp_expired&...`. Tampilkan tombol "Kirim ulang" yang manggil `resend-verification`.
3. **Login** → simpan `access_token` + `refresh_token`. Kalau 403 "Email belum diverifikasi", tawarkan kirim ulang email.
4. **Request terautentikasi** → kirim Bearer token. Kalau 401, coba `refresh` sekali, ulangi request, kalau masih gagal logout paksa.

## Format respons

Sukses:

```json
{ "data": ... }
```

List (admin users) menambah `paging`:

```json
{ "data": [...], "paging": { "page": 1, "limit": 20, "total": 42, "total_pages": 3 } }
```

Error (asumsi handler error lu seperti biasa, sesuaikan kalau beda):

```json
{ "errors": "Pesan error" }
```

## Daftar error umum (semua endpoint ber-Bearer)

| Status | Pesan                      | Arti                         | Aksi frontend                      |
| ------ | -------------------------- | ---------------------------- | ---------------------------------- |
| 401    | `Unauthorized`             | Header Bearer nggak ada      | Ke halaman login                   |
| 401    | `Token tidak valid`        | Access token expired/invalid | Coba `refresh` lalu ulangi request |
| 403    | `Email belum diverifikasi` | Akun belum verifikasi        | Tampilkan info + kirim ulang       |
| 403    | `Akun dinonaktifkan`       | Di-suspend super admin       | Logout paksa + tampilkan pesan     |
| 403    | `Forbidden`                | Role nggak cukup             | Tampilkan halaman 403              |
| 400    | (pesan Joi)                | Validasi body/query gagal    | Tampilkan di form                  |

## Contoh integrasi frontend (axios, auto-refresh)

```js
import axios from "axios";

const API_URL = "http://localhost:3000/api"; // sesuaikan
export const api = axios.create({ baseURL: API_URL });

const saveSession = (s) => {
  localStorage.setItem("access_token", s.access_token);
  localStorage.setItem("refresh_token", s.refresh_token);
};
const clearSession = () => localStorage.clear();

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// refresh token Supabase sekali pakai & dirotasi → jangan refresh paralel
let refreshing = null;
function refreshSession() {
  refreshing ??= axios
    .post(`${API_URL}/auth/refresh`, {
      refresh_token: localStorage.getItem("refresh_token"),
    })
    .then((res) => saveSession(res.data.data.session))
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    const isAuthCall = /\/auth\/(login|register|refresh)/.test(original.url);
    if (err.response?.status !== 401 || original._retry || isAuthCall) {
      throw err;
    }
    original._retry = true;
    try {
      await refreshSession();
    } catch {
      clearSession();
      window.location.href = "/login";
      throw err;
    }
    return api(original);
  },
);
```

Catatan: `localStorage` paling simpel. Kalau mau lebih aman, simpan token di cookie httpOnly lewat server (BFF) — itu perubahan arsitektur, bukan bagian API ini.
