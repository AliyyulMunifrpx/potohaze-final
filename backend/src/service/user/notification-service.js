import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { UNREAD_COUNT_CAP } from "../../config/notification.js";
import {
  listNotificationsValidation,
  notificationIdValidation,
} from "../../validation/user/notification-validation.js";

const select = { id: true, type: true, title: true, body: true, data: true, read_at: true, created_at: true };

const present = ({ read_at, ...n }) => ({ ...n, is_read: read_at !== null, read_at });

// Cursor = posisi item terakhir: "<created_at ISO>|<id>" (base64url). Urutan: terbaru dulu, id sebagai pemecah seri.
const encodeCursor = (n) => Buffer.from(`${n.created_at.toISOString()}|${n.id}`).toString("base64url");
function decodeCursor(raw) {
  try {
    const [iso, id] = Buffer.from(raw, "base64url").toString("utf8").split("|");
    const at = new Date(iso);
    if (!id || Number.isNaN(at.getTime()) || at.toISOString() !== iso) throw new Error("bad");
    return { at, id };
  } catch {
    throw new ResponseError(400, "INVALID_CURSOR");
  }
}

// Jumlah belum dibaca, dibatasi: menghitung sampai CAP + 1 saja (murah walau ribuan menumpuk).
async function countUnread(userId) {
  const n = await prisma.notification.count({ where: { user_id: userId, read_at: null }, take: UNREAD_COUNT_CAP + 1 });
  return { count: Math.min(n, UNREAD_COUNT_CAP), more: n > UNREAD_COUNT_CAP };
}

// Dipanggil FE tiap ~60 detik (polling), jadi dibuat sekecil mungkin: satu query terindeks.
async function unreadCount(user) {
  return countUnread(user.id);
}

async function list(user, query) {
  const req = validate(listNotificationsValidation, query ?? {});

  const where = { user_id: user.id };
  if (req.unread) where.read_at = null;
  if (req.cursor) {
    const c = decodeCursor(req.cursor);
    where.OR = [{ created_at: { lt: c.at } }, { created_at: c.at, id: { lt: c.id } }];
  }

  const rows = await prisma.notification.findMany({
    where,
    select,
    orderBy: [{ created_at: "desc" }, { id: "desc" }],
    take: req.limit + 1,
  });
  const hasMore = rows.length > req.limit;
  const items = hasMore ? rows.slice(0, req.limit) : rows;

  return {
    items: items.map(present),
    next_cursor: hasMore ? encodeCursor(items[items.length - 1]) : null,
    unread: await countUnread(user.id),
  };
}

// Idempoten: menandai yang sudah dibaca tetap 200 (read_at tidak berubah). Milik user lain = 404.
async function markRead(user, params) {
  const req = validate(notificationIdValidation, params);
  await prisma.notification.updateMany({
    where: { id: req.id, user_id: user.id, read_at: null },
    data: { read_at: new Date() },
  });
  const row = await prisma.notification.findFirst({ where: { id: req.id, user_id: user.id }, select });
  if (!row) throw new ResponseError(404, "NOTIFICATION_NOT_FOUND");
  return present(row);
}

async function readAll(user) {
  const { count } = await prisma.notification.updateMany({
    where: { user_id: user.id, read_at: null },
    data: { read_at: new Date() },
  });
  return { updated: count };
}

export default { list, unreadCount, markRead, readAll };
