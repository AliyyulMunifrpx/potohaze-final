"use client";

// Taruh sebagai components/user/day-events-content.jsx
// Isi daftar tugas satu hari (dipindah dari day-events-modal.jsx, tampilannya sama persis).
// Dipakai dua tempat: DayEventsModal (layar besar) dan DayEventsPanel (di bawah kalender, HP).
//
// tasks: [{ booking, events: [event, ...] }]
// Satu task = satu booking di hari itu; sesi dan deadline-nya jadi baris tag.

import Link from "next/link.js";
import UniversalTag from "./../tag";

import {
  dateKey,
  formatBookingStatus,
  formatCalendarType,
  formatDate,
  formatTime,
  formatTimeRange,
} from "../../lib/format.js";

// "Deadline Editing" untuk tahap workflow, selain itu nama jenisnya
function eventTitle(event) {
  return event.type === "WORKFLOW_DEADLINE" && event.workflow?.name
    ? `Deadline ${event.workflow.name}`
    : formatCalendarType(event.type);
}

function eventTime(event, timeZone) {
  // Deadline: satu jam saja
  if (event.type !== "SESSION" || !event.end_at) {
    return formatTime(event.start_at, timeZone);
  }

  // Sesi satu hari: "08.00–10.00"
  if (dateKey(event.start_at, timeZone) === dateKey(event.end_at, timeZone)) {
    return formatTimeRange(event.start_at, event.end_at, timeZone);
  }

  // Sesi beberapa hari: tampilkan tanggal di kedua ujung
  return `${formatDate(event.start_at, timeZone)} ${formatTime(event.start_at, timeZone)} – ${formatDate(event.end_at, timeZone)} ${formatTime(event.end_at, timeZone)}`;
}

export default function DayEventsContent({ tasks = [], timeZone }) {
  return (
    <>
      <p className="pb-3 text-sm text-secondary/60">{tasks.length} info</p>

      {tasks.length === 0 && (
        <p className="py-4 text-center text-sm text-secondary/60">
          Tidak ada jadwal di tanggal ini.
        </p>
      )}

      <ul className="flex flex-col gap-2">
        {tasks.map(({ booking, events }) => (
          <li key={booking.id}>
            <Link
              href={`/booking?booking=${booking.id}`}
              className="flex flex-col gap-2 rounded-xl border border-secondary/15 p-3 transition-colors hover:bg-secondary/5"
            >
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">
                    {booking.name} · {booking.session_type}
                  </span>
                  {booking.status === "CANCELLED" && (
                    <span className="shrink-0 rounded-full border border-secondary/30 px-3 py-1 text-xs">
                      {formatBookingStatus(booking.status)}
                    </span>
                  )}
                </div>
                <span className="text-xs text-secondary/60">
                  {booking.location}
                </span>
              </div>

              <ul className="flex flex-col gap-1.5">
                {events.map((event) => (
                  <li
                    key={event.id}
                    className="flex items-center justify-between gap-2"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          event.type === "SESSION"
                            ? "bg-secondary/10 text-secondary"
                            : "bg-accent text-primary"
                        }`}
                      >
                        {eventTitle(event)}
                      </span>
                      <span className="text-sm text-secondary/70">
                        {eventTime(event, timeZone)}
                      </span>
                    </div>

                    {event.done && (
                      <UniversalTag
                        success
                        className="shrink-0 text-xs text-secondary/60"
                      >
                        Selesai
                      </UniversalTag>
                    )}
                  </li>
                ))}
              </ul>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
