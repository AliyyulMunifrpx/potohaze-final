"use client";

import { useEffect, useRef } from "react";
import { useAnimation } from "./animation-providers.jsx";

const AMPLITUDO = 24; // geser maksimum (px) untuk layer dengan speed 1
const HALUS = 0.08; // makin kecil makin pelan/mulus mengikuti kursor
const SPEED_GRID = 0.1;

export default function ParallaxPointer() {
  const ref = useRef(null);
  const { enabled } = useAnimation();

  useEffect(() => {
    if (!enabled) return;

    const section = ref.current.parentElement;
    const grid = section.querySelector(':scope > [aria-hidden="true"]');
    const layers = [
      [grid, SPEED_GRID],
      ...[...section.querySelectorAll("[data-speed]")].map((el) => [
        el,
        Number(el.dataset.speed),
      ]),
    ];
    const target = { x: 0, y: 0 };
    const now = { x: 0, y: 0 };
    let frame = null;

    const tick = () => {
      frame = null;
      now.x += (target.x - now.x) * HALUS;
      now.y += (target.y - now.y) * HALUS;
      layers.forEach(([el, speed]) => {
        if (el)
          el.style.transform = `translate3d(${-now.x * AMPLITUDO * speed}px, ${-now.y * AMPLITUDO * speed}px, 0)`;
      });
      // berhenti kalau sudah hampir sampai, nyalakan lagi saat kursor gerak
      if (Math.abs(target.x - now.x) + Math.abs(target.y - now.y) > 0.001) {
        frame = requestAnimationFrame(tick);
      }
    };
    const jalan = () => {
      if (frame === null) frame = requestAnimationFrame(tick);
    };

    const onMove = (e) => {
      // -1 (kiri/atas) sampai 1 (kanan/bawah), 0 = tengah layar
      target.x = (e.clientX / window.innerWidth) * 2 - 1;
      target.y = (e.clientY / window.innerHeight) * 2 - 1;
      jalan();
    };
    const onLeave = () => {
      target.x = 0;
      target.y = 0;
      jalan();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(frame);
      layers.forEach(([el]) => el && (el.style.transform = ""));
    };
  }, [enabled]);

  return <span ref={ref} hidden />;
}
