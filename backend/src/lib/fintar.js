import crypto from "node:crypto";
import { ResponseError } from "../error/response-error.js";

// Klien Fintar (QRIS + Virtual Account). Konfigurasi dibaca dari env tiap dipakai (bukan saat import), supaya
// salah env nggak bikin server gagal start.
//   FINTAR_API_KEY         wajib, rahasia. "ft_test_..." = sandbox, "ft_live_..." = production (kuncinya yang menentukan)
//   FINTAR_WEBHOOK_SECRET  wajib untuk webhook, rahasia. Sandbox dan production punya secret masing-masing
//   FINTAR_API_BASE        opsional, bawaan https://api.fintar.id
//   FINTAR_RETURN_URL      opsional; halaman tujuan pembeli setelah bayar. Server menambahkan ?order_id=<id order>
const DEFAULT_API_BASE = "https://api.fintar.id";

// Webhook yang timestamp-nya melenceng lebih dari ini dari jam server ditolak (cegah replay).
export const WEBHOOK_TOLERANCE_SECONDS = 5 * 60;

export function fintarConfig() {
  const apiKey = process.env.FINTAR_API_KEY;
  if (!apiKey || !/^ft_(test|live)_/.test(apiKey)) throw new ResponseError(500, "PAYMENT_NOT_CONFIGURED");
  return {
    apiKey,
    livemode: apiKey.startsWith("ft_live_"),
    apiBase: (process.env.FINTAR_API_BASE || DEFAULT_API_BASE).replace(/\/+$/, ""),
    returnUrl: process.env.FINTAR_RETURN_URL || null,
  };
}

function webhookSecret() {
  const secret = process.env.FINTAR_WEBHOOK_SECRET;
  if (!secret) throw new ResponseError(500, "PAYMENT_NOT_CONFIGURED");
  return secret;
}

const authHeaders = (apiKey) => ({ Accept: "application/json", Authorization: `Bearer ${apiKey}` });

