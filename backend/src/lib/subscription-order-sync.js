import { prisma } from "./database.js";
import { getTransactionStatus, mapTransactionStatus } from "./midtrans.js";
import { computeNextEnd } from "./subscription-period.js";
import { notify, safely } from "./notify.js";
import { NOTIFICATION_TYPES } from "../config/notification.js";
import { fmtDateTime } from "./notification-text.js";
import { canonicalTimeZone } from "./zoned-time.js";
import {
  EXPIRE_GRACE_MS,
  SYNC_LOOKBACK_MS,
  SYNC_MAX_ORDERS,
} from "../config/billing.js";

// Satu-satunya tempat status order berubah dan masa PRO ditambah. Dipakai oleh webhook, polling order,
// getSubscription (jaring pengaman kalau webhook terlewat), dan skrip rekonsiliasi, jadi semuanya
// lewat aturan yang sama.
//
// Prinsip:
//  - Sumber kebenaran = Status API Midtrans, bukan isi notifikasi.
//  - Idempoten: boleh dipanggil berapa kali pun, masa PRO ditambah paling banyak SEKALI per order
//    (klaim atomik `status IN (...) -> PAID`).
//  - Tambah masa + tandai order PAID dalam SATU transaksi database dengan row-lock user, jadi dua pembayaran
//    yang lunas bersamaan nggak saling menimpa (tiap pembayaran menambah masanya).

const OPEN = ["PENDING", "FAILED"]; // boleh berubah ke status lain
const CLAIMABLE = ["PENDING", "FAILED", "EXPIRED", "CANCELLED"]; // uang sudah masuk = PAID menang atas semuanya ini

const userPlanSelect = { id: true, plan: true, trial_ends_at: true, pro_ends_at: true };

const definedOnly = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && v !== undefined));

async function flagForReview(order, fromStatuses, reason) {
  const res = await prisma.subscription_order.updateMany({
    where: { id: order.id, status: { in: fromStatuses } },
    data: { status: "NEEDS_REVIEW" },
  });
  if (res.count) console.error(`[billing] order ${order.id} -> NEEDS_REVIEW: ${reason}`);
}

// ---- notifikasi (dipanggil SETELAH transaksi / update selesai, tidak pernah menggagalkan pembayaran) ----
// Idempoten lewat dedupe_key, jadi webhook / sinkron yang diulang tidak menggandakan notifikasi.
async function notifyPaid(order, endsAt, now) {
  return safely(async () => {
    const user = await prisma.user.findUnique({ where: { id: order.user_id }, select: { timezone: true } });
    const tz = canonicalTimeZone(user?.timezone) ?? "Asia/Jakarta";
    await notify(
      {
        user_id: order.user_id,
        type: NOTIFICATION_TYPES.SUBSCRIPTION_PAID,
        dedupe_key: `sub_order:${order.id}:paid`,
        title: "Pembayaran berhasil",
        body: endsAt ? `Akun PRO aktif sampai ${fmtDateTime(endsAt, tz)}.` : "Akun PRO aktif.",
        data: { order_id: order.id, plan_code: order.plan_code, days: order.days, ends_at: endsAt ? endsAt.toISOString() : null },
      },
      { now },
    );
    // pengingat "hampir habis / sudah habis" yang lama sudah tidak berlaku setelah perpanjangan
    await prisma.notification.updateMany({
      where: { user_id: order.user_id, type: { in: [NOTIFICATION_TYPES.PLAN_ENDING, NOTIFICATION_TYPES.PLAN_EXPIRED] }, read_at: null },
      data: { read_at: now },
    });
  });
}

async function notifyOrderFailed(order, status, now) {
  return safely(() =>
    notify(
      {
        user_id: order.user_id,
        type: NOTIFICATION_TYPES.SUBSCRIPTION_PAYMENT_FAILED,
        dedupe_key: `sub_order:${order.id}:${status}`,
        title: status === "EXPIRED" ? "Pembayaran kedaluwarsa" : "Pembayaran gagal",
        body:
          status === "EXPIRED"
            ? "Batas waktu pembayaran langganan sudah habis. Silakan buat pesanan baru."
            : "Pembayaran langganan tidak berhasil. Silakan coba lagi.",
        data: { order_id: order.id, plan_code: order.plan_code, reason: status },
      },
      { now },
    ),
  );
}

