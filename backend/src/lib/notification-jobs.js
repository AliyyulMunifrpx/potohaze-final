import { prisma } from "./database.js";
import { notifyMany } from "./notify.js";
import { getAccess } from "./plan-access.js";
import { canonicalTimeZone, localDate } from "./zoned-time.js";
import { fmtDate, fmtDateTime, fmtTime, rupiah } from "./notification-text.js";
import {
  NOTIFICATION_TYPES as T,
  OPEN_STATUSES,
  RECEIVABLE_STATUSES,
  DEFAULT_TIMEZONE,
  SESSION_LOOKAHEAD_HOURS,
  DEADLINE_LOOKAHEAD_HOURS,
  DEADLINE_OVERDUE_LOOKBACK_DAYS,
  PAYMENT_DUE_LOOKBACK_DAYS,
  DP_REMINDER_DAYS,
  PLAN_ENDING_DAYS,
  PLAN_EXPIRED_LOOKBACK_DAYS,
  RETENTION_READ_DAYS,
  RETENTION_ANY_DAYS,
  JOBS_INTERVAL_MS,
  JOBS_START_DELAY_MS,
} from "../config/notification.js";

// ---------------------------------------------------------------------------
// Notifikasi berbasis waktu (sesi besok, deadline, masa PRO, pembayaran). Tiap job memindai rentang waktu
// terbatas lintas user, menyusun notifikasi, dan menulisnya lewat notifyMany(). Idempoten karena dedupe_key:
// aman dijalankan tiap beberapa menit, dua kali bersamaan, atau di beberapa instance server (yang kedua
// hanya membuang tenaga). Hari "besok" / "hari ini" mengikuti zona waktu akun masing-masing.
// ---------------------------------------------------------------------------

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

const tzOf = (user) => canonicalTimeZone(user?.timezone) ?? DEFAULT_TIMEZONE;

// Selisih hari kalender (menurut zona) dari `now` ke `date`: 0 = hari ini, 1 = besok, -1 = kemarin.
function dayDiff(date, now, tz) {
  const a = localDate(now, tz);
  const b = localDate(date, tz);
  return Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / DAY_MS);
}

const dayWord = (diff) => (diff === 0 ? "hari ini" : "besok");
const userSel = { select: { timezone: true } };

// ---- sesi pemotretan: sekali per booking per jadwal, "besok" atau "hari ini" (yang berlaku saat pertama terdeteksi)
async function sessionReminders(db, now) {
  const rows = await db.booking.findMany({
    where: {
      status: { in: OPEN_STATUSES },
      start_at: { gte: now, lt: new Date(now.getTime() + SESSION_LOOKAHEAD_HOURS * HOUR_MS) },
      user: { is_active: true },
    },
    select: { id: true, name: true, location: true, start_at: true, user_id: true, user: userSel },
  });

  const out = [];
  for (const b of rows) {
    const tz = tzOf(b.user);
    const diff = dayDiff(b.start_at, now, tz);
    if (diff !== 0 && diff !== 1) continue;
    out.push({
      user_id: b.user_id,
      type: T.SESSION_REMINDER,
      // jadwal diubah = kunci berbeda = pengingat baru
      dedupe_key: `session:${b.id}:${b.start_at.getTime()}`,
      title: `Sesi ${dayWord(diff)}`,
      body: `${b.name} · ${fmtTime(b.start_at, tz)} · ${b.location}`,
      data: { booking_id: b.id, days_before: diff, start_at: b.start_at.toISOString() },
    });
  }
  return out;
}

// ---- deadline tahap workflow: hari ini / besok (belum lewat), dan terlewat (baru lewat, belum selesai)
async function deadlineReminders(db, now) {
  const bookingWhere = { status: { in: OPEN_STATUSES }, user: { is_active: true } };
  const select = {
    id: true,
    name: true,
    deadline: true,
    workflow: { select: { name: true } },
    booking: { select: { id: true, name: true, user_id: true, user: userSel } },
  };

  const [soon, overdue] = await Promise.all([
    db.workflowBooking.findMany({
      where: { finish_at: null, deadline: { gte: now, lt: new Date(now.getTime() + DEADLINE_LOOKAHEAD_HOURS * HOUR_MS) }, booking: bookingWhere },
      select,
    }),
    db.workflowBooking.findMany({
      where: { finish_at: null, deadline: { gte: new Date(now.getTime() - DEADLINE_OVERDUE_LOOKBACK_DAYS * DAY_MS), lt: now }, booking: bookingWhere },
      select,
    }),
  ]);

  const out = [];
  for (const w of soon) {
    const tz = tzOf(w.booking.user);
    const diff = dayDiff(w.deadline, now, tz);
    if (diff !== 0 && diff !== 1) continue;
    out.push({
      user_id: w.booking.user_id,
      type: T.DEADLINE_SOON,
      dedupe_key: `deadline:${w.id}:${w.deadline.getTime()}:soon`,
      title: `Deadline ${dayWord(diff)}`,
      body: `${w.name ?? w.workflow?.name} · ${w.booking.name} · ${fmtDateTime(w.deadline, tz)}`,
      data: { booking_id: w.booking.id, workflow_booking_id: w.id, deadline: w.deadline.toISOString(), days_before: diff },
    });
  }
  for (const w of overdue) {
    const tz = tzOf(w.booking.user);
    out.push({
      user_id: w.booking.user_id,
      type: T.DEADLINE_OVERDUE,
      dedupe_key: `deadline:${w.id}:${w.deadline.getTime()}:overdue`,
      title: "Deadline terlewat",
      body: `${w.name ?? w.workflow?.name} · ${w.booking.name} · seharusnya selesai ${fmtDateTime(w.deadline, tz)}`,
      data: { booking_id: w.booking.id, workflow_booking_id: w.id, deadline: w.deadline.toISOString() },
    });
  }
  return out;
}

