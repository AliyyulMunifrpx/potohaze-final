import { prisma } from "../../lib/database.js";
import { ResponseError } from "../../error/response-error.js";
import { getAccess } from "../../lib/plan-access.js";
import { publicMidtransConfig } from "../../lib/midtrans.js";
import { syncUserPendingOrders } from "../../lib/subscription-order-sync.js";
import { TRIAL_DAYS } from "../../config/plan.js";
import { SUBSCRIPTION_PLANS, SYNC_MIN_INTERVAL_MS } from "../../config/billing.js";

const DAY_MS = 24 * 60 * 60 * 1000;

const planSelect = {
  id: true,
  role: true,
  plan: true,
  trial_ends_at: true,
  pro_ends_at: true,
};

export function toSubscription(user) {
  const access = getAccess(user);
  return {
    plan: user.plan,
    status: access.status,
    trial_ends_at: user.trial_ends_at,
    pro_ends_at: user.pro_ends_at,
    ends_at: access.ends_at,
    days_left: access.days_left,
    limits: access.limits,
  };
}

export async function getFresh(id) {
  const user = await prisma.user.findUnique({ where: { id }, select: planSelect });
  return toSubscription(user);
}

// Status langganan. Kalau user punya order yang masih menunggu bayar, ditanyakan ke Midtrans (paling sering
// sekali per 30 detik per order, kegagalan Midtrans nggak pernah membuat endpoint ini error). Ini jaring
// pengaman kalau webhook terlewat: user yang sudah bayar tetap jadi PRO begitu dia membuka aplikasi.
async function getSubscription(user) {
  const changed = await syncUserPendingOrders(user.id, { minIntervalMs: SYNC_MIN_INTERVAL_MS });
  if (changed) return getFresh(user.id);
  return toSubscription(user);
}

// Daftar paket + data yang dibutuhkan frontend buat membuka Snap (client key memang publik).
async function getPlans() {
  return {
    plans: Object.values(SUBSCRIPTION_PLANS).map(({ code, name, days, price }) => ({ code, name, days, price })),
    midtrans: publicMidtransConfig(),
  };
}

// Trial cuma bisa dimulai sekali, dari plan NONE.
async function startTrial(user) {
  const result = await prisma.user.updateMany({
    where: { id: user.id, plan: "NONE" }, // atomik: klik ganda nggak bikin 2x
    data: {
      plan: "TRIAL",
      trial_ends_at: new Date(Date.now() + TRIAL_DAYS * DAY_MS),
    },
  });
  if (result.count !== 1) throw new ResponseError(409, "TRIAL_NOT_AVAILABLE");

  return getFresh(user.id);
}

export default {
  getSubscription,
  getPlans,
  startTrial,
};
