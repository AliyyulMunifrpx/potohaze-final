"use client";

// Taruh di components/compro/templates/kelabu-fx.jsx
// Efek mouse untuk template "kelabu": potret hero bergeser halus ikut kursor, tombol "magnet", kartu miring tipis
// dan kartu layanan yang menyala di sekitar kursor. Hanya mengisi variabel CSS, tanpa state React.
// Di layar sentuh atau saat animasi dimatikan, tidak aktif.

import { useEffect, useRef } from "react";

export default function KelabuFx() {
  const ref = useRef(null);

  useEffect(() => {
    const root = ref.current?.closest("main");
    const ok = window.matchMedia(
      "(pointer: fine) and (prefers-reduced-motion: no-preference)",
    ).matches;
    if (!root || !ok) return;

    let frame = 0;
    let magnet = null;
    let tilted = null;

    const release = (el) => {
      el?.style.removeProperty("--tx");
      el?.style.removeProperty("--ty");
      el?.style.removeProperty("--rx");
      el?.style.removeProperty("--ry");
    };

    const move = (e) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const target = e.target instanceof Element ? e.target : null;

        const stage = target?.closest("[data-stage]");
        if (stage) {
          const r = stage.getBoundingClientRect();
          stage.style.setProperty(
            "--mx",
            ((e.clientX - r.left) / r.width - 0.5).toFixed(3),
          );
          stage.style.setProperty(
            "--my",
            ((e.clientY - r.top) / r.height - 0.5).toFixed(3),
          );
        }

        const m = target?.closest("[data-magnet]") ?? null;
        if (m !== magnet) {
          release(magnet);
          magnet = m;
        }
        if (m) {
          const r = m.getBoundingClientRect();
          m.style.setProperty(
            "--tx",
            `${((e.clientX - r.left - r.width / 2) * 0.22).toFixed(1)}px`,
          );
          m.style.setProperty(
            "--ty",
            `${((e.clientY - r.top - r.height / 2) * 0.32).toFixed(1)}px`,
          );
        }

        const t = target?.closest("[data-tilt]") ?? null;
        if (t !== tilted) {
          release(tilted);
          tilted = t;
        }
        if (t) {
          const r = t.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width;
          const y = (e.clientY - r.top) / r.height;
          t.style.setProperty("--rx", `${((0.5 - y) * 7).toFixed(2)}deg`);
          t.style.setProperty("--ry", `${((x - 0.5) * 7).toFixed(2)}deg`);
          t.style.setProperty("--x", `${(x * 100).toFixed(1)}%`);
          t.style.setProperty("--y", `${(y * 100).toFixed(1)}%`);
        }
      });
    };

    const leave = () => {
      release(magnet);
      release(tilted);
      magnet = tilted = null;
      const stage = root.querySelector("[data-stage]");
      stage?.style.setProperty("--mx", "0");
      stage?.style.setProperty("--my", "0");
    };

    root.addEventListener("pointermove", move);
    root.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerleave", leave);
      leave();
    };
  }, []);

  return <span ref={ref} hidden />;
}
