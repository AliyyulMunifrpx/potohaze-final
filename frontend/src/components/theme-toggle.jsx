"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { IoMoon, IoSunny, IoDesktop } from "react-icons/io5";

const OPTIONS = [
  { value: "light", label: "Mode terang", Icon: IoSunny },
  { value: "system", label: "Ikuti sistem", Icon: IoDesktop },
  { value: "dark", label: "Mode gelap", Icon: IoMoon },
];

const CELL = 40; // lebar 1 sel (w-10) dalam px
const EASE = "cubic-bezier(0.34, 1.4, 0.64, 1)"; // sedikit membal di ujung

export default function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const thumbRef = useRef(null);
  const prevIndex = useRef(null);

  useEffect(() => setMounted(true), []);

  const current = theme ?? "system";
  const index = Math.max(
    OPTIONS.findIndex((o) => o.value === current),
    0,
  );

  // Jalankan animasi geser setiap index berubah (kecuali render pertama)
  useEffect(() => {
    if (!mounted) return;
    const el = thumbRef.current;
    if (!el) return;

    const from = prevIndex.current;
    prevIndex.current = index;
    if (from === null || from === index) return;

    el.animate(
      [
        { transform: `translateX(${from * CELL}px)` },
        { transform: `translateX(${index * CELL}px)` },
      ],
      { duration: 550, easing: EASE },
    );
  }, [index, mounted]);

  if (!mounted) return <div className="h-10 w-[128px]" />;

  return (
    <div
      role="radiogroup"
      aria-label="Tema tampilan"
      className="relative isolate inline-flex items-center rounded-full bg-surface p-1 shadow-inner ring-1 ring-secondary/10"
    >
      {/* thumb: posisi akhir lewat style, perpindahannya dianimasikan via WAAPI */}
      <span
        ref={thumbRef}
        aria-hidden
        className="absolute left-1 top-1 -z-10 h-8 w-10 rounded-full bg-primary shadow-md ring-1 ring-secondary/10"
        style={{ transform: `translateX(${index * CELL}px)` }}
      />

      {OPTIONS.map(({ value, label, Icon }) => {
        const selected = current === value;

        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={label}
            title={label}
            onClick={() => setTheme(value)}
            className={`flex h-8 w-10 cursor-pointer items-center justify-center rounded-full outline-none focus-visible:ring-1 focus-visible:ring-accent ${
              selected
                ? "text-accent"
                : "text-secondary/50 hover:text-secondary"
            }`}
          >
            <Icon
              size={16}
              aria-hidden="true"
              className={selected ? "scale-110" : "scale-100"}
            />
          </button>
        );
      })}
    </div>
  );
}