async function request(url, init, timeoutMs) {
  try {
    return await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  } catch (e) {
    console.error("[fintar] network error:", e?.name, e?.message);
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

const withParam = (url, key, value) => `${url}${url.includes("?") ? "&" : "?"}${key}=${encodeURIComponent(value)}`;

/**
 * Buat permintaan pembayaran. Return { id, checkout_url }.
 * - orderId dikirim sebagai external_id DAN Idempotency-Key: mengulang panggilan yang sama (timeout lalu coba lagi)
 *   mengembalikan transaksi yang sama, bukan tagihan ganda.
 * - Nominal integer rupiah. fee_bearer "merchant" supaya yang dibayar pembeli persis harga paket (biaya dipotong dari saldo kita).
 * - methods = kode metode yang boleh dipakai (mis. ["qris"]); kosong / null = semua metode yang aktif.
 */
export async function createPayment({ orderId, amount, itemName, description, customer, expiresInMinutes, methods }, timeoutMs = 15000) {
  const cfg = fintarConfig();

  const email = String(customer.email ?? "");
  const body = {
    external_id: orderId,
    amount,
    order_items: [{ name: String(itemName).slice(0, 120), price: amount, quantity: 1 }],
    description: String(description).slice(0, 255),
    customer: { name: (String(customer.name ?? "").trim() || email.split("@")[0] || "Pelanggan").slice(0, 120), email },
    expires_in_minutes: expiresInMinutes,
    fee_bearer: "merchant",
  };
  if (methods?.length) body.payment_methods = methods;
  if (cfg.returnUrl) body.return_url = withParam(cfg.returnUrl, "order_id", orderId);

  const res = await request(
    `${cfg.apiBase}/v1/transactions`,
    {
      method: "POST",
      headers: { ...authHeaders(cfg.apiKey), "Content-Type": "application/json", "Idempotency-Key": orderId },
      body: JSON.stringify(body),
    },
    timeoutMs,
  );
  const json = await readJson(res);

  if (!res.ok || typeof json?.id !== "string" || typeof json?.checkout_url !== "string") {
    console.error("[fintar] create payment failed:", res.status, JSON.stringify(json)?.slice(0, 500));
    throw new ResponseError(502, "PAYMENT_GATEWAY_ERROR");
  }
  // Jangan beri halaman bayar dengan nominal yang bukan harga paket.
  if (Number(json.amount) !== amount) {
    console.error(`[fintar] nominal transaksi ${json.amount} != harga ${amount} (order ${orderId})`);
    throw new ResponseError(502, "PAYMENT_GATEWAY_ERROR");
  }
  return { id: json.id, checkout_url: json.checkout_url };
}

/**
 * Status transaksi menurut Fintar (sumber kebenaran). Return objek transaksi, atau null kalau Fintar belum / nggak
 * punya transaksi untuk order ini. Gagal jaringan / 5xx / 429 / auth salah -> lempar 502 (pemanggil memutuskan:
 * webhook = biarkan Fintar mengulang).
 *   - order sudah punya id gateway: GET /v1/transactions/{id} (batas Fintar: 1x baca per detik per transaksi)
 *   - belum punya (proses buat terputus sebelum id tersimpan): cari lewat external_id
 */
export async function getTransaction(order, timeoutMs = 10000) {
  const cfg = fintarConfig();

  if (order.gateway_transaction_id) {
    const res = await request(
      `${cfg.apiBase}/v1/transactions/${encodeURIComponent(order.gateway_transaction_id)}`,
      { method: "GET", headers: authHeaders(cfg.apiKey) },
      timeoutMs,
    );
    if (res.status === 404) return null;
    const json = await readJson(res);
    if (!res.ok || typeof json?.id !== "string" || typeof json?.status !== "string") {
      console.error("[fintar] get transaction failed:", res.status, JSON.stringify(json)?.slice(0, 500));
      throw new ResponseError(502, "PAYMENT_GATEWAY_ERROR");
    }
    return json;
  }

  const res = await request(
    `${cfg.apiBase}/v1/transactions?external_id=${encodeURIComponent(order.id)}&limit=5`,
    { method: "GET", headers: authHeaders(cfg.apiKey) },
    timeoutMs,
  );
  const json = await readJson(res);
  if (!res.ok || !Array.isArray(json?.data)) {
    console.error("[fintar] list transactions failed:", res.status, JSON.stringify(json)?.slice(0, 500));
    throw new ResponseError(502, "PAYMENT_GATEWAY_ERROR");
  }
  const rows = json.data.filter((r) => r?.external_id === order.id && typeof r.id === "string" && typeof r.status === "string");
  if (!rows.length) return null;
  const newest = (a, b) => String(b.created_at ?? "").localeCompare(String(a.created_at ?? ""));
  return rows.find((r) => r.status === "succeeded") ?? [...rows].sort(newest)[0];
}

/**
 * Verifikasi webhook. Header Fintar-Signature-V1 = "t=<unix>,v1=<hex>", v1 = HMAC-SHA256(secret, "<t>.<body mentah>").
 * Harus body MENTAH persis seperti diterima (bukan hasil JSON.parse lalu stringify). Timestamp di luar toleransi ditolak.
 */
export function verifyWebhookSignature(rawBody, header, nowMs = Date.now()) {
  const secret = webhookSecret();
  if (!Buffer.isBuffer(rawBody) || typeof header !== "string") return false;

  let t = null;
  const signatures = [];
  for (const part of header.split(",")) {
    const i = part.indexOf("=");
    if (i < 0) continue;
    const key = part.slice(0, i).trim();
    const value = part.slice(i + 1).trim();
    if (key === "t") t = value;
    else if (key === "v1") signatures.push(value);
  }
  if (t === null || !/^\d{1,12}$/.test(t) || signatures.length === 0) return false;
  if (Math.abs(nowMs / 1000 - Number(t)) > WEBHOOK_TOLERANCE_SECONDS) return false;

  const expected = crypto.createHmac("sha256", secret).update(Buffer.concat([Buffer.from(`${t}.`), rawBody])).digest();
  return signatures.some((hex) => {
    if (!/^[0-9a-f]{64}$/i.test(hex)) return false;
    return crypto.timingSafeEqual(Buffer.from(hex, "hex"), expected);
  });
}

/**
 * Ambil petunjuk "ini transaksi yang mana" dari isi webhook. Isi webhook TIDAK dipercaya sebagai status: ini cuma
 * untuk mencari order, lalu statusnya ditanyakan ke API. Bentuk persis payload belum terdokumentasi bagi kami, jadi
 * beberapa lokasi lazim dicoba: event.data.object, event.data, event.object, event.
 */
export function extractEventRef(event) {
  const type = typeof event?.type === "string" ? event.type : typeof event?.event === "string" ? event.event : null;
  let externalId = null;
  let gatewayId = null;
  for (const o of [event?.data?.object, event?.data, event?.object, event]) {
    if (!o || typeof o !== "object") continue;
    if (externalId === null && typeof o.external_id === "string" && o.external_id) externalId = o.external_id;
    for (const k of ["id", "transaction_id"]) {
      if (gatewayId === null && typeof o[k] === "string" && o[k].startsWith("payreq_")) gatewayId = o[k];
    }
  }
  return { type, externalId, gatewayId };
}

/**
 * Status Fintar -> hasil untuk order kita.
 *   "PAID" | "PENDING" | "FAILED" | "EXPIRED" | "CANCELLED" | null (status asing: jangan diubah)
 */
export function mapTransactionStatus({ status }) {
  switch (status) {
    case "succeeded":
      return "PAID";
    case "pending":
      return "PENDING";
    case "failed":
      return "FAILED";
    case "canceled":
      return "CANCELLED";
    case "expired":
      return "EXPIRED";
    default:
      return null;
  }
}