async function grant(order, meta, now) {
  return prisma.$transaction(
    async (tx) => {
      // Kunci baris user: pembayaran lain milik user yang sama menunggu sampai transaksi ini selesai, lalu
      // membaca masa PRO yang sudah diperbarui (nggak ada lost update).
      await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${order.user_id} FOR UPDATE`;

      const claimed = await tx.subscription_order.updateMany({
        where: { id: order.id, status: { in: CLAIMABLE } },
        data: { status: "PAID", paid_at: now, ...definedOnly(meta) },
      });
      if (claimed.count !== 1) return { granted: false };

      const user = await tx.user.findUnique({ where: { id: order.user_id }, select: userPlanSelect });
      if (!user) throw new Error(`user ${order.user_id} untuk order ${order.id} nggak ada`);

      const next = computeNextEnd(user, order.days, now);
      if (next) await tx.user.update({ where: { id: user.id }, data: { plan: "PRO", pro_ends_at: next } });
      await tx.subscription_order.update({ where: { id: order.id }, data: { applied_ends_at: next } });

      return { granted: true, ends_at: next };
    },
    { timeout: 15000 },
  );
}

/**
 * Terapkan status dari Midtrans (`gw` = respons Status API) ke order.
 * Return { granted: boolean }.
 */
export async function applyGatewayStatus(order, gw, now = new Date()) {
  if (gw.order_id !== order.id) {
    console.error(`[billing] order_id nggak cocok: order ${order.id}, gateway ${gw.order_id}`);
    return { granted: false };
  }

  const target = mapTransactionStatus(gw);
  if (target === null) return { granted: false };

  const meta = { payment_type: gw.payment_type ?? null, midtrans_transaction_id: gw.transaction_id ?? null };

  if (target === "PAID") {
    if (order.status === "PAID" || order.status === "NEEDS_REVIEW") return { granted: false };

    // Nominal di Midtrans harus sama persis dengan order kita; kalau beda jangan beri akses.
    if (Number(gw.gross_amount) !== order.amount) {
      await flagForReview(order, CLAIMABLE, `nominal gateway ${gw.gross_amount} != order ${order.amount}`);
      return { granted: false };
    }
    const result = await grant(order, meta, now);
    if (result.granted) await notifyPaid(order, result.ends_at, now);
    return result;
  }

  if (order.status === "PAID") {
    // Sudah lunas lalu statusnya berubah (refund, chargeback, dibatalkan): akses TIDAK dicabut otomatis, tandai
    // buat dicek manual. Status "pending" yang telat datang setelah lunas = basi, abaikan.
    if (target !== "PENDING") await flagForReview(order, ["PAID"], `status gateway ${gw.transaction_status} setelah PAID`);
    return { granted: false };
  }

  if (!OPEN.includes(order.status)) return { granted: false }; // EXPIRED / CANCELLED / NEEDS_REVIEW: final

  if (target === "REVERSED") {
    await flagForReview(order, OPEN, `status gateway ${gw.transaction_status} pada order yang belum PAID`);
    return { granted: false };
  }

  const updated = await prisma.subscription_order.updateMany({
    where: { id: order.id, status: { in: OPEN } },
    data: { status: target, ...definedOnly(meta) },
  });
  // hanya saat status benar-benar berubah menjadi gagal / kedaluwarsa (FAILED -> FAILED berulang tidak dihitung)
  if (updated.count && order.status !== target && (target === "FAILED" || target === "EXPIRED")) {
    await notifyOrderFailed(order, target, now);
  }
  return { granted: false };
}

/**
 * Tanya Midtrans status order ini lalu terapkan. Melempar 502 kalau Midtrans nggak bisa dihubungi.
 * Return order terbaru (atau null kalau order nggak ada).
 */
export async function syncOrder(orderId, { now = new Date(), timeoutMs = 10000 } = {}) {
  const order = await prisma.subscription_order.findUnique({ where: { id: orderId } });
  if (!order) return null;

  // dicatat SEBELUM memanggil Midtrans, supaya Midtrans yang sedang bermasalah nggak dihujani panggilan
  await prisma.subscription_order.updateMany({ where: { id: orderId }, data: { last_synced_at: now } });

  const gw = await getTransactionStatus(order.id, timeoutMs);

  if (gw === null) {
    // Midtrans belum punya transaksinya = belum ada yang memilih metode bayar di halaman Snap. Setelah halaman
    // Snap habis (+ jeda), order itu nggak akan pernah dibayar.
    if (order.status === "PENDING" && order.expires_at.getTime() + EXPIRE_GRACE_MS < now.getTime()) {
      const expired = await prisma.subscription_order.updateMany({ where: { id: order.id, status: "PENDING" }, data: { status: "EXPIRED" } });
      if (expired.count) await notifyOrderFailed(order, "EXPIRED", now);
    }
  } else {
    await applyGatewayStatus(order, gw, now);
  }

  return prisma.subscription_order.findUnique({ where: { id: orderId } });
}

/**
 * Jaring pengaman kalau webhook terlewat (server mati / deploy / URL notifikasi salah): sinkronkan order PENDING
 * milik user ini yang belum dicek dalam `minIntervalMs`. TIDAK PERNAH melempar error.
 * Return true kalau ada order yang jadi PAID (masa PRO user berubah).
 */
export async function syncUserPendingOrders(userId, { minIntervalMs, now = new Date(), timeoutMs = 5000 }) {
  let becamePaid = false;
  try {
    const orders = await prisma.subscription_order.findMany({
      where: {
        user_id: userId,
        status: "PENDING",
        created_at: { gt: new Date(now.getTime() - SYNC_LOOKBACK_MS) },
        OR: [{ last_synced_at: null }, { last_synced_at: { lt: new Date(now.getTime() - minIntervalMs) } }],
      },
      select: { id: true },
      orderBy: { created_at: "desc" },
      take: SYNC_MAX_ORDERS,
    });

    for (const { id } of orders) {
      try {
        const fresh = await syncOrder(id, { now, timeoutMs });
        if (fresh?.status === "PAID") becamePaid = true;
      } catch (e) {
        console.error(`[billing] sync order ${id} gagal:`, e?.message);
      }
    }
  } catch (e) {
    console.error("[billing] sync order user gagal:", e?.message);
  }
  return becamePaid;
}
