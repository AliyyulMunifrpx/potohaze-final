import { ResponseError } from "../error/response-error.js";
import { prisma } from "./database.js";
import { publicUrl } from "./compro-storage.js";

const UUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;

// Foto di compro disimpan sebagai id asset. Response membawa peta { id: url }
// untuk semua id asset milik user yang muncul di dokumen itu (draft maupun published,
// jadi tetap benar walau schema template berubah).
export async function resolveAssetUrls(userId, ...docs) {
  const ids = new Set();
  for (const doc of docs) {
    for (const m of JSON.stringify(doc ?? {}).match(UUID_RE) ?? []) ids.add(m.toLowerCase());
  }
  if (ids.size === 0) return {};

  const rows = await prisma.comproAsset.findMany({
    where: { id: { in: [...ids] }, user_id: userId },
    select: { id: true, path: true },
  });
  return Object.fromEntries(rows.map((r) => [r.id, publicUrl(r.path)]));
}

// Semua foto yang dipakai di isi compro harus milik user ini.
export async function assertAssetsOwned(db, userId, ids) {
  const unique = [...new Set(ids.map((i) => i.toLowerCase()))];
  if (unique.length === 0) return;

  const rows = await db.comproAsset.findMany({
    where: { id: { in: unique }, user_id: userId },
    select: { id: true },
  });
  const found = new Set(rows.map((r) => r.id));
  const missing = unique.filter((id) => !found.has(id));
  if (missing.length > 0) {
    throw new ResponseError(400, "ASSET_NOT_FOUND", { ids: missing });
  }
}
