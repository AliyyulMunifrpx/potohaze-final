import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { MAX_BANK_ACCOUNTS } from "../../config/chat-template.js";
import {
  createBankAccountValidation,
  updateBankAccountValidation,
  bankAccountIdValidation,
} from "../../validation/user/bank-account-validation.js";

const select = { id: true, bank_name: true, account_number: true, account_name: true, sort_order: true, created_at: true, updated_at: true };

async function findOwn(user, id) {
  const row = await prisma.bankAccount.findFirst({ where: { id, user_id: user.id }, select });
  if (!row) throw new ResponseError(404, "BANK_ACCOUNT_NOT_FOUND");
  return row;
}

async function list(user) {
  return prisma.bankAccount.findMany({
    where: { user_id: user.id },
    select,
    orderBy: [{ sort_order: "asc" }, { created_at: "asc" }],
  });
}

async function create(user, params) {
  const req = validate(createBankAccountValidation, params);
  const count = await prisma.bankAccount.count({ where: { user_id: user.id } });
  if (count >= MAX_BANK_ACCOUNTS) throw new ResponseError(400, "BANK_ACCOUNT_LIMIT_REACHED", { max: MAX_BANK_ACCOUNTS });

  return prisma.bankAccount.create({
    data: { user_id: user.id, bank_name: req.bank_name, account_number: req.account_number, account_name: req.account_name, sort_order: req.sort_order ?? 0 },
    select,
  });
}

async function update(user, params) {
  const req = validate(updateBankAccountValidation, params);
  const { id, ...fields } = req;
  await findOwn(user, id);
  return prisma.bankAccount.update({ where: { id }, data: fields, select });
}

async function remove(user, params) {
  const req = validate(bankAccountIdValidation, params);
  await findOwn(user, req.id);
  await prisma.bankAccount.delete({ where: { id: req.id } });
}

export default { list, create, update, remove };
