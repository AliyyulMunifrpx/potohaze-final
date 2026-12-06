import { getAccess } from "../lib/plan-access.js";
import { ResponseError } from "../error/response-error.js";

// Pasang SETELAH authMiddleware. Endpoint yang nulis data butuh trial / PRO aktif.
export function requireActivePlan(req, res, next) {
  const access = getAccess(req.user);

  if (access.status === "TRIAL" || access.status === "ACTIVE") return next();
  if (access.status === "NONE") {
    return next(new ResponseError(403, "PLAN_NOT_SELECTED"));
  }
  return next(
    new ResponseError(403, access.plan === "TRIAL" ? "TRIAL_EXPIRED" : "PLAN_EXPIRED"),
  );
}

// Versi per-router: GET lolos (akun expired masih bisa lihat data, read-only),
// POST / PATCH / DELETE kena requireActivePlan.
export function requireActivePlanForWrites(req, res, next) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  return requireActivePlan(req, res, next);
}
