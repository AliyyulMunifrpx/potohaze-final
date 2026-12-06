// Rekonsiliasi manual: tanya Midtrans status semua order yang masih PENDING / FAILED dalam N hari terakhir
// dan terapkan hasilnya (idempoten, aman dijalankan berkali-kali). Jalankan setelah server mati / deploy yang
// lama, atau kalau URL notifikasi Midtrans sempat salah:
//
//   node scripts/reconcile-subscription-orders.js        (7 hari terakhir)
//   node scripts/reconcile-subscription-orders.js 30     (30 hari terakhir)
import { prisma } from "../src/lib/database.js";
import { syncOrder } from "../src/lib/subscription-order-sync.js";

const days = Number(process.argv[2] ?? 7);
if (!Number.isFinite(days) || days <= 0) {
  console.error("Argumen harus angka hari > 0");
  process.exit(1);
}

const orders = await prisma.subscription_order.findMany({
  where: { status: { in: ["PENDING", "FAILED"] }, created_at: { gt: new Date(Date.now() - days * 86_400_000) } },
  select: { id: true, status: true },
  orderBy: { created_at: "asc" },
});

console.log(`${orders.length} order dicek (${days} hari terakhir)`);
const tally = {};
for (const { id, status } of orders) {
  try {
    const fresh = await syncOrder(id);
    const key = `${status} -> ${fresh.status}`;
    tally[key] = (tally[key] ?? 0) + 1;
    if (fresh.status !== status) console.log(id, key);
  } catch (e) {
    tally.ERROR = (tally.ERROR ?? 0) + 1;
    console.error(id, "GAGAL:", e.message);
  }
}
console.log(tally);
await prisma.$disconnect();
