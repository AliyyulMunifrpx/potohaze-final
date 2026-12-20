# Login / daftar dengan Google

Untuk **user** saja (super admin tidak bisa login lewat Google). Satu tombol untuk login sekaligus daftar: akun baru otomatis dibuat.

## Cara kerja

```
FE: tombol "Lanjutkan dengan Google" (Google Identity Services)
 1. POST /api/auth/google/nonce   -> backend set cookie nonce (httpOnly), balikin hash-nya
 2. hash dikasih ke Google saat initialize; user pilih akun Google -> FE dapat `credential` (ID token)
 3. POST /api/auth/google { credential }  -> backend kirim ke Supabase (signInWithIdToken)
 4. backend set cookie access_token / refresh_token (httpOnly), balikin { user }
```

Sama seperti login email: **frontend tidak pernah memegang token maupun key Supabase**; sesudah login semuanya lewat cookie ([cookie-session.md](cookie-session.md)). Yang ada di frontend hanya Google Client ID, dan itu memang publik.

Kenapa pakai ID token (bukan redirect OAuth): tanpa pindah halaman, cocok dengan cookie + proxy Next, dan nggak butuh anon key Supabase di browser.

Nonce melindungi dari token curian: ID token Google hanya bisa ditukar kalau browser yang sama juga membawa cookie nonce-nya (httpOnly, 5 menit, sekali pakai).

## Perilaku

- **Akun baru**: dibuat di Supabase lalu di database kita (role `USER`, plan `NONE`). Alurnya sama seperti daftar email: arahkan ke pilih trial / masukkan token. Nama diambil dari Google, `business_name` kosong (`null`).
- **Email sudah terdaftar** dengan email/password: Supabase menggabungkannya jadi satu akun (email dari Google selalu terverifikasi). Data, plan, dan booking tetap sama; user bisa login dengan dua cara.
- User yang daftar lewat Google tidak punya password. Daftar email dengan email itu ditolak 409 EMAIL_USES_GOOGLE; kalau akunnya gabungan (Google + password) tetap 409 Email sudah terdaftar ".
- **Super admin**: `403 GOOGLE_LOGIN_NOT_ALLOWED`, session yang sempat dibuat langsung dicabut, tidak ada cookie yang dikirim.
- Akun nonaktif: `403 ACCOUNT_DISABLED` (session dicabut). Turnstile tidak dipakai di jalur ini.
- Refresh, logout, dan `/me` sama seperti login email (cookie).

## Setup

**1. Google Cloud Console** → APIs & Services → Credentials → Create credentials → **OAuth client ID** → type **Web application**:

- _Authorized JavaScript origins_: domain **frontend** (`https://app.contoh.com`, dan `http://localhost:3000` untuk dev). Tombol dirender di halaman frontend, jadi yang didaftarkan domain frontend, bukan backend.
- Redirect URI tidak dipakai di alur ini.
- OAuth consent screen: isi nama aplikasi dan email; scope default (`email`, `profile`, `openid`) cukup.

**2. Supabase Dashboard** → Authentication → Providers → **Google**: Enable, isi **Client ID** (dan Client Secret dari Google kalau diminta). Biarkan **Skip nonce check = OFF**.

**3. Env frontend**: `NEXT_PUBLIC_GOOGLE_CLIENT_ID=<Client ID yang sama>`.

**4. Backend**:

- Mount: `authRouter.use("/google", googleRouter)` (jadi `/api/auth/google/nonce` dan `/api/auth/google`).
- Patch kecil `lib/sync-user.js` supaya nama Google terbaca juga dari `full_name`:

```js
// sebelum
name: String(meta.name || email.split("@")[0]).slice(0, 100),
// sesudah
name: String(meta.name || meta.full_name || email.split("@")[0]).slice(0, 100),
```

- Pastikan `cookieParser()` dan `originGuard` sudah terpasang (lihat [cookie-session.md](cookie-session.md)). `originGuard` juga melindungi endpoint ini dari login CSRF.
- Disarankan rate limit di `/api/auth/google/*`.

## Frontend (React / Next.js)

```tsx
"use client";
import { useEffect, useRef } from "react";
import Script from "next/script";
import { api } from "@/lib/api"; // axios baseURL "/api"

declare const google: any;

export function GoogleButton({
  onSuccess,
}: {
  onSuccess: (user: any) => void;
}) {
  const box = useRef<HTMLDivElement>(null);

  async function setup() {
    // nonce baru tiap kali tombol disiapkan (sekali pakai)
    const { data } = await api.post("/auth/google/nonce");

    google.accounts.id.initialize({
      client_id: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID,
      nonce: data.data.nonce, // hash, bukan nonce mentah
      callback: async ({ credential }: { credential: string }) => {
        try {
          const res = await api.post("/auth/google", { credential });
          onSuccess(res.data.data.user);
        } catch (e) {
          await setup(); // gagal: nonce sudah hangus, siapkan yang baru
          // tampilkan pesan dari error.response.data.errors (kode)
        }
      },
    });
    google.accounts.id.renderButton(box.current, {
      theme: "outline",
      size: "large",
      text: "continue_with",
      width: 320,
    });
  }

  return (
    <>
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onReady={setup}
      />
      <div ref={box} />
    </>
  );
}
```

Catatan:

- Nonce hanya berlaku 5 menit. Kalau halaman login dibiarkan lama, siapkan ulang (panggil `setup()` lagi) sebelum user menekan tombol, atau saat dapat `GOOGLE_NONCE_MISSING`.
- Pakai `google.accounts.id.initialize` sekali per nonce. Di React Strict Mode (dev) efek jalan dua kali; tombol terakhir yang dipakai tetap cocok karena cookie nonce selalu yang terbaru.
- Kalau memakai CSP, izinkan `https://accounts.google.com/gsi/` (script, frame, style, connect).
- Setelah sukses: kalau `user.plan === "NONE"` arahkan ke pilih trial / token; kalau `business_name` kosong, minta isi di dashboard.

## Error code

| Status | Code                       | Arti                                                                                           | Aksi FE                  |
| ------ | -------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------ |
| 400    | `GOOGLE_NONCE_MISSING`     | cookie nonce nggak ada / kedaluwarsa                                                           | siapkan ulang tombol     |
| 400    | pesan validasi             | `credential` kosong / bukan JWT                                                                | –                        |
| 401    | `GOOGLE_LOGIN_FAILED`      | token ditolak (salah, kedaluwarsa, nonce nggak cocok, Client ID belum didaftarkan di Supabase) | siapkan ulang, coba lagi |
| 403    | `EMAIL_NOT_VERIFIED`       | email Google belum terverifikasi                                                               | –                        |
| 403    | `GOOGLE_LOGIN_NOT_ALLOWED` | akun super admin                                                                               | pakai login email        |
| 403    | `ACCOUNT_DISABLED`         | akun dinonaktifkan                                                                             | –                        |
| 403    | `ORIGIN_NOT_ALLOWED`       | origin bukan milik frontend (`FRONTEND_URL`)                                                   | cek konfigurasi          |
| 502    | `AUTH_PROVIDER_ERROR`      | Supabase bermasalah                                                                            | coba lagi nanti          |
| 500    | `COOKIE_PARSER_MISSING`    | `cookieParser()` belum dipasang                                                                | bug setup backend        |