// ---- masa trial / PRO: hampir habis (<= 3 hari, lalu <= 1 hari) dan sudah habis
async function planReminders(db, now) {
  const maxAhead = Math.max(...PLAN_ENDING_DAYS) * DAY_MS;
  const from = new Date(now.getTime() - PLAN_EXPIRED_LOOKBACK_DAYS * DAY_MS);
  const to = new Date(now.getTime() + maxAhead);
  const users = await db.user.findMany({
    where: {
      is_active: true,
      role: "USER",
      OR: [
        { plan: "TRIAL", trial_ends_at: { gte: from, lt: to } },
        { plan: "PRO", pro_ends_at: { gte: from, lt: to } },
      ],
    },
    select: { id: true, role: true, plan: true, trial_ends_at: true, pro_ends_at: true, timezone: true },
  });

  const thresholds = [...PLAN_ENDING_DAYS].sort((a, b) => a - b);
  const out = [];
  for (const u of users) {
    const access = getAccess(u, now);
    const ends = access.ends_at;
    if (!ends) continue;
    const label = u.plan === "TRIAL" ? "trial" : "PRO";
    const tz = tzOf(u);

    if (access.status === "TRIAL" || access.status === "ACTIVE") {
      // ambang terkecil yang sudah terlewati (kalau penjadwal sempat mati, hanya satu pengingat yang terbit)
      const left = ends.getTime() - now.getTime();
      const t = thresholds.find((d) => left <= d * DAY_MS);
      if (t === undefined) continue;
      out.push({
        user_id: u.id,
        type: T.PLAN_ENDING,
        dedupe_key: `plan_ending:${u.plan}:${ends.getTime()}:${t}`,
        title: `Masa ${label} segera berakhir`,
        body: `Berakhir ${fmtDateTime(ends, tz)}. Perpanjang supaya fitur PRO tetap bisa dipakai.`,
        data: { plan: u.plan, ends_at: ends.toISOString() },
      });
    } else if (access.status === "EXPIRED") {
      out.push({
        user_id: u.id,
        type: T.PLAN_EXPIRED,
        dedupe_key: `plan_expired:${u.plan}:${ends.getTime()}`,
        title: `Masa ${label} sudah berakhir`,
        body: `Berakhir ${fmtDateTime(ends, tz)}. Data yang sudah ada tetap aman; perpanjang untuk membuka batas akun free.`,
        data: { plan: u.plan, ends_at: ends.toISOString() },
      });
    }
  }
  return out;
}

