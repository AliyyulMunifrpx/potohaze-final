import googleService from "../../service/auth/google-service.js";
import { ResponseError } from "../../error/response-error.js";
import { setAuthCookies } from "../../lib/auth-cookies.js";
import {
  NONCE_COOKIE,
  createNonce,
  setNonceCookie,
  clearNonceCookie,
} from "../../lib/google-nonce.js";

// Frontend memanggil ini SEBELUM menampilkan tombol Google; hasilnya (hash) diberikan ke Google.
async function nonce(req, res, next) {
  try {
    const { raw, hashed } = createNonce();
    setNonceCookie(res, raw);
    res.set("Cache-Control", "no-store");
    res.json({ data: { nonce: hashed } });
  } catch (e) {
    next(e);
  }
}

async function login(req, res, next) {
  try {
    if (!req.cookies) throw new ResponseError(500, "COOKIE_PARSER_MISSING");

    const rawNonce = req.cookies[NONCE_COOKIE];
    clearNonceCookie(res); // sekali pakai, apa pun hasilnya

    const { user, session } = await googleService.login({
      credential: req.body?.credential,
      nonce: rawNonce,
    });

    setAuthCookies(res, session); // token masuk cookie httpOnly, body hanya data user
    res.json({ data: { user } });
  } catch (e) {
    next(e);
  }
}

export default { nonce, login };
