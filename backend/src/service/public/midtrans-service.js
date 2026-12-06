import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { getTransactionStatus, verifyNotificationSignature } from "../../lib/midtrans.js";
import { applyGatewayStatus } from "../../lib/subscription-order-sync.js";
import { notificationValidation } from "../../validation/public/midtrans-validation.js";
import { ORDER_ID_PREFIX } from "../../config/billing.js";

// Webhook Midtrans (HTTP notification).
//
// Balasan:
//   200  diproses atau sengaja diabaikan -> Midtrans berhenti mengulang
//   400  body rusak                       -> Midtrans mengulang
//   403  signature salah                  -> palsu, diabaikan
//   502/503/500 gagal sementara           -> Midtrans mengulang (sampai 5x dalam ±5,5 jam)
// Hal yang diperbaiki sendiri oleh sinkron otomatis kalau semua ulangan Midtrans habis: lihat getSubscription.
async function handleNotification(body) {
  const req = validate(notificationValidation, body);

  // 1) asli dari Midtrans? (SHA512 dengan server key)
  if (!verifyNotificationSignature(req)) throw new ResponseError(403, "INVALID_SIGNATURE");

  // 2) bukan order kita (mis. akun Midtrans dipakai juga aplikasi lain): abaikan, jangan diulang
  if (!req.order_id.startsWith(ORDER_ID_PREFIX)) return "IGNORED";
  const order = await prisma.subscription_order.findUnique({ where: { id: req.order_id } });
  if (!order) return "IGNORED";

  // 3) isi notifikasi nggak dipercaya begitu saja: status yang dipakai = hasil Status API (tahan notifikasi
  //    ganda / terbalik urutan). Gagal menghubungi Midtrans -> error supaya Midtrans mengulang notifikasinya.
  const gw = await getTransactionStatus(order.id);
  if (gw === null) throw new ResponseError(503, "GATEWAY_STATUS_NOT_READY");

  await applyGatewayStatus(order, gw);
  return "OK";
}

export default { handleNotification };
