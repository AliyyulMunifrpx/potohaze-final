"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useAnimation } from "./animation-providers.jsx";

const DASH = 11; // panjang batang (px), seukuran kondisi 70% sebelumnya
const GAP = 6; // jarak antar batang (px)

const DASHED = {
  backgroundImage: `linear-gradient(to right, currentColor ${DASH}px, transparent ${DASH}px)`,
  backgroundSize: `${DASH + GAP}px 100%`,
  backgroundPosition: "center",
};

export default function NavBorder({ className = "" }) {
  const overlayRef = useRef(null);
  const { enabled } = useAnimation();

  useEffect(() => {
    // animasi off: tetap accent semua
    if (!enabled) return;
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      // warna secondary kebuka dari tengah ke kiri dan kanan
      gsap.fromTo(
        overlayRef.current,
        { clipPath: "inset(0% 50% 0% 50%)" },
        {
          clipPath: "inset(0% 0% 0% 0%)",
          ease: "none",
          scrollTrigger: { start: 0, end: "max", scrub: 0.3 },
        },
      );
    });

    return () => ctx.revert();
  }, [enabled]);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 bottom-0 h-0.5 ${className}`}
    >
      <div className="absolute inset-0 text-accent" style={DASHED} />
      <div
        ref={overlayRef}
        className="absolute inset-0 text-secondary"
        style={{ ...DASHED, clipPath: "inset(0% 50% 0% 50%)" }}
      />
    </div>
  );
}
