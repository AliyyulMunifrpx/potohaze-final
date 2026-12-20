import { supabase, createAuthClient } from "../application/supabase.js";
import { syncUser } from "../lib/sync-user.js";
import { ResponseError } from "../error/response-error.js";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  setAuthCookies,
  clearAuthCookies,
} from "../lib/auth-cookies.js";
import { authFlags, providersOf } from "../lib/auth-providers.js";

// Request paralel yang bawa refresh token sama nggak boleh refresh berkali-kali
// (refresh token Supabase dirotasi, refresh kedua bisa bikin session mati).
// Hasilnya dibagi lewat satu promise, disimpan 10 detik buat request yang telat.
const inflight = new Map();

function refreshOnce(refreshToken) {
  if (!inflight.has(refreshToken)) {
    const promise = createAuthClient()
      .auth.refreshSession({ refresh_token: refreshToken })
      .finally(() => {
        const timer = setTimeout(() => inflight.delete(refreshToken), 10_000);
        timer.unref?.();
      });
    inflight.set(refreshToken, promise);
  }
  return inflight.get(refreshToken);
}

// Token dibaca dari cookie. Access token expired / sudah dihapus browser
// -> otomatis refresh pakai refresh token di cookie, lalu cookie baru dikirim balik.
async function resolveAuthUser(req, res) {
  if (!req.cookies) throw new ResponseError(500, "COOKIE_PARSER_MISSING"); // lupa app.use(cookieParser())

  const accessToken = req.cookies[ACCESS_COOKIE];
  const refreshToken = req.cookies[REFRESH_COOKIE];

  if (accessToken) {
    const { data, error } = await supabase.auth.getUser(accessToken);
    if (!error && data.user) return { authUser: data.user, accessToken };
  }

  if (!refreshToken) throw new ResponseError(401, "UNAUTHORIZED");

  const { data, error } = await refreshOnce(refreshToken);
  if (error || !data?.session) {
    clearAuthCookies(res);
    throw new ResponseError(401, "SESSION_EXPIRED");
  }

  setAuthCookies(res, data.session);
  return { authUser: data.user, accessToken: data.session.access_token };
}

export async function authMiddleware(req, res, next) {
  try {
    const { authUser, accessToken } = await resolveAuthUser(req, res);

    if (!authUser.email_confirmed_at) {
      throw new ResponseError(403, "EMAIL_NOT_VERIFIED");
    }

    // role, is_active, plan dari DB kita (bukan dari token / user_metadata);
    // email di DB otomatis disamakan dengan Supabase
    const user = await syncUser(authUser);
    if (!user.is_active) throw new ResponseError(403, "ACCOUNT_DISABLED");

    req.user = user;
    req.token = accessToken; // dipakai logout
    req.auth = await authFlags(authUser).catch((e) => {
      console.error("auth: gagal cek password akun", e?.message);
      const has_google = providersOf(authUser).includes("google");
      const has_password = providersOf(authUser).includes("email");
      return {
        has_password,
        has_google,
        can_change_password: has_password,
        can_change_email: !has_google,
      };
    });
    next();
  } catch (e) {
    next(e);
  }
}

export const requireRole =
  (...roles) =>
  (req, res, next) => {
    if (!roles.includes(req.user?.role)) {
      return next(new ResponseError(403, "FORBIDDEN"));
    }
    next();
  };
