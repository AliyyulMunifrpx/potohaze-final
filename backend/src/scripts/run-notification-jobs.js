// Jalankan semua job notifikasi berbasis waktu sekali (untuk cron eksternal, atau uji manual):
//
//   node scripts/run-notification-jobs.js
//
// Aman dijalankan kapan saja dan berkali-kali (idempoten).
import { prisma } from "../src/lib/database.js";
import { runNotificationJobs } from "../src/lib/notification-jobs.js";

const result = await runNotificationJobs();
console.log(JSON.stringify(result, null, 2));
await prisma.$disconnect();
process.exit(result.errors.length ? 1 : 0);
