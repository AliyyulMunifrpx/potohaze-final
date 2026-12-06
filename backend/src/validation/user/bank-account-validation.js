import Joi from "joi";

const id = Joi.string().uuid().required();
const bankName = Joi.string().trim().min(1).max(50);
// angka, huruf (IBAN), spasi, titik, strip; nomor e-wallet juga lewat sini
const accountNumber = Joi.string().trim().pattern(/^[0-9A-Za-z .\-]{3,34}$/);
const accountName = Joi.string().trim().min(1).max(100);
const sortOrder = Joi.number().integer().min(0).max(9999);

export const createBankAccountValidation = Joi.object({
  bank_name: bankName.required(),
  account_number: accountNumber.required(),
  account_name: accountName.required(),
  sort_order: sortOrder.default(0),
});

export const updateBankAccountValidation = Joi.object({
  id,
  bank_name: bankName,
  account_number: accountNumber,
  account_name: accountName,
  sort_order: sortOrder,
}).min(2);

export const bankAccountIdValidation = Joi.object({ id });
