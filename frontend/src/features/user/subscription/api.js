import api from "../../../lib/api/client.js"; // sesuaikan: samakan dengan import di file api Anda yang lain

// Dokumen get-plans, checkout, list-orders, dan get-order belum saya terima, jadi
// nama field di respons-respons itu saya tebak. Semua tebakan dikumpulkan di tiga
// fungsi normalize* di bawah: kalau bentuk aslinya beda, ubah di situ saja dan
// halamannya tidak perlu disentuh.

/* ------------------------------ Status akun ------------------------------ */

// -> { plan, status, trial_ends_at, pro_ends_at, ends_at, days_left, limits }
// Server menanyakan order PENDING ke Midtrans lebih dulu, tapi tetap sukses
// (dengan data tersimpan) kalau Midtrans bermasalah.
export async function fetchSubscription() {
  const res = await api.get("/subscription");
  return res.data.data;
}

export async function startTrial() {
  const res = await api.post("/subscription/start-trial");
  return res.data.data;
}

/* --------------------------------- Paket --------------------------------- */

// -> { plans: [{ code, name, days, price }], clientKey, snapUrl }
// code = plan_code ("PRO_30" / "PRO_365"). clientKey dan snapUrl untuk memuat Snap.
export function normalizePlans(data) {
  const list = Array.isArray(data)
    ? data
    : (data?.plans ?? data?.options ?? data?.items ?? []);

  return {
    plans: list.map((plan) => ({
      code: plan.plan_code ?? plan.code ?? null,
      name: plan.name ?? plan.label ?? null,
      days: plan.days ?? plan.duration_days ?? null,
      price: plan.price ?? plan.amount ?? null,
    })),
    clientKey:
      data?.client_key ??
      data?.midtrans_client_key ??
      data?.snap_client_key ??
      null,
    snapUrl: data?.snap_js_url ?? data?.snap_url ?? null,
  };
}

export async function fetchPlans() {
  const res = await api.get("/subscription/plans");
  return normalizePlans(res.data.data);
}

/* -------------------------------- Checkout -------------------------------- */

// Respons: 201 (order baru) atau 200 (order PENDING yang sama untuk paket yang sama).
// -> { orderId, snapToken, redirectUrl }
export function normalizeCheckout(data) {
  const order = data?.order ?? data ?? {};

  return {
    orderId: order.id ?? order.order_id ?? data?.order_id ?? null,
    snapToken: data?.snap_token ?? order.snap_token ?? null,
    redirectUrl: data?.redirect_url ?? order.redirect_url ?? null,
  };
}

export async function checkout({ planCode }) {
  const res = await api.post("/subscription/checkout", { plan_code: planCode });
  return normalizeCheckout(res.data.data);
}

/* --------------------------------- Order --------------------------------- */

// -> { id, planCode, status, amount, createdAt, paidAt, snapToken, redirectUrl, subscription }
// subscription ada di respons order yang sudah PAID (status akun terbaru).
export function normalizeOrder(raw) {
  const order = raw?.order ?? raw ?? {};

  return {
    id: order.id ?? order.order_id ?? null,
    planCode: order.plan_code ?? order.plan ?? null,
    status: order.status ?? null,
    amount: order.gross_amount ?? order.amount ?? order.price ?? null,
    createdAt: order.created_at ?? null,
    paidAt: order.paid_at ?? null,
    snapToken: order.snap_token ?? null,
    redirectUrl: order.redirect_url ?? null,
    subscription: raw?.subscription ?? order.subscription ?? null,
  };
}

export async function fetchOrders() {
  const res = await api.get("/subscription/orders");
  const data = res.data.data;
  const list = Array.isArray(data) ? data : (data?.orders ?? data?.items ?? []);

  return list.map(normalizeOrder);
}

export async function fetchOrder(id) {
  const res = await api.get(`/subscription/orders/${id}`);
  return normalizeOrder(res.data.data);
}
