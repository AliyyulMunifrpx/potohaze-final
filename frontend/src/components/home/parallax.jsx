"use client";

import { useEffect, useRef } from "react";
import { useAnimation } from "./animation-providers.jsx";

export default function Parallax() {
  const ref = useRef(null);
  const { enabled } = useAnimation();

  useEffect(() => {
    if (!enabled) return;

    const section = ref.current.parentElement;
    const grid = section.querySelector(':scope > [aria-hidden="true"]');
    const layers = [
      [grid, 0.4], // paling belakang, paling lambat
      ...[...section.querySelectorAll("[data-speed]")].map((el) => [
        el,
        Number(el.dataset.speed),
      ]),
    ];
    let frame = null;

    const update = () => {
      frame = null;
      // 0 = bagian atas section pas di atas layar
      const top = section.getBoundingClientRect().top;
      const y = Math.max(
        -window.innerHeight,
        Math.min(-top, section.offsetHeight),
      );
      layers.forEach(([el, speed]) => {
        if (el) el.style.transform = `translate3d(0, ${y * speed}px, 0)`;
      });
    };
    const onScroll = () => {
      if (frame === null) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
      layers.forEach(([el]) => el && (el.style.transform = ""));
    };
  }, [enabled]);

  return <span ref={ref} hidden />;
}
