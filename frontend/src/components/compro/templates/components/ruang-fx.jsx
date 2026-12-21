"use client";

// Taruh di components/compro/templates/ruang-fx.jsx
// Efek untuk template "ruang": menyimpan pilihan mode terang/gelap pengunjung di browser (localStorage, kunci "ruang-mode"), foto hero bergeser halus ikut kursor, tombol "magnet", kartu miring tipis,
// dan tombol panah kiri/kanan untuk deretan kartu (atribut data-slide="prev|next" di dalam elemen data-slider).
// Hanya mengisi variabel CSS dan menggulir daftar, tanpa state React.
// Efek mouse tidak aktif di layar sentuh atau saat animasi dimatikan; tombol panah tetap jalan.

import { useEffect, useRef } from "react";

export default function RuangFx() {
  const ref = useRef(null);

  useEffect(() => {
    const root = ref.current?.closest("main");
    if (!root) return;

    const click = (e) => {
      const btn =
        e.target instanceof Element ? e.target.closest("[data-slide]") : null;
      const track = btn
        ?.closest("[data-slider]")
        ?.querySelector("[data-track]");
      if (!btn || !track) return;
      const step =
        (track.firstElementChild?.getBoundingClientRect().width ?? 280) + 16;
      track.scrollBy({
        left: btn.dataset.slide === "prev" ? -step : step,
        behavior: "smooth",
      });
    };
    root.addEventListener("click", click);

    // ingat pilihan mode pengunjung; saklarnya sendiri jalan murni CSS (checkbox #rg-mode)
    const sw = root.querySelector("#rg-mode");
    const save = () => {
      try {
        localStorage.setItem("ruang-mode", sw.checked ? "gelap" : "terang");
      } catch {}
    };
    if (sw) {
      try {
        const saved = localStorage.getItem("ruang-mode");
        if (saved === "gelap" || saved === "terang")
          sw.checked = saved === "gelap";
      } catch {}
      sw.addEventListener("change", save);
    }

    const fine = window.matchMedia(
      "(pointer: fine) and (prefers-reduced-motion: no-preference)",
    ).matches;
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
          t.style.setProperty("--rx", `${((0.5 - y) * 6).toFixed(2)}deg`);
          t.style.setProperty("--ry", `${((x - 0.5) * 6).toFixed(2)}deg`);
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

    if (fine) {
      root.addEventListener("pointermove", move);
      root.addEventListener("pointerleave", leave);
    }
    return () => {
      cancelAnimationFrame(frame);
      root.removeEventListener("click", click);
      sw?.removeEventListener("change", save);
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerleave", leave);
      leave();
    };
  }, []);

  return <span ref={ref} hidden />;
}
