"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { useAnimation } from "./animation-providers.jsx";

export default function SmoothScroll() {
  const { enabled } = useAnimation();

  useEffect(() => {
    // toggle animasi Off = balik ke scroll biasa
    if (!enabled) return;

    const lenis = new Lenis({
      autoRaf: true,
      lerp: 0.1, // makin kecil makin licin
      anchors: { offset: -64 }, // biar section ga ketutup navbar (h-16)
    });

    return () => lenis.destroy();
  }, [enabled]);

  return null;
}
