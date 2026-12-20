import authService from "../../service/auth/auth-service.js"; // sesuaikan path dengan struktur lu
import { ResponseError } from "../../error/response-error.js";
import {
  REFRESH_COOKIE,
  setAuthCookies,
  clearAuthCookies,
} from "../../lib/auth-cookies.js";

async function register(req, res, next) {
  try {
    const result = await authService.register(req.body);
    res.status(201).json({ data: result });
  } catch (e) {
    next(e);
  }
}

async function resendVerification(req, res, next) {
  try {
    const result = await authService.resendVerification(req.body);
    res.json({ data: result });
  } catch (e) {
    next(e);
  }
}

// Token masuk ke cookie httpOnly, body cuma berisi data user (token nggak pernah sampai ke JS).
async function login(req, res, next) {
  try {
    const { user, session } = await authService.login(req.body);
    setAuthCookies(res, session);
    res.json({ data: { user } });
  } catch (e) {
    next(e);
  }
}

// Biasanya nggak perlu dipanggil frontend: authMiddleware sudah refresh otomatis.
async function refresh(req, res, next) {
  try {
    const refreshToken = req.cookies?.[REFRESH_COOKIE];
    if (!refreshToken) throw new ResponseError(401, "UNAUTHORIZED");

    const { session } = await authService.refresh({
      refresh_token: refreshToken,
    });
    setAuthCookies(res, session);
    res.json({ data: "OK" });
  } catch (e) {
    if (e?.status === 401) clearAuthCookies(res);
    next(e);
  }
}

async function logout(req, res, next) {
  try {
    await authService.logout(req.token);
    res.json({ data: "OK" });
  } catch (e) {
    next(e);
  } finally {
    clearAuthCookies(res); // cookie dihapus apa pun hasilnya
  }
}

async function forgot(req, res, next) {
  try {
    res.json({ data: await authService.forgot(req.body) });
  } catch (e) {
    next(e);
  }
}

async function reset(req, res, next) {
  try {
    const result = await authService.reset({
      token_hash: req.body?.token_hash,
      password: req.body?.password,
    });
    clearAuthCookies(res); // semua session lama dicabut, cookie di browser ini ikut dibersihkan
    res.set("Cache-Control", "no-store");
    res.json({ data: result });
  } catch (e) {
    next(e);
  }
}
async function me(req, res, next) {
  try {
    res.json({ data: { ...req.user, auth: req.auth } });
  } catch (e) {
    next(e);
  }
}
export default {
  forgot,
  reset,
  register,
  resendVerification,
  login,
  refresh,
  me,
  logout,
};
