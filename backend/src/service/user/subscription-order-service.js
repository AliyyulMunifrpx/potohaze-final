import { randomUUID } from "node:crypto";
import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { createPayment } from "../../lib/fintar.js";
import { syncOrder, syncUserPendingOrders } from "../../lib/subscription-order-sync.js";
import { getFresh } from "./subscription-service.js";
import { checkoutValidation, orderIdValidation } from "../../validation/user/subscription-validation.js";
import {
  SUBSCRIPTION_PLANS,
  ORDER_ID_PREFIX,
  PAYMENT_EXPIRY_MINUTES,
  REUSE_MIN_REMAINING_MS,
  MAX_PENDING_ORDERS,
  SYNC_MIN_INTERVAL_MS,
  SYNC_POLL_MIN_INTERVAL_MS,
  ORDER_LIST_LIMIT,
} from "../../config/billing.js";

const HOUR_MS = 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;
const OPEN = ["PENDING", "FAILED"];

function toOrder(o) {
  const pending = o.status === "PENDING";
  return {
    id: o.id,
    plan_code: o.plan_code,
    plan_name: SUBSCRIPTION_PLANS[o.plan_code]?.name ?? o.plan_code,
    days: o.days,
    amount: o.amount,
    status: o.status,
    payment_type: o.payment_type,
    // link bayar cuma berguna selama masih menunggu bayar
    checkout_url: pending ? o.checkout_url : null,
    expires_at: o.expires_at,
    paid_at: o.paid_at,
    applied_ends_at: o.applied_ends_at,
    created_at: o.created_at,
  };
}

// Mulai pembelian. Harga dan durasi SELALU dari config server, client cuma memilih plan_code.
// Menekan "beli" berkali-kali (klik ganda, refresh) nggak menambah transaksi: order PENDING yang sama untuk paket
// yang sama dipakai ulang. Kalau dua permintaan benar-benar bersamaan lolos dan jadi dua order, paling jelek ada
// dua halaman bayar; uang user baru terpotong kalau dia membayar, dan tiap pembayaran menambah masanya sendiri.
async function checkout(user, params) {
  const req = validate(checkoutValidation, params);
  const plan = SUBSCRIPTION_PLANS[req.plan_code];

  // PRO permanen (dari token lama): nggak ada yang bisa ditambah, jangan sampai user bayar percuma.
  if (user.plan === "PRO" && user.pro_ends_at === null) throw new ResponseError(409, "PLAN_ALREADY_PERMANENT");

  const now = new Date();

  const reusable = await prisma.subscription_order.findFirst({
    where: {
      user_id: user.id,
      plan_code: plan.code,
      status: "PENDING",
      amount: plan.price,
      days: plan.days,
      checkout_url: { not: null },
      expires_at: { gt: new Date(now.getTime() + REUSE_MIN_REMAINING_MS) },
    },
    orderBy: { created_at: "desc" },
  });
  if (reusable) return { reused: true, order: toOrder(reusable) };

  const recentPending = await prisma.subscription_order.count({
    where: { user_id: user.id, status: "PENDING", created_at: { gt: new Date(now.getTime() - 24 * HOUR_MS) } },
  });
  if (recentPending >= MAX_PENDING_ORDERS) throw new ResponseError(429, "TOO_MANY_PENDING_ORDERS");

  // Order dicatat DULU, baru ke Fintar: webhook nggak pernah datang untuk order yang belum ada di database.
  const id = `${ORDER_ID_PREFIX}${randomUUID()}`;
  await prisma.subscription_order.create({
    data: {
      id,
      user_id: user.id,
      plan_code: plan.code,
      days: plan.days,
      amount: plan.price,
      status: "PENDING",
      expires_at: new Date(now.getTime() + PAYMENT_EXPIRY_MINUTES * MINUTE_MS),
    },
  });

  let payment;
  try {
    payment = await createPayment({
      orderId: id,
      amount: plan.price,
      itemName: plan.name,
      description: `Langganan ${plan.name}`,
      customer: { name: user.name, email: user.email },
      expiresInMinutes: PAYMENT_EXPIRY_MINUTES,
      methods: plan.payment_methods,
    });
  } catch (e) {
    await prisma.subscription_order.updateMany({ where: { id, status: "PENDING" }, data: { status: "FAILED" } });
    throw e;
  }

  const order = await prisma.subscription_order.update({
    where: { id },
    data: { checkout_url: payment.checkout_url, gateway_transaction_id: payment.id },
  });
  return { reused: false, order: toOrder(order) };
}

async function listOrders(user) {
  await syncUserPendingOrders(user.id, { minIntervalMs: SYNC_MIN_INTERVAL_MS });
  const orders = await prisma.subscription_order.findMany({
    where: { user_id: user.id },
    orderBy: { created_at: "desc" },
    take: ORDER_LIST_LIMIT,
  });
  return orders.map(toOrder);
}

// Dipanggil frontend (polling) setelah pembeli kembali dari halaman bayar: webhook bisa telat beberapa detik, jadi
// kalau order masih menunggu, status ditanyakan langsung ke Fintar. Respons membawa status langganan terbaru.
async function getOrder(user, params) {
  const req = validate(orderIdValidation, params);

  let order = await prisma.subscription_order.findFirst({ where: { id: req.id, user_id: user.id } });
  if (!order) throw new ResponseError(404, "ORDER_NOT_FOUND");

  const stale =
    !order.last_synced_at || Date.now() - order.last_synced_at.getTime() >= SYNC_POLL_MIN_INTERVAL_MS;
  if (OPEN.includes(order.status) && stale) {
    try {
      order = (await syncOrder(order.id, { timeoutMs: 8000 })) ?? order;
    } catch (e) {
      // Fintar sedang bermasalah: kembalikan data yang ada, frontend tinggal polling lagi
      console.error(`[billing] sync order ${order.id} gagal:`, e?.message);
    }
  }

  return { order: toOrder(order), subscription: await getFresh(user.id) };
}

export default { checkout, listOrders, getOrder };
