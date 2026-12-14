import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { loadAssetUrls, withAssetUrls } from "../../lib/help-assets.js";
import { helpPageKeyValidation } from "../../validation/admin/help-validation.js";

// Daftar ringan: FE memanggil sekali untuk tahu halaman mana yang punya bantuan (tampilkan tombol "?" hanya di situ).
async function list() {
  return prisma.helpPage.findMany({
    where: { is_active: true },
    select: { key: true, title: true },
    orderBy: [{ sort_order: "asc" }, { title: "asc" }],
  });
}

async function getByKey(params) {
  const req = validate(helpPageKeyValidation, params);
  const row = await prisma.helpPage.findFirst({
    where: { key: req.key, is_active: true },
    select: { key: true, title: true, blocks: true, updated_at: true },
  });
  if (!row) throw new ResponseError(404, "HELP_PAGE_NOT_FOUND");
  return { ...row, blocks: withAssetUrls(row.blocks, await loadAssetUrls(prisma, [row.blocks])) };
}

export default { list, getByKey };
