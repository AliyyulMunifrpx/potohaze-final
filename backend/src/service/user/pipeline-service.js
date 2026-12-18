import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { localDate, formatLocalDate } from "../../lib/zoned-time.js";
import { userTimeZone } from "../../lib/user-timezone.js";
import { PIPELINE_STATUSES, FINISHED_WINDOW_DAYS, FINISHED_LIMIT } from "../../config/pipeline.js";
import { lockBooking, syncBookingsCompletion } from "../../lib/booking-completion.js";
import { getPipelineValidation, moveBookingValidation } from "../../validation/user/pipeline-validation.js";
import { byStepOrder, stepName } from "../../lib/workflow-steps.js";

const DAY_MS = 24 * 60 * 60 * 1000;

// Nomor hari kalender (menurut zona user) supaya selisih hari tidak terpengaruh jam.
const dayNumber = (date, tz) => {
  const { y, m, d } = localDate(date, tz);
  return Date.UTC(y, m - 1, d) / DAY_MS;
};

// days_left: 0 = deadline hari ini, 2 = 2 hari lagi, -3 = terlambat 3 hari. null = deadline tahap belum diisi.
function due(deadline, tz, todayNum) {
  if (!deadline) return { deadline: null, days_left: null, is_overdue: false };
  const days_left = dayNumber(deadline, tz) - todayNum;
  return { deadline, days_left, is_overdue: days_left < 0 };
}

// Urutan tahap di booking itu sendiri (template + tahap custom), bukan urutan template.
const byOrder = byStepOrder;

// Tahap booking saat ini = tahap pertama (urut di booking itu) yang belum selesai.
// Semua selesai -> null. Aturan yang sama dipakai halaman tracking publik (status IN_PROGRESS).
const currentOf = (rows) => rows.find((r) => !r.finish_at) ?? null;

// ----------------------------------------------------------------------------- GET

async function get(user, params, now = new Date()) {
  const req = validate(getPipelineValidation, params);
  const tz = userTimeZone(user, req.tz);
  const todayNum = dayNumber(now, tz);

  const since = new Date(now.getTime() - FINISHED_WINDOW_DAYS * DAY_MS);

  const [workflows, rows, finishedRows, finishedTotal] = await Promise.all([
    prisma.workflow.findMany({
      where: { user_id: user.id },
      select: { id: true, name: true, order: true },
      orderBy: { order: "asc" },
    }),
    prisma.workflowBooking.findMany({
      where: { booking: { user_id: user.id, status: { in: PIPELINE_STATUSES } } },
      select: {
        id: true,
        booking_id: true,
        name: true,
        order: true,
        workflow_id: true,
        deadline: true,
        finish_at: true,
        workflow: { select: { name: true } },
        booking: { select: { name: true } },
      },
    }),
    // kolom "Selesai": booking COMPLETED yang ada tahap selesai dalam N hari terakhir. Waktu selesai booking =
    // finish_at terbesar dari tahapnya, dan itu selalu ikut terambil di sini (>= since), jadi nggak perlu menarik semua tahap.
    prisma.workflowBooking.findMany({
      where: { finish_at: { gte: since }, booking: { user_id: user.id, status: "COMPLETED" } },
      select: { booking_id: true, finish_at: true, booking: { select: { name: true } } },
    }),
    prisma.booking.count({ where: { user_id: user.id, status: "COMPLETED" } }),
  ]);

  const perBooking = new Map();
  for (const r of rows) {
    if (!perBooking.has(r.booking_id)) perBooking.set(r.booking_id, []);
    perBooking.get(r.booking_id).push(r);
  }

  const cards = new Map(workflows.map((w) => [w.id, []]));
  const customCards = []; // booking yang tahap berjalannya adalah tahap custom (nggak punya kolom sendiri)
  for (const [bookingId, list] of perBooking) {
    const current = currentOf([...list].sort(byOrder));
    if (!current) continue; // semua tahap selesai: bukan kartu di kolom tahap (jadi COMPLETED, tampil di "Selesai")
    const card = {
      booking_id: bookingId,
      workflow_booking_id: current.id,
      name: current.booking.name,
      step_name: stepName(current), // nama tahap di booking ini (bisa beda dari nama kolom kalau diganti nama / custom)
      ...due(current.deadline, tz, todayNum),
    };
    if (current.workflow_id === null) customCards.push(card);
    else cards.get(current.workflow_id)?.push(card);
  }

  // deadline paling dekat di atas; yang belum punya deadline di bawah
  const cmp = (a, b) => {
    if (a.deadline && b.deadline) return a.deadline - b.deadline || a.booking_id.localeCompare(b.booking_id);
    if (a.deadline) return -1;
    if (b.deadline) return 1;
    return a.booking_id.localeCompare(b.booking_id);
  };

  const latest = new Map();
  for (const r of finishedRows) {
    const cur = latest.get(r.booking_id);
    if (!cur || r.finish_at > cur.finished_at) latest.set(r.booking_id, { booking_id: r.booking_id, name: r.booking.name, finished_at: r.finish_at });
  }
  const finishedCards = [...latest.values()]
    .sort((a, b) => b.finished_at - a.finished_at || a.booking_id.localeCompare(b.booking_id))
    .slice(0, FINISHED_LIMIT);

  return {
    timezone: tz,
    today: formatLocalDate(localDate(now, tz)),
    columns: workflows.map((w) => {
      const bookings = cards.get(w.id).sort(cmp);
      return { workflow: w, count: bookings.length, bookings };
    }),
    // kolom "Tahap khusus": booking yang sedang di tahap custom. Bukan tujuan drag & drop; `step_name` = nama tahapnya.
    custom: { count: customCards.length, bookings: customCards.sort(cmp) },
    finished: { count: finishedTotal, bookings: finishedCards },
  };
}

