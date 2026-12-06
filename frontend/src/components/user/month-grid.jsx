"use client";

import { twMerge } from "tailwind-merge";

const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

/*
  days: kunci tanggal "YYYY-MM-DD", kelipatan 7 (5 atau 6 minggu, mulai Senin)
  today: "YYYY-MM-DD"
  tasksByDay: { "2026-12-13": [task, ...] }  (satu task = satu booking)
  onSelect(dayKey): dipanggil saat kotak yang punya tugas diklik

  Bulan yang sedang dilihat dibaca dari `days` sendiri, tidak perlu prop lain.
*/
export default function MonthGrid({
  days = [],
  today,
  tasksByDay = {},
  onSelect,
  className = "",
}) {
  // Grid mulai paling banyak 6 hari sebelum tanggal 1, jadi tanggal ke-15
  // grid (days[14]) pasti jatuh di bulan yang sedang dilihat. "2026-12"
  const monthPrefix = days[14]?.slice(0, 7) ?? "";

  return (
    <div className={twMerge("flex flex-col", className)}>
      <div className="grid grid-cols-7 pb-1 text-center text-xs text-secondary/60">
        {WEEKDAYS.map((name) => (
          <div key={name} className="py-1">
            {name}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 border border-secondary/10">
        {days.map((key, index) => {
          const count = tasksByDay[key]?.length ?? 0;
          const isToday = key === today;
          const inMonth = key.startsWith(monthPrefix);

          // Hari ini diblok accent. Sisanya selang-seling seperti papan catur
          // (7 kolom ganjil, jadi paritas indeks otomatis bergantian tiap baris).
          const tone = isToday
            ? "bg-accent text-primary"
            : index % 2 === 0
              ? "bg-primary"
              : "bg-surface";

          const boxClass = twMerge(
            "flex min-h-14 flex-col items-start gap-1 p-1.5 text-left sm:p-2 lg:min-h-20",
            tone,
          );

          const content = (
            <>
              <span
                className={`text-sm font-medium ${
                  isToday
                    ? ""
                    : inMonth
                      ? "text-secondary"
                      : "text-secondary/30"
                }`}
              >
                {Number(key.slice(8))}
              </span>
              {count > 0 && (
                <span
                  className={`max-w-full truncate rounded-full px-2 py-0.5 text-[10px] font-medium leading-4 sm:text-xs ${
                    isToday
                      ? "bg-primary text-accent"
                      : "bg-accent text-primary"
                  }`}
                >
                  {count} info
                </span>
              )}
            </>
          );

          if (count === 0) {
            return (
              <div key={key} className={boxClass}>
                {content}
              </div>
            );
          }

          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelect?.(key)}
              aria-label={`${Number(key.slice(8))}, ${count} tugas`}
              className={twMerge(
                boxClass,
                "cursor-pointer transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
              )}
            >
              {content}
            </button>
          );
        })}
      </div>
    </div>
  );
}
