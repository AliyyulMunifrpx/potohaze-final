import { ResponseError } from "../error/response-error.js";
import { collectAssetIds } from "./collage-schema.js";
import { publicUrl } from "./collage-storage.js";

// Peta { asset id -> url publik } untuk semua gambar yang dipakai oleh `layouts`. Satu query untuk semua template.
export async function loadAssetUrls(db, layouts) {
  const ids = [...new Set(layouts.flatMap((l) => collectAssetIds(l)))];
  if (ids.length === 0) return new Map();
  const rows = await db.collageAsset.findMany({ where: { id: { in: ids } }, select: { id: true, path: true } });
  return new Map(rows.map((r) => [r.id, publicUrl(r.path)]));
}

// Mengisi `url` di elemen `image` dan `sample_url` di elemen `photo` yang punya foto contoh, untuk dikirim ke FE.
// Dihitung dari asset (tidak disimpan di database), jadi tidak pernah basi. Layout tanpa asset dikembalikan apa adanya.
export function withAssetUrls(layout, urls) {
  if (!layout.elements.some((e) => e.type === "image" || (e.type === "photo" && e.sample))) return layout;
  return {
    ...layout,
    elements: layout.elements.map((e) => {
      if (e.type === "image") return { ...e, url: urls.get(e.asset) ?? null };
      if (e.type === "photo" && e.sample) return { ...e, sample_url: urls.get(e.sample) ?? null };
      return e;
    }),
  };
}

// Semua asset yang dipakai layout harus ada.
export async function assertAssetsExist(db, ids) {
  if (ids.length === 0) return;
  const rows = await db.collageAsset.findMany({ where: { id: { in: ids } }, select: { id: true } });
  const found = new Set(rows.map((r) => r.id));
  const missing = ids.filter((id) => !found.has(id));
  if (missing.length > 0) throw new ResponseError(400, "COLLAGE_ASSET_NOT_FOUND", { ids: missing });
}
