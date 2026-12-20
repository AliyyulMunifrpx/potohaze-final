import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import {
  CHAT_PLACEHOLDERS,
  CHAT_TEMPLATE_KINDS,
  MAX_CHAT_TEMPLATE_BODY,
} from "../../config/chat-template.js";
import { assertQuota } from "../../lib/plan-access.js";
import {
  assertKnownPlaceholders,
  chatTemplateSelect,
  presentChatTemplate,
} from "../../lib/chat-template-rules.js";
import {
  listChatTemplatesValidation,
  chatTemplateIdValidation,
  createChatTemplateValidation,
  updateChatTemplateValidation,
} from "../../validation/user/chat-template-validation.js";

// Yang terlihat oleh user: miliknya sendiri + template bawaan (super admin) yang aktif.
const visibleTo = (user) => ({
  OR: [{ user_id: user.id }, { user_id: null, is_active: true }],
});

async function findVisible(user, id) {
  const row = await prisma.chatTemplate.findFirst({
    where: { id, ...visibleTo(user) },
    select: chatTemplateSelect,
  });
  if (!row) throw new ResponseError(404, "CHAT_TEMPLATE_NOT_FOUND");
  return row;
}

// Hanya milik sendiri yang boleh diubah / dihapus; template bawaan hanya baca.
async function findOwn(user, id) {
  const row = await findVisible(user, id);
  if (row.user_id === null)
    throw new ResponseError(403, "CHAT_TEMPLATE_READONLY");
  return row;
}

async function list(user, params) {
  const req = validate(listChatTemplatesValidation, params ?? {});
  const rows = await prisma.chatTemplate.findMany({
    where: { ...visibleTo(user), ...(req.kind && { kind: req.kind }) },
    select: chatTemplateSelect,
    orderBy: [{ sort_order: "asc" }, { name: "asc" }],
  });
  return rows.map(presentChatTemplate);
}

async function getById(user, params) {
  const req = validate(chatTemplateIdValidation, params);
  return presentChatTemplate(await findVisible(user, req.id));
}

async function create(user, params) {
  const req = validate(createChatTemplateValidation, params);
  assertKnownPlaceholders(req.body);

  // Kuota plan: template milik user (aktif maupun nonaktif; bawaan super admin nggak dihitung). Hanya membuat yang dicek:
  // yang sudah ada tetap bebas diedit / dihapus walau melebihi batas (misal plan turun).
  const count = await prisma.chatTemplate.count({
    where: { user_id: user.id },
  });
  assertQuota(user, "chat_template", count);

  const created = await prisma.chatTemplate.create({
    data: {
      user_id: user.id,
      kind: req.kind,
      name: req.name,
      body: req.body,
      is_active: req.is_active ?? true,
      sort_order: req.sort_order ?? 0,
    },
    select: chatTemplateSelect,
  });
  return presentChatTemplate(created);
}

async function update(user, params) {
  const req = validate(updateChatTemplateValidation, params);
  const { id, ...fields } = req;
  await findOwn(user, id);
  if (fields.body !== undefined) assertKnownPlaceholders(fields.body);

  const updated = await prisma.chatTemplate.update({
    where: { id },
    data: fields,
    select: chatTemplateSelect,
  });
  return presentChatTemplate(updated);
}

async function remove(user, params) {
  const req = validate(chatTemplateIdValidation, params);
  await findOwn(user, req.id);
  await prisma.chatTemplate.delete({ where: { id: req.id } });
}

// Untuk editor di FE: daftar placeholder (key, contoh, penjelasan) dan jenis template.
function placeholders() {
  return {
    placeholders: CHAT_PLACEHOLDERS,
    kinds: CHAT_TEMPLATE_KINDS,
    max_body_length: MAX_CHAT_TEMPLATE_BODY,
  };
}

export default { list, getById, create, update, remove, placeholders };
