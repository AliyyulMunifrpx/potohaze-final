"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import TableSection from "../../../components/table-section.jsx";
import MonthGrid from "../../../components/user/month-grid.jsx";
import DayEventsModal from "../../../components/user/day-events-modal.jsx";
import DayEventsPanel from "../../../components/user/day-events-panel.jsx";
import Button from "../../../components/button.jsx";
import notify from "../../../lib/notify.js";
import useIsDesktop from "../../../lib/use-is-desktop.js";
import { normalizeApiError } from "../../../lib/api/errors.js";
import {
  CALENDAR_TYPE_OPTIONS,
  dateKey,
  dayEndIso,
  dayStartIso,
  formatMonthYear,
  todayKey,
} from "../../../lib/format.js";
import { useCalendar } from "../../../features/user/calendar/hooks.js";
import { useMe } from "../../../features/auth/hooks.js";

/* ------------------------- Hitungan tanggal murni ------------------------- */
// Semua memakai kunci "YYYY-MM-DD" dan Date.UTC, jadi tidak bergantung
// pada zona waktu browser.

const pad = (n) => String(n).padStart(2, "0");

// "2026-12-02" + 3 -> "2026-12-05"
function addDays(key, amount) {
  const [y, m, d] = key.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + amount));
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

// "2026-12-02" -> { year: 2026, month: 11 }
function monthOf(key) {
  const [y, m] = key.split("-").map(Number);
  return { year: y, month: m - 1 };
}

function shiftMonth({ year, month }, delta) {
  const date = new Date(Date.UTC(year, month + delta, 1));
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() };
}

// Grid mulai Senin pada atau sebelum tanggal 1. Minimal 5 minggu; jadi 6
// hanya kalau bulannya memang butuh (supaya tidak ada tanggal yang terpotong).
function buildMonthGrid({ year, month }) {
  const firstWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay(); // 0 = Minggu
  const offset = (firstWeekday + 6) % 7; // Senin = 0
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const weeks = Math.max(5, Math.ceil((offset + daysInMonth) / 7));
  const start = addDays(`${year}-${pad(month + 1)}-01`, -offset);

  return Array.from({ length: weeks * 7 }, (_, i) => addDays(start, i));
}

// API mengembalikan daftar datar kejadian. Di sini dikelompokkan per tanggal
// di zona user, lalu per booking: sesi dan deadline dari booking yang sama
// di hari yang sama jadi satu task. Sesi beberapa hari masuk ke tiap harinya.
// Hasil: { "2026-12-12": [{ booking, events: [...] }, ...] }
function groupByDay(events, timeZone) {
  const byDay = {};

  for (const event of events) {
    const startKey = dateKey(event.start_at, timeZone);
    const endKey =
      event.type === "SESSION" && event.end_at
        ? dateKey(event.end_at, timeZone)
        : startKey;

    let key = startKey;
    for (let i = 0; key <= endKey && i < 62; i++) {
      const tasks = (byDay[key] ??= []);
      let task = tasks.find((t) => t.booking.id === event.booking.id);

      if (!task) {
        task = { booking: event.booking, events: [] };
        tasks.push(task);
      }
      task.events.push(event);

      key = addDays(key, 1);
    }
  }

  return byDay;
}

/* -------------------------------- Halaman -------------------------------- */

