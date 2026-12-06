import { ResponseError } from "../error/response-error.js";

// Lapisan CSRF tambahan di atas SameSite=Lax. Pasang global setelah cookieParser:
//   app.use(cookieParser());
//   app.use(originGuard);
//
// FRONTEND_URL = origin frontend, boleh lebih dari satu dipisah koma:
//   FRONTEND_URL=https://app.contoh.com,http://localhost:3000
//
// Request tulis dari browser selalu membawa header Origin. Kalau Origin ada tapi
// bukan milik frontend kita -> ditolak. Request tanpa Origin (Postman, curl,
// server-ke-server) dibiarkan lewat: mereka nggak membawa cookie browser orang lain.
export function originGuard(req, res, next) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();

  const origin = req.headers.origin;
  if (!origin) return next();

  const allowed = (process.env.FRONTEND_URL || "")
    .split(",")
    .map((s) => s.trim().replace(/\/$/, ""))
    .filter(Boolean);

  if (!allowed.includes(origin)) {
    return next(new ResponseError(403, "ORIGIN_NOT_ALLOWED"));
  }
  next();
}
