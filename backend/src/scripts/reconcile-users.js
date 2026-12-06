// Cek (dan benerin) selisih antara Supabase Auth dan tabel user di Postgres.
//   node scripts/reconcile-users.js          -> cuma laporan
//   node scripts/reconcile-users.js --fix    -> sinkronin email + bikin row yang hilang
import "dotenv/config";
import { supabase } from "../src/application/supabase.js";
import { prisma } from "../src/lib/database.js";
import { syncUser } from "../src/lib/sync-user.js";

const fix = process.argv.includes("--fix");

async function listAllAuthUsers() {
  const all = [];
  for (let page = 1; ; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage: 1000,
    });
    if (error) throw error;
    all.push(...data.users);
    if (data.users.length < 1000) break;
  }
  return all;
}

const authUsers = await listAllAuthUsers();
const dbUsers = await prisma.user.findMany();

const dbBySupabaseId = new Map(dbUsers.map((u) => [u.supabase_id, u]));
const authIds = new Set(authUsers.map((u) => u.id));

const emailMismatch = [];
const missingInDb = [];
const orphanInDb = dbUsers.filter((u) => !authIds.has(u.supabase_id));

for (const a of authUsers) {
  const row = dbBySupabaseId.get(a.id);
  if (!row) {
    // yang belum verifikasi sengaja belum dibuat row-nya
    if (a.email_confirmed_at) missingInDb.push(a);
  } else if (row.email !== a.email?.toLowerCase()) {
    emailMismatch.push({ row, auth: a });
  }
}

console.log(`Supabase: ${authUsers.length} akun | Postgres: ${dbUsers.length} row`);
console.log(`\nEmail beda (${emailMismatch.length}):`);
for (const m of emailMismatch) {
  console.log(`  ${m.row.id}  db=${m.row.email}  supabase=${m.auth.email}`);
}
console.log(`\nAda di Supabase (verified), nggak ada di Postgres (${missingInDb.length}):`);
for (const a of missingInDb) console.log(`  ${a.id}  ${a.email}`);
console.log(`\nAda di Postgres, nggak ada di Supabase (${orphanInDb.length}):`);
for (const u of orphanInDb) console.log(`  ${u.id}  ${u.email}  role=${u.role}`);

if (fix) {
  for (const a of [...missingInDb, ...emailMismatch.map((m) => m.auth)]) {
    await syncUser(a);
  }
  console.log("\n--fix: email disinkron & row yang hilang dibuat.");
  if (orphanInDb.length) {
    console.log("Orphan di Postgres nggak disentuh, cek manual (hapus / nonaktifkan).");
  }
} else if (emailMismatch.length || missingInDb.length) {
  console.log("\nJalanin lagi dengan --fix buat benerin.");
}

await prisma.$disconnect();
