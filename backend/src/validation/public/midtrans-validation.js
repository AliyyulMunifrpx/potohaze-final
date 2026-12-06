import Joi from "joi";

// Midtrans menambah field baru dari waktu ke waktu, jadi field asing diabaikan (bukan ditolak).
// gross_amount SENGAJA string: signature dihitung dari nilai persis yang dikirim ("20000.00").
export const notificationValidation = Joi.object({
  order_id: Joi.string().max(100).required(),
  status_code: Joi.string().max(10).required(),
  gross_amount: Joi.string().max(30).required(),
  signature_key: Joi.string().max(300).required(),
}).unknown(true);
