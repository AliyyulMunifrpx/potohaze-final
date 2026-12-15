// Paket yang boleh dilihat publik (form booking dan compro): aktif DAN show_public.
// Satu definisi di satu tempat supaya form, compro, dan pengecekan "form hidup" tidak pernah beda aturan.
export const publicPackageWhere = (userId) => ({ user_id: userId, is_active: true, show_public: true });

export const countPublicPackages = (db, userId) => db.bookingPackage.count({ where: publicPackageWhere(userId) });

// Urut harga termurah. `items` hanya isi paket yang aktif.
export async function listPublicPackages(db, userId) {
  const rows = await db.bookingPackage.findMany({
    where: publicPackageWhere(userId),
    orderBy: [{ price: "asc" }, { created_at: "asc" }],
    select: {
      id: true,
      name: true,
      price: true,
      tag: true,
      package_items: {
        where: { is_active: true },
        orderBy: { order: "asc" },
        select: { name: true, note: true },
      },
    },
  });
  return rows.map((p) => ({ id: p.id, name: p.name, price: p.price, tag: p.tag ?? null, items: p.package_items }));
}
