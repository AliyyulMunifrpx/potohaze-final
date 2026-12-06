// Jalanin: SUPER_ADMIN_EMAIL=you@mail.com SUPER_ADMIN_PASSWORD=xxxx node scripts/create-super-admin.js
import "dotenv/config";
import { supabase } from "../src/application/supabase.js";
import { prisma } from "../src/lib/database.js";

const email = process.env.SUPER_ADMIN_EMAIL?.toLowerCase();
const password = process.env.SUPER_ADMIN_PASSWORD;
const name = process.env.SUPER_ADMIN_NAME || "Super Admin";

if (!email || !password) {
  console.error("Set SUPER_ADMIN_EMAIL dan SUPER_ADMIN_PASSWORD dulu");
  process.exit(1);
}

let supabaseId;
const { data, error } = await supabase.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
});

if (error) {
  // kalau udah ada di Supabase, cari id-nya lalu tinggal promote
  const { data: list } = await supabase.auth.admin.listUsers({ perPage: 1000 });
  const existing = list?.users.find((u) => u.email === email);
  if (!existing) {
    console.error("Gagal bikin user:", error.message);
    process.exit(1);
  }
  supabaseId = existing.id;
} else {
  supabaseId = data.user.id;
}

const user = await prisma.user.upsert({
  where: { supabase_id: supabaseId },
  update: { role: "SUPER_ADMIN" },
  create: { name, email, supabase_id: supabaseId, role: "SUPER_ADMIN" },
});

console.log("Super admin siap:", user.email);
await prisma.$disconnect();
