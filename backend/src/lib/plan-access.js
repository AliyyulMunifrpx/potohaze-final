import { PLAN_QUOTA, QUOTA_ERROR_CODES } from "../config/plan-quota.js";
import { ResponseError } from "../error/response-error.js";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Hitung status akses dari kolom plan di DB (tanpa cron, dihitung tiap dibaca).
 * status:
 *   NONE    -> belum pilih trial / token
 *   TRIAL   -> trial berjalan (kuota sama dengan PRO)
 *   ACTIVE  -> PRO aktif
 *   EXPIRED -> trial / PRO sudah habis (cek `plan` buat tau yang mana)
 * SUPER_ADMIN selalu ACTIVE.
 *
 * limits = kuota yang berlaku untuk akun ini (lihat config/plan-quota.js), null per key = tanpa batas.
 */
export function getAccess(user, now = new Date()) {
  if (user.role === "SUPER_ADMIN") {
    return { plan: "PRO", status: "ACTIVE", ends_at: null, days_left: null, limits: PLAN_QUOTA.PRO };
  }

  let status = "NONE";
  let endsAt = null;

  if (user.plan === "TRIAL") {
    endsAt = user.trial_ends_at;
    status = endsAt && endsAt > now ? "TRIAL" : "EXPIRED";
  } else if (user.plan === "PRO") {
    endsAt = user.pro_ends_at;
    status = !endsAt || endsAt > now ? "ACTIVE" : "EXPIRED";
  }

  const daysLeft =
    endsAt && status !== "EXPIRED" ? Math.ceil((endsAt - now) / DAY_MS) : null;

  return {
    plan: user.plan,
    status,
    ends_at: endsAt,
    days_left: daysLeft,
    limits: PLAN_QUOTA[quotaPlan(status)],
  };
}

// Trial dan PRO aktif = "PRO"; selain itu (NONE, EXPIRED) = "FREE".
export const quotaPlan = (status) => (status === "TRIAL" || status === "ACTIVE" ? "PRO" : "FREE");

/**
 * Panggil di service sebelum bikin data baru.
 * currentCount = jumlah data yang sudah dimiliki user (hitung sendiri dari tabelnya).
 * Lolos kalau batasnya null (tanpa batas) atau currentCount masih di bawah batas.
 * Data yang SUDAH ada nggak pernah disentuh: ini cuma menolak pembuatan baru.
 */
export function assertQuota(user, resource, currentCount, now = new Date()) {
  const { status, limits } = getAccess(user, now);
  const limit = limits[resource];
  if (limit === null || limit === undefined) return;

  if (currentCount >= limit) {
    throw new ResponseError(403, QUOTA_ERROR_CODES[resource], {
      resource,
      limit,
      plan: quotaPlan(status),
    });
  }
}