export default function CalendarPage() {
  const isDesktop = useIsDesktop();
  const { data: user } = useMe();
  const timeZone = user?.timezone ?? "Asia/Jakarta";
  const today = todayKey(timeZone);
  const currentMonth = monthOf(today);

  const [month, setMonth] = useState(() => monthOf(today));
  const [filters, setFilters] = useState({ type: "", cancelled: "" });
  // Hari yang dipilih. Layar besar: tampil sebagai modal. HP: tampil sebagai panel di bawah kalender.
  // `key` tetap terisi saat modal menutup supaya isinya tidak kosong di tengah animasi keluar.
  // `tick` naik tiap kali tanggal diklik, supaya mengetuk tanggal yang sama lagi di HP tetap men-scroll ke panel.
  const [modal, setModal] = useState({ open: false, key: null, tick: 0 });
  const panelRef = useRef(null);

  const selectDay = (key) =>
    setModal((m) => ({ open: true, key, tick: m.tick + 1 }));
  const closeDay = () => setModal((m) => ({ ...m, open: false }));

  const setFilter = (name) => (value) =>
    setFilters((prev) => ({ ...prev, [name]: value }));

  const days = useMemo(() => buildMonthGrid(month), [month]);
  const isCurrentMonth =
    month.year === currentMonth.year && month.month === currentMonth.month;

  const { data, isFetching, error, refetch } = useCalendar({
    from: dayStartIso(days[0], timeZone),
    to: dayEndIso(days[days.length - 1], timeZone),
    ...(filters.cancelled === "true" && { include_cancelled: true }),
  });

  useEffect(() => {
    if (!error) return;
    const apiError = normalizeApiError(error);
    notify.error(apiError.message);
  }, [error]);

  // HP: setelah tanggal dipilih, geser ke panel di bawah kalender dan pindahkan fokus ke sana.
  useEffect(() => {
    if (isDesktop || !modal.open) return;
    const el = panelRef.current;
    if (!el) return;
    const reduce = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    )?.matches;
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    el.focus({ preventScroll: true });
  }, [isDesktop, modal.open, modal.tick]);

  const tasksByDay = useMemo(
    () =>
      groupByDay(
        (data ?? []).filter((e) => !filters.type || e.type === filters.type),
        timeZone,
      ),
    [data, filters.type, timeZone],
  );

  return (
    <div className="flex min-h-full w-full flex-col gap-2 bg-surface">
      <TableSection
        filters={[
          {
            type: "select",
            name: "type",
            value: filters.type,
            onChange: setFilter("type"),
            placeholder: "Semua Jenis",
            options: CALENDAR_TYPE_OPTIONS,
          },
          {
            type: "select",
            name: "cancelled",
            value: filters.cancelled,
            onChange: setFilter("cancelled"),
            placeholder: "Tanpa yang dibatalkan",
            options: [{ value: "true", label: "Termasuk yang dibatalkan" }],
          },
        ]}
        actions={[
          {
            label: "Hari ini",
            onClick: () => {
              closeDay();
              setMonth(currentMonth);
            },
            disabled: isCurrentMonth,
          },
        ]}
        pager={{
          label: formatMonthYear(month.year, month.month),
          // pindah bulan = panel hari yang lama ikut ditutup
          onPrev: () => {
            closeDay();
            setMonth((m) => shiftMonth(m, -1));
          },
          onNext: () => {
            closeDay();
            setMonth((m) => shiftMonth(m, 1));
          },
        }}
      >
        {error && !data ? (
          <div className="flex flex-col items-center gap-4 py-10">
            <p className="text-secondary/70">
              Data kalender tidak bisa dimuat.
            </p>
            <div className="w-full max-w-xs">
              <Button
                type="button"
                label="Coba Lagi"
                disabled={isFetching}
                onClick={() => refetch()}
              />
            </div>
          </div>
        ) : (
          <MonthGrid
            days={days}
            today={today}
            tasksByDay={tasksByDay}
            onSelect={selectDay}
            className={isFetching ? "opacity-60 transition-opacity" : undefined}
          />
        )}
      </TableSection>

      {isDesktop ? (
        <DayEventsModal
          open={modal.open}
          onClose={closeDay}
          dayKey={modal.key}
          tasks={tasksByDay[modal.key] ?? []}
          timeZone={timeZone}
        />
      ) : (
        modal.open && (
          <DayEventsPanel
            panelRef={panelRef}
            dayKey={modal.key}
            tasks={tasksByDay[modal.key] ?? []}
            timeZone={timeZone}
            onClose={closeDay}
          />
        )
      )}
    </div>
  );
}
