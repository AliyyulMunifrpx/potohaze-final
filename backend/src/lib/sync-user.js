import { prisma } from "./database.js";
import { ResponseError } from "../error/response-error.js";

export const userSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  is_active: true,
  business_name: true,
  created_at: true,
  plan: true,
  trial_ends_at: true,
  pro_ends_at: true,
  timezone: true, // kalau belum
  avatar_url: true,
};

/**
 * Pastikan row di Postgres cocok dengan akun di Supabase (source of truth).
 * - belum ada row  -> dibuat (role USER, plan NONE, nama dari metadata signup)
 * - email beda     -> email di Postgres ikut Supabase
 */
export async function syncUser(authUser) {
  const email = authUser.email?.toLowerCase();
  if (!email) throw new ResponseError(400, "EMAIL_MISSING");

  let user = await prisma.user.findUnique({
    where: { supabase_id: authUser.id },
    select: userSelect,
  });

  if (!user) {
    const meta = authUser.user_metadata ?? {};
    return prisma.user.upsert({
      where: { supabase_id: authUser.id },
      update: {},
      create: {
        supabase_id: authUser.id,
        email,
        name: String(meta.name || meta.full_name || email.split("@")[0]).slice(
          0,
          100,
        ),
        business_name: meta.business_name
          ? String(meta.business_name).slice(0, 100)
          : null,
      },
      select: userSelect,
    });
  }

  if (user.email !== email) {
    user = await prisma.user.update({
      where: { id: user.id },
      data: { email },
      select: userSelect,
    });
  }

  return user;
}
