"use client";

import { twMerge } from "tailwind-merge";

const TABS = [
  ["props", "Properti"],
  ["layers", "Layer"],
  ["template", "Template"],
];

// Desktop (lg): sidebar kanan selalu terbuka.
// HP: bilah tab di bawah (selalu tampil), isinya laci yang menimpa kanvas.
export default function CollageSidePanel({
  tab,
  onTab,
  open,
  onToggle,
  badge = {}, // { template: 2 } -> angka kecil di tab
  children,
}) {
  const pick = (key) => {
    if (key === tab)
      onToggle(); // ketuk tab aktif = buka/tutup
    else {
      onTab(key);
      if (!open) onToggle();
    }
  };
  const title = TABS.find(([k]) => k === tab)?.[1];

  return (
    <aside className="relative flex shrink-0 flex-col border-t border-secondary/20 bg-surface lg:w-[22rem] lg:border-l lg:border-t-0">
      {/* bilah tab */}
      <div className="flex shrink-0 items-center lg:border-b lg:border-secondary/20">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => pick(key)}
            className={twMerge(
              "flex-1 cursor-pointer px-2 py-3 text-sm text-secondary/60",
              tab === key &&
                open &&
                "border-b-2 border-accent font-semibold text-secondary lg:border-b-2",
              tab === key &&
                "lg:border-b-2 lg:border-accent lg:font-semibold lg:text-secondary",
            )}
          >
            {label}
            {badge[key] ? (
              <span className="ml-1 rounded-full bg-destructive px-1.5 text-xs text-white">
                {badge[key]}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {/* isi: HP = laci di atas bilah tab (menimpa kanvas), desktop = bagian sidebar */}
      <div
        className={twMerge(
          "absolute inset-x-0 bottom-full z-20 flex h-[50dvh] max-h-[60vh] flex-col",
          "rounded-t-2xl border-t border-secondary/20 bg-surface shadow-[0_-8px_24px_rgba(0,0,0,0.18)]",
          "transition-[transform,visibility] duration-200",
          open
            ? "visible translate-y-0"
            : "pointer-events-none invisible translate-y-[calc(100%+3.5rem)]",
          "lg:pointer-events-auto lg:visible lg:static lg:h-auto lg:max-h-none lg:min-h-0 lg:flex-1",
          "lg:translate-y-0 lg:rounded-none lg:border-t-0 lg:shadow-none",
        )}
      >
        <div className="flex shrink-0 items-center justify-between px-4 py-2 lg:hidden">
          <span className="text-sm font-semibold text-secondary">{title}</span>
          <button
            type="button"
            onClick={onToggle}
            className="cursor-pointer px-2 py-1 text-sm text-secondary"
          >
            Tutup ✕
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </div>
    </aside>
  );
}
