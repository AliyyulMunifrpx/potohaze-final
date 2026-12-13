"use client";

import { useEffect, useRef } from "react";
import { useAnimation } from "./animation-providers.jsx";

export default function SpinningFan({
  src = "/assets/home/kipas.webp",
  size = 400, // px atau string CSS, mis. "40vw"
  speed = 12, // putaran santai (derajat/detik), 12 = 1 putaran 30 detik
  scrollPower = 2, // seberapa kencang reaksi ke scroll
  maxBoost = 150, // batas tambahan kecepatan (derajat/detik)
  reverse = false, // true = semua arah putar dibalik
  className,
  style,
}) {
  const wrapRef = useRef(null);
  const imgRef = useRef(null);
  const { enabled } = useAnimation();
  useEffect(() => {
    // user yang mematikan animasi di device-nya: kipas diam
    if (!enabled) return;
    let angle = 0;
    let direction = 1; // 1 = kanan, -1 = kiri
    let boost = 0;
    let lastY = window.scrollY;
    let lastTime = null;
    let frame = null;

    const tick = (time) => {
      const dt =
        lastTime === null ? 0 : Math.min((time - lastTime) / 1000, 0.05);
      lastTime = time;

      boost *= Math.exp(-3 * dt); // ngebutnya reda pelan-pelan
      angle = (angle + (direction * speed + boost) * dt) % 360;
      imgRef.current.style.transform = `rotate(${reverse ? -angle : angle}deg)`;
      frame = requestAnimationFrame(tick);
    };

    const onScroll = () => {
      const delta = window.scrollY - lastY;
      lastY = window.scrollY;
      if (delta === 0 || frame === null) return;

      direction = Math.sign(delta);
      boost = Math.max(
        -maxBoost,
        Math.min(maxBoost, boost + delta * scrollPower),
      );
    };

    // animasi cuma jalan kalau kipasnya kelihatan di layar
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && frame === null) {
        lastTime = null;
        frame = requestAnimationFrame(tick);
      } else if (!entry.isIntersecting && frame !== null) {
        cancelAnimationFrame(frame);
        frame = null;
        boost = 0;
      }
    });

    observer.observe(wrapRef.current);
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [speed, scrollPower, maxBoost, reverse, enabled]);
  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className={className}
      style={{ width: size, aspectRatio: "1", pointerEvents: "none", ...style }}
    >
      <img
        ref={imgRef}
        src={src}
        alt=""
        draggable={false}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "contain",
          willChange: "transform",
        }}
      />
    </div>
  );
}
