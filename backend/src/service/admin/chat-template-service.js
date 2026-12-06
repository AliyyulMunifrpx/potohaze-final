import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { assertKnownPlaceholders, chatTemplateSelect, presentChatTemplate } from "../../lib/chat-template-rules.js";
import {
  listChatTemplatesValidation,
  chatTemplateIdValidation,
  createChatTemplateValidation,
  updateChatTemplateValidation,
} from "../../validation/user/chat-template-validation.js";

// Super admin hanya mengelola template bawaan (user_id null). Template milik user tidak terlihat dari sini.
async function findSystem(id) {
  const row = await prisma.chatTemplate.findFirst({ where: { id, user_id: null }, select: chatTemplateSelect });
  if (!row) throw new ResponseError(404, "CHAT_TEMPLATE_NOT_FOUND");
  return row;
}

async function list(params) {
  const req = validate(listChatTemplatesValidation, params ?? {});
  const rows = await prisma.chatTemplate.findMany({
    where: { user_id: null, ...(req.kind && { kind: req.kind }) },
    select: chatTemplateSelect,
    orderBy: [{ sort_order: "asc" }, { name: "asc" }],
  });
  return rows.map(presentChatTemplate);
}

async function getById(params) {
  const req = validate(chatTemplateIdValidation, params);
  return presentChatTemplate(await findSystem(req.id));
}

async function create(params) {
  const req = validate(createChatTemplateValidation, params);
  assertKnownPlaceholders(req.body);
  const created = await prisma.chatTemplate.create({
    data: { user_id: null, kind: req.kind, name: req.name, body: req.body, is_active: req.is_active ?? true, sort_order: req.sort_order ?? 0 },
    select: chatTemplateSelect,
  });
  return presentChatTemplate(created);
}

async function update(params) {
  const req = validate(updateChatTemplateValidation, params);
  const { id, ...fields } = req;
  await findSystem(id);
  if (fields.body !== undefined) assertKnownPlaceholders(fields.body);
  return presentChatTemplate(await prisma.chatTemplate.update({ where: { id }, data: fields, select: chatTemplateSelect }));
}

async function remove(params) {
  const req = validate(chatTemplateIdValidation, params);
  await findSystem(req.id);
  await prisma.chatTemplate.delete({ where: { id: req.id } });
}

export default { list, getById, create, update, remove };