// ----------------------------------------------------------------------------- MOVE

// Pindah booking ke tahap lain (drag & drop), boleh loncat / mundur. Status tahap diturunkan dari finish_at:
//   maju   (tujuan setelah tahap sekarang): tahap sebelum tujuan yang belum selesai ditandai selesai (finish_at = sekarang),
//                                           tahap tujuan dibuka kembali (finish_at = null), tahap sesudahnya dibiarkan
//   mundur (tujuan sebelum tahap sekarang, atau booking sudah selesai semua):
//                                           tahap tujuan dan semua tahap sesudahnya dibuka kembali (finish_at = null)
//   workflow_id null: semua tahap yang belum selesai ditandai selesai
async function move(user, params, now = new Date()) {
  const req = validate(moveBookingValidation, params);
  const tz = userTimeZone(user, req.tz);
  const todayNum = dayNumber(now, tz);

  const booking = await prisma.booking.findFirst({
    where: { id: req.id, user_id: user.id },
    select: { id: true, name: true, status: true },
  });
  if (!booking) throw new ResponseError(404, "BOOKING_NOT_FOUND");
  if (booking.status === "CANCELLED") throw new ResponseError(409, "BOOKING_CANCELLED");

  let target = null;
  if (req.workflow_id !== null) {
    target = await prisma.workflow.findFirst({
      where: { id: req.workflow_id, user_id: user.id },
      select: { id: true },
    });
    if (!target) throw new ResponseError(404, "WORKFLOW_NOT_FOUND");
  }

  return prisma.$transaction(async (tx) => {
    // kunci booking dulu, lalu cek ulang statusnya (bisa berubah sejak dibaca di atas)
    await lockBooking(tx, booking.id);
    const fresh = await tx.booking.findUnique({ where: { id: booking.id }, select: { status: true } });
    if (!fresh) throw new ResponseError(404, "BOOKING_NOT_FOUND");
    if (fresh.status === "CANCELLED") throw new ResponseError(409, "BOOKING_CANCELLED");

    const rows = (
      await tx.workflowBooking.findMany({
        where: { booking_id: booking.id },
        select: {
          id: true,
          name: true,
          order: true,
          workflow_id: true,
          deadline: true,
          finish_at: true,
          workflow: { select: { id: true, name: true, order: true } },
        },
      })
    ).sort(byOrder);

    const before = currentOf(rows);
    const finishIds = [];
    const reopenIds = [];

    if (target === null) {
      for (const r of rows) if (!r.finish_at) finishIds.push(r.id);
    } else {
      // booking ini bisa nggak punya tahap itu (dihapus dari booking ini saja): bukan error server, FE tampilkan
      // "booking ini tidak memiliki tahap ini"
      const ti = rows.findIndex((r) => r.workflow_id === target.id);
      if (ti === -1) throw new ResponseError(409, "STEP_NOT_IN_BOOKING");
      const t = rows[ti];
      const bi = before ? rows.indexOf(before) : -1;

      if (before && before.id === t.id) {
        // sudah di tahap itu
      } else if (!before || ti < bi) {
        for (const r of rows.slice(ti)) if (r.finish_at) reopenIds.push(r.id);
      } else {
        for (const r of rows.slice(0, ti)) if (!r.finish_at) finishIds.push(r.id);
        if (t.finish_at) reopenIds.push(t.id);
      }
    }

    if (finishIds.length) {
      await tx.workflowBooking.updateMany({ where: { id: { in: finishIds }, booking_id: booking.id }, data: { finish_at: now } });
    }
    if (reopenIds.length) {
      await tx.workflowBooking.updateMany({ where: { id: { in: reopenIds }, booking_id: booking.id }, data: { finish_at: null } });
    }

    // status booking mengikuti tahap: semua selesai -> COMPLETED, tahap dibuka lagi pada booking COMPLETED -> CONFIRMED
    await syncBookingsCompletion(tx, [booking.id]);
    const { status: bookingStatus } = await tx.booking.findUnique({ where: { id: booking.id }, select: { status: true } });

    // keadaan baru dihitung di memori (sama dengan yang tersimpan)
    const after = rows.map((r) => ({
      ...r,
      finish_at: finishIds.includes(r.id) ? now : reopenIds.includes(r.id) ? null : r.finish_at,
    }));
    const current = currentOf(after);

    return {
      moved: finishIds.length + reopenIds.length > 0,
      booking_status: bookingStatus,
      // waktu selesai (kartu di kolom "Selesai"); null kalau booking masih punya tahap yang berjalan
      finished_at: current ? null : after.reduce((m, r) => (r.finish_at && (!m || r.finish_at > m) ? r.finish_at : m), null),
      workflow: current ? current.workflow : null, // null kalau selesai semua atau tahap berjalannya custom
      step: current ? { id: current.id, name: stepName(current), is_custom: current.workflow_id === null } : null,
      card: {
        booking_id: booking.id,
        workflow_booking_id: current ? current.id : null,
        name: booking.name,
        step_name: current ? stepName(current) : null,
        ...due(current ? current.deadline : null, tz, todayNum),
      },
    };
  });
}

export default { get, move };