// ---- pembayaran klien
async function paymentReminders(db, now) {
  const out = [];

  // (1) DP belum masuk, sesi dalam N hari. Booking berstatus PENDING_DP; kalau dp_amount sudah ditentukan, "belum
  // masuk" = pembayaran bertipe DP belum mencukupi; kalau belum ditentukan, = belum ada pembayaran sama sekali.
  const dpBookings = await db.booking.findMany({
    where: {
      status: "PENDING_DP",
      start_at: { gte: now, lt: new Date(now.getTime() + DP_REMINDER_DAYS * DAY_MS) },
      user: { is_active: true },
    },
    select: { id: true, name: true, start_at: true, dp_amount: true, user_id: true, user: userSel },
  });
  if (dpBookings.length) {
    const rows = await db.payment.groupBy({
      by: ["booking_id", "type"],
      where: { booking_id: { in: dpBookings.map((b) => b.id) } },
      _sum: { paid: true },
    });
    const dpPaid = new Map();
    const allPaid = new Map();
    for (const r of rows) {
      const v = r._sum.paid ?? 0;
      allPaid.set(r.booking_id, (allPaid.get(r.booking_id) ?? 0) + v);
      if (r.type === "DP") dpPaid.set(r.booking_id, v);
    }
    for (const b of dpBookings) {
      const paidDp = dpPaid.get(b.id) ?? 0;
      const unpaid = b.dp_amount !== null && b.dp_amount !== undefined ? paidDp < b.dp_amount : (allPaid.get(b.id) ?? 0) === 0;
      if (!unpaid) continue;
      const tz = tzOf(b.user);
      out.push({
        user_id: b.user_id,
        type: T.DP_UNPAID,
        dedupe_key: `dp_unpaid:${b.id}`,
        title: "DP belum masuk",
        body: `${b.name} · sesi ${fmtDateTime(b.start_at, tz)}${b.dp_amount != null ? ` · sisa DP ${rupiah(b.dp_amount - paidDp)}` : ""}`,
        data: { booking_id: b.id, start_at: b.start_at.toISOString() },
      });
    }
  }

  // (2) Sesi sudah lewat tapi belum lunas (baru lewat; yang lebih lama dari batas tidak diberi tahu lagi)
  const ended = await db.booking.findMany({
    where: {
      status: { in: RECEIVABLE_STATUSES },
      end_at: { gte: new Date(now.getTime() - PAYMENT_DUE_LOOKBACK_DAYS * DAY_MS), lt: now },
      user: { is_active: true },
    },
    select: { id: true, name: true, end_at: true, total_price: true, user_id: true, user: userSel },
  });
  if (ended.length) {
    const rows = await db.payment.groupBy({
      by: ["booking_id"],
      where: { booking_id: { in: ended.map((b) => b.id) } },
      _sum: { paid: true },
    });
    const paid = new Map(rows.map((r) => [r.booking_id, r._sum.paid ?? 0]));
    for (const b of ended) {
      const remaining = b.total_price - (paid.get(b.id) ?? 0);
      if (remaining <= 0) continue;
      const tz = tzOf(b.user);
      out.push({
        user_id: b.user_id,
        type: T.PAYMENT_DUE,
        dedupe_key: `payment_due:${b.id}`,
        title: "Booking belum lunas",
        body: `${b.name} · sesi ${fmtDate(b.end_at, tz)} · sisa ${rupiah(remaining)}`,
        data: { booking_id: b.id },
      });
    }
  }
  return out;
}

async function cleanup(db, now) {
  const { count } = await db.notification.deleteMany({
    where: {
      OR: [
        { read_at: { lt: new Date(now.getTime() - RETENTION_READ_DAYS * DAY_MS) } },
        { created_at: { lt: new Date(now.getTime() - RETENTION_ANY_DAYS * DAY_MS) } },
      ],
    },
  });
  return count;
}

const JOBS = {
  sessions: sessionReminders,
  deadlines: deadlineReminders,
  plans: planReminders,
  payments: paymentReminders,
};

/**
 * Jalankan semua job sekali. Satu job gagal tidak menghentikan yang lain.
 * Return { created: { sessions, deadlines, plans, payments }, deleted, errors: [{ job, error }] }.
 */
export async function runNotificationJobs(now = new Date(), { db = prisma } = {}) {
  const created = {};
  const errors = [];
  for (const [name, job] of Object.entries(JOBS)) {
    try {
      created[name] = await notifyMany(await job(db, now), { db, now });
    } catch (e) {
      created[name] = 0;
      errors.push({ job: name, error: e?.message ?? String(e) });
    }
  }
  let deleted = 0;
  try {
    deleted = await cleanup(db, now);
  } catch (e) {
    errors.push({ job: "cleanup", error: e?.message ?? String(e) });
  }
  return { created, deleted, errors };
}

/**
 * Jalankan job secara berkala di dalam proses server (server selalu hidup). Panggil sekali setelah app.listen().
 * Mengembalikan fungsi stop(). Dimatikan dengan env NOTIFICATION_JOBS=off (mis. kalau memakai cron eksternal
 * lewat scripts/run-notification-jobs.js). Tidak pernah tumpang tindih: kalau putaran sebelumnya belum selesai,
 * putaran berikutnya dilewati.
 */
export function startNotificationScheduler({
  intervalMs = JOBS_INTERVAL_MS,
  startDelayMs = JOBS_START_DELAY_MS,
  run = runNotificationJobs,
  log = console,
} = {}) {
  if (process.env.NOTIFICATION_JOBS === "off") return () => {};

  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      const r = await run(new Date());
      if (r?.errors?.length) log.error("[notification] job gagal:", r.errors);
    } catch (e) {
      log.error("[notification] penjadwal gagal:", e?.message);
    } finally {
      running = false;
    }
  };

  const first = setTimeout(tick, startDelayMs);
  const timer = setInterval(tick, intervalMs);
  first.unref?.();
  timer.unref?.();
  return () => {
    clearTimeout(first);
    clearInterval(timer);
  };
}
