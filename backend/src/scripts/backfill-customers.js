// Isi tabel customer dari booking yang sudah ada (booking lama customer_id-nya masih null).
// Aman dijalankan berulang (idempotent): hanya memproses booking yang customer_id-nya null.
//
//   node scripts/backfill-customers.js
//
// Pengelompokan: per user + nomor WA yang sudah dinormalisasi. Nama & asal klien diambil dari
// booking TERBARU di kelompok itu. Booking nggak diubah selain customer_id.
import { prisma } from "../src/lib/database.js";
import { normalizePhone } from "../src/lib/customer-normalize.js";

async function main() {
  const bookings = await prisma.booking.findMany({
    where: { customer_id: null },
    select: {
      id: true,
      user_id: true,
      name: true,
      whatsapp: true,
      client_source: true,
      university_or_agency: true,
      created_at: true,
    },
    orderBy: { created_at: "asc" },
  });

  // user_id + WA ternormalisasi -> { name, source (dari booking terbaru), ids }
  const groups = new Map();
  for (const b of bookings) {
    const whatsapp = normalizePhone(b.whatsapp);
    const key = `${b.user_id}\u0000${whatsapp}`;
    const g = groups.get(key) ?? { user_id: b.user_id, whatsapp, ids: [] };
    g.name = b.name; // urut created_at asc, jadi yang terakhir = terbaru
    g.source = b.client_source;
    g.organization = b.university_or_agency;
    g.ids.push(b.id);
    groups.set(key, g);
  }

  let customers = 0;
  for (const g of groups.values()) {
    await prisma.$transaction(async (tx) => {
      const c = await tx.customer.upsert({
        where: {
          user_id_whatsapp: { user_id: g.user_id, whatsapp: g.whatsapp },
        },
        create: {
          user_id: g.user_id,
          name: g.name,
          whatsapp: g.whatsapp,
          source: g.source,
          organization: g.organization,
        },
        update: {}, // klien yang sudah ada tidak ditimpa
        select: { id: true },
      });
      await tx.booking.updateMany({
        where: { id: { in: g.ids } },
        data: { customer_id: c.id },
      });
    });
    customers++;
  }

  console.log(
    `Selesai: ${bookings.length} booking dihubungkan ke ${customers} klien.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
