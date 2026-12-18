import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { getCalendarValidation } from "../../validation/user/calendar-validation.js";

// Tampilan bulan = paling banyak 6 minggu (42 hari); 62 hari memberi ruang aman.
const MAX_RANGE_DAYS = 62;
const DAY_MS = 24 * 60 * 60 * 1000;

const TYPE_RANK = { SESSION: 0, BOOKING_DEADLINE: 1, WORKFLOW_DEADLINE: 2 };

const bookingSelect = {
  id: true,
  name: true,
  status: true,
  session_type: true,
  location: true,
};

const bookingInfo = (b) => ({
  id: b.id,
  name: b.name,
  status: b.status,
  session_type: b.session_type,
  location: b.location,
});

// Satu daftar kejadian (event) di rentang from..to:
//  - SESSION           : sesi foto, start_at..end_at (booking multi-hari muncul kalau beririsan)
//  - BOOKING_DEADLINE  : deadline akhir booking
//  - WORKFLOW_DEADLINE : deadline satu tahap (mis. editing)
// Pengelompokan per tanggal dilakukan frontend sesuai zona waktu user.
async function get(user, params) {
  const req = validate(getCalendarValidation, params);

  if (req.to.getTime() - req.from.getTime() > MAX_RANGE_DAYS * DAY_MS) {
    throw new ResponseError(400, "CALENDAR_RANGE_TOO_LARGE", {
      max_days: MAX_RANGE_DAYS,
    });
  }

  const statusFilter = req.include_cancelled
    ? {}
    : { status: { not: "CANCELLED" } };

  const [bookings, steps] = await Promise.all([
    prisma.booking.findMany({
      where: {
        user_id: user.id,
        ...statusFilter,
        OR: [
          { start_at: { lte: req.to }, end_at: { gte: req.from } },
          { deadline: { gte: req.from, lte: req.to } },
        ],
      },
      select: { ...bookingSelect, start_at: true, end_at: true, deadline: true },
    }),
    prisma.workflowBooking.findMany({
      where: {
        deadline: { gte: req.from, lte: req.to },
        booking: { user_id: user.id, ...statusFilter },
      },
      select: {
        id: true,
        name: true,
        order: true,
        workflow_id: true,
        deadline: true,
        finish_at: true,
        workflow: { select: { name: true } }, // null untuk tahap custom
        booking: { select: bookingSelect },
      },
    }),
  ]);

  const events = [];

  for (const b of bookings) {
    const done = b.status === "COMPLETED";

    if (b.start_at <= req.to && b.end_at >= req.from) {
      events.push({
        id: `session:${b.id}`,
        type: "SESSION",
        start_at: b.start_at,
        end_at: b.end_at,
        done,
        booking: bookingInfo(b),
        workflow: null,
      });
    }

    if (b.deadline >= req.from && b.deadline <= req.to) {
      events.push({
        id: `booking-deadline:${b.id}`,
        type: "BOOKING_DEADLINE",
        start_at: b.deadline,
        end_at: null,
        done,
        booking: bookingInfo(b),
        workflow: null,
      });
    }
  }

  for (const s of steps) {
    events.push({
      id: `workflow:${s.id}`,
      type: "WORKFLOW_DEADLINE",
      start_at: s.deadline,
      end_at: null,
      done: s.finish_at !== null, // sudah ditandai selesai
      booking: bookingInfo(s.booking),
      workflow: {
        id: s.workflow_id, // null = tahap custom (khusus satu booking)
        name: s.name ?? s.workflow?.name,
        workflow_booking_id: s.id,
        finish_at: s.finish_at,
      },
      _order: s.order,
    });
  }

  events.sort(
    (a, b) =>
      a.start_at - b.start_at ||
      TYPE_RANK[a.type] - TYPE_RANK[b.type] ||
      (a._order ?? 0) - (b._order ?? 0) ||
      a.id.localeCompare(b.id),
  );
  for (const e of events) delete e._order;

  return events;
}

export default {
  get,
};
