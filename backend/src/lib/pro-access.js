import { getAccess } from "./plan-access.js";

// Di web ini TRIAL dan PRO punya hak yang sama (keputusan produk), jadi "PRO" = TRIAL berjalan atau PRO aktif.
// Super admin selalu lolos (getAccess mengembalikan ACTIVE untuk role SUPER_ADMIN).
// Dipakai untuk menentukan `locked` pada template yang `pro_required`.
export function hasProAccess(user) {
  const { status } = getAccess(user);
  return status === "TRIAL" || status === "ACTIVE";
}

// true kalau template ini terkunci untuk user tersebut
export const isLocked = (template, user) => template.pro_required === true && !hasProAccess(user);
