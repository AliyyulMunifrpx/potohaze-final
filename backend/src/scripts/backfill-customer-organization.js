// Mengisi `organization` klien yang masih kosong dari university_or_agency booking TERBARU klien itu
// (urut start_at). Klien yang organization-nya sudah terisi tidak diubah. Booking tidak diubah.
// Aman dijalankan berulang (idempotent).
//
//   node scripts/backfill-customer-organization.js

import { prisma } from "../lib/database.js";

async function main() {
  const customers = await prisma.customer.findMany({
    where: { organization: null, bookings: { some: {} } },
    select: { id: true },
  });

  let filled = 0;
  for (const c of customers) {
    const latest = await prisma.booking.findFirst({
      where: { customer_id: c.id, university_or_agency: { not: "" } },
      select: { university_or_agency: true },
      orderBy: { start_at: "desc" },
    });
    if (!latest) continue;
    await prisma.customer.update({
      where: { id: c.id },
      data: { organization: latest.university_or_agency },
    });
    filled++;
  }

  console.log(
    `Selesai: ${filled} dari ${customers.length} klien tanpa instansi diisi dari booking.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
