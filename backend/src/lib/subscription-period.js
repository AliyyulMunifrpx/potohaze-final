const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Masa PRO baru setelah membeli `days` hari. Waktu dihitung dalam milidetik (UTC), jadi nggak ada pengaruh
 * zona waktu / DST dan jam-nya persis sama dengan waktu lunas.
 *
 *   - PRO aktif   : ditambah di belakang masa yang tersisa (pro_ends_at + days)
 *   - TRIAL aktif : ditambah di belakang sisa trial (trial_ends_at + days), sisa trial nggak hangus
 *   - lainnya (NONE, trial / PRO sudah habis): mulai dari `now`
 *   - PRO permanen (plan PRO, pro_ends_at null): return null = nggak ada yang diubah
 */
export function computeNextEnd(user, days, now = new Date()) {
  if (user.plan === "PRO" && user.pro_ends_at === null) return null;

  let current = null;
  if (user.plan === "PRO") current = user.pro_ends_at;
  else if (user.plan === "TRIAL") current = user.trial_ends_at;

  const base = current && current > now ? current : now;
  return new Date(base.getTime() + days * DAY_MS);
}
