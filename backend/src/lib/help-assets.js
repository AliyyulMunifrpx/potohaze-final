import { ResponseError } from "../error/response-error.js";
import { collectHelpAssetIds } from "./help-schema.js";
import { publicUrl } from "./help-storage.js";

// Peta { asset id -> url publik } untuk semua gambar yang dipakai `blockLists`. Satu query untuk semua halaman.
export async function loadAssetUrls(db, blockLists) {
  const ids = [...new Set(blockLists.flatMap((b) => collectHelpAssetIds(b)))];
  if (ids.length === 0) return new Map();
  const rows = await db.helpAsset.findMany({ where: { id: { in: ids } }, select: { id: true, path: true } });
  return new Map(rows.map((r) => [r.id, publicUrl(r.path)]));
}

// Mengisi `url` di blok image untuk dikirim ke FE (dihitung dari asset, tidak disimpan di database).
export function withAssetUrls(blocks, urls) {
  if (!blocks.some((b) => b.type === "image")) return blocks;
  return blocks.map((b) => (b.type === "image" ? { ...b, url: urls.get(b.asset) ?? null } : b));
}

// Semua asset yang dipakai blok harus ada.
export async function assertAssetsExist(db, ids) {
  if (ids.length === 0) return;
  const rows = await db.helpAsset.findMany({ where: { id: { in: ids } }, select: { id: true } });
  const found = new Set(rows.map((r) => r.id));
  const missing = ids.filter((id) => !found.has(id));
  if (missing.length > 0) throw new ResponseError(400, "HELP_ASSET_NOT_FOUND", { ids: missing });
}
