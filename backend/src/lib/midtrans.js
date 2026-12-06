import crypto from "node:crypto";
import { ResponseError } from "../error/response-error.js";

// Konfigurasi dibaca dari env tiap dipakai (bukan saat import), supaya salah env nggak bikin server gagal start.
//   MIDTRANS_SERVER_KEY        wajib (rahasia, jangan pernah dikirim ke frontend)
//   MIDTRANS_CLIENT_KEY        untuk frontend (snap.js), dikirim lewat GET /subscription/plans
//   MIDTRANS_IS_PRODUCTION     "true" = production, selain itu sandbox
//   MIDTRANS_NOTIFICATION_URL  opsional; kalau diisi, dikirim sebagai X-Override-Notification per transaksi
//   MIDTRANS_FINISH_URL        opsional; halaman tujuan setelah bayar (mode redirect)
export function midtransConfig() {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey) throw new ResponseError(500, "PAYMENT_NOT_CONFIGURED");
  const isProduction = process.env.MIDTRANS_IS_PRODUCTION === "true";
  return {
    serverKey,
    clientKey: process.env.MIDTRANS_CLIENT_KEY || null,
    isProduction,
    snapBase: isProduction ? "https://app.midtrans.com" : "https://app.sandbox.midtrans.com",
    apiBase: isProduction ? "https://api.midtrans.com" : "https://api.sandbox.midtrans.com",
    notificationUrl: process.env.MIDTRANS_NOTIFICATION_URL || null,
    finishUrl: process.env.MIDTRANS_FINISH_URL || null,
  };
}

// Yang boleh dilihat frontend (client key memang publik; server key TIDAK PERNAH keluar dari backend).
export function publicMidtransConfig() {
  const prod = process.env.MIDTRANS_IS_PRODUCTION === "true";
  return {
    client_key: process.env.MIDTRANS_CLIENT_KEY || null,
    snap_js_url: `${prod ? "https://app.midtrans.com" : "https://app.sandbox.midtrans.com"}/snap/snap.js`,
    is_production: prod,
  };
}

const authHeader = (serverKey) => "Basic " + Buffer.from(serverKey + ":").toString("base64");

async function request(url, init, timeoutMs) {
  try {
    return await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  } catch (e) {
    console.error("[midtrans] network error:", e?.name, e?.message);
    throw new ResponseError(502, "PAYMENT_GATEWAY_UNAVAILABLE");
  }
}

async function readJson(res) {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

/**
 * Buat transaksi Snap. Return { token, redirect_url }.
 * Nominal selalu integer (Midtrans: tanpa desimal).
 */
export async function createSnapTransaction({ orderId, amount, itemId, itemName, customer, expiryHours }, timeoutMs = 15000) {
  const cfg = midtransConfig();

  const body = {
    transaction_details: { order_id: orderId, gross_amount: amount },
    item_details: [{ id: itemId, price: amount, quantity: 1, name: itemName.slice(0, 50) }],
    customer_details: { first_name: String(customer.name ?? "").slice(0, 255), email: customer.email },
    page_expiry: { duration: expiryHours, unit: "hours" },
  };
  if (cfg.finishUrl) body.callbacks = { finish: cfg.finishUrl };

  const headers = {
    Accept: "application/json",
    "Content-Type": "application/json",
    Authorization: authHeader(cfg.serverKey),
  };
  if (cfg.notificationUrl) headers["X-Override-Notification"] = cfg.notificationUrl;

  const res = await request(`${cfg.snapBase}/snap/v1/transactions`, { method: "POST", headers, body: JSON.stringify(body) }, timeoutMs);
  const json = await readJson(res);

  if (!res.ok || !json?.token) {
    console.error("[midtrans] create transaction failed:", res.status, JSON.stringify(json)?.slice(0, 500));
    throw new ResponseError(502, "PAYMENT_GATEWAY_ERROR");
  }
  return { token: json.token, redirect_url: json.redirect_url ?? null };
}

/**
 * Status transaksi menurut Midtrans (sumber kebenaran). Return objek status, atau null kalau Midtrans belum
 * punya transaksinya (Snap baru dibuat dan belum ada yang memilih metode bayar -> 404).
 * Gagal jaringan / 5xx / auth salah -> lempar 502 (pemanggil memutuskan: webhook = biarkan Midtrans mengulang).
 */
export async function getTransactionStatus(orderId, timeoutMs = 10000) {
  const cfg = midtransConfig();
  const res = await request(
    `${cfg.apiBase}/v2/${encodeURIComponent(orderId)}/status`,
    { method: "GET", headers: { Accept: "application/json", Authorization: authHeader(cfg.serverKey) } },
    timeoutMs,
  );
  const json = await readJson(res);

  // Midtrans bisa membalas HTTP 404 atau HTTP 200 dengan status_code "404" di body.
  if (res.status === 404 || String(json?.status_code) === "404") return null;

  if (!res.ok || !json || !json.transaction_status) {
    console.error("[midtrans] get status failed:", res.status, JSON.stringify(json)?.slice(0, 500));
    throw new ResponseError(502, "PAYMENT_GATEWAY_ERROR");
  }
  return json;
}

/**
 * signature_key = SHA512(order_id + status_code + gross_amount + server_key), nilainya persis seperti yang
 * dikirim di notifikasi (gross_amount berupa string, mis. "20000.00"). Dibandingkan dengan timingSafeEqual.
 */
export function verifyNotificationSignature({ order_id, status_code, gross_amount, signature_key }) {
  const { serverKey } = midtransConfig();
  const expected = crypto.createHash("sha512").update(`${order_id}${status_code}${gross_amount}${serverKey}`).digest("hex");
  const given = Buffer.from(String(signature_key ?? ""), "utf8");
  const want = Buffer.from(expected, "utf8");
  return given.length === want.length && crypto.timingSafeEqual(given, want);
}

/**
 * Status Midtrans -> hasil untuk order kita.
 *   "PAID" | "PENDING" | "FAILED" | "EXPIRED" | "CANCELLED" | "REVERSED" | null
 *   REVERSED = uang dikembalikan / ditarik (refund, chargeback); null = status asing, jangan diubah.
 * Kartu: "capture" dengan fraud_status "challenge" belum lunas (menunggu persetujuan), "deny" = gagal.
 */
export function mapTransactionStatus({ transaction_status: status, fraud_status: fraud }) {
  switch (status) {
    case "settlement":
      return "PAID";
    case "capture":
      if (fraud === "challenge") return "PENDING";
      if (fraud === "deny") return "FAILED";
      return "PAID";
    case "pending":
    case "authorize":
      return "PENDING";
    case "deny":
    case "failure":
      return "FAILED";
    case "cancel":
      return "CANCELLED";
    case "expire":
      return "EXPIRED";
    case "refund":
    case "partial_refund":
    case "chargeback":
    case "partial_chargeback":
      return "REVERSED";
    default:
      return null;
  }
}
