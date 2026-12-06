import { prisma } from "../../lib/database.js";

async function getStats() {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const base = { role: "USER" };

  const [total, active, newUsers, activeUsers] = await prisma.$transaction([
    prisma.user.count({ where: base }),
    prisma.user.count({ where: { ...base, is_active: true } }),
    prisma.user.count({ where: { ...base, created_at: { gte: since } } }),
    prisma.user.count({ where: { ...base, last_login_at: { gte: since } } }),
  ]);

  return {
    total_users: total,
    active_users: active,
    inactive_users: total - active,
    new_last_30_days: newUsers,
    logged_in_last_30_days: activeUsers,
  };
}

export default { getStats };
