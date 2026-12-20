import { prisma } from "../../lib/database.js";
import { ResponseError } from "../../error/response-error.js";
import { extractEventRef, getTransaction, verifyWebhookSignature } from "../../lib/fintar.js";
import { applyGatewayStatus } from "../../lib/subscription-order-sync.js";
import { ORDER_ID_PREFIX } from "../../config/billing.js";

// Webhook Fintar (payment.paid dan kawan-kawan). Yang diterima: body MENTAH + header Fintar-Signature-V1.
//
// Balasan:
//   200  diproses atau sengaja diabaikan -> Fintar berhenti mengulang
//   400  body bukan JSON / nggak bisa dikenali -> Fintar mengulang
//   403  signature salah / timestamp basi   -> palsu, diabaikan
//   502/503/500 gagal sementara             -> Fintar mengulang
// Hal yang diperbaiki sendiri oleh sinkron otomatis kalau semua ulangan Fintar habis: lihat getSubscription.
async function handleWebhook({ rawBody, signature }) {
  // 1) asli dari Fintar? (HMAC-SHA256 atas "<t>.<body mentah>" dengan secret webhook)
  if (!verifyWebhookSignature(rawBody, signature)) throw new ResponseError(403, "INVALID_SIGNATURE");

  let event;
  try {
    event = JSON.parse(rawBody.toString("utf8"));
  } catch {
    throw new ResponseError(400, "INVALID_BODY");
  }

  // 2) event yang bukan soal pembayaran: abaikan, jangan diulang
  const { type, externalId, gatewayId } = extractEventRef(event);
  if (type && !type.startsWith("payment.")) return "IGNORED";

  // 3) cari order kita. Bukan order kita (mis. akun Fintar dipakai aplikasi lain) -> abaikan
  let order = null;
  if (externalId) {
    if (!externalId.startsWith(ORDER_ID_PREFIX)) return "IGNORED";
    order = await prisma.subscription_order.findUnique({ where: { id: externalId } });
  } else if (gatewayId) {
    order = await prisma.subscription_order.findFirst({ where: { gateway_transaction_id: gatewayId } });
  } else {
    console.error("[billing] webhook Fintar tanpa external_id / id transaksi yang dikenali:", rawBody.toString("utf8").slice(0, 500));
    throw new ResponseError(400, "INVALID_EVENT");
  }
  if (!order) return "IGNORED";

  // 4) isi webhook nggak dipercaya begitu saja: status yang dipakai = hasil API (tahan webhook palsu, ganda, dan
  //    terbalik urutan). Gagal menghubungi Fintar -> error supaya Fintar mengulang.
  const gw = await getTransaction(order);
  if (gw === null) throw new ResponseError(503, "GATEWAY_STATUS_NOT_READY");

  await applyGatewayStatus(order, gw);
  return "OK";
}

export default { handleWebhook };
