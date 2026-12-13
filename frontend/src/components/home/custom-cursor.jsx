"use client";

import { useEffect, useRef, useState } from "react";
import { useAnimation } from "./animation-providers.jsx";

// elemen yang bikin kursor jadi bunga
const HOVERABLE =
  'a[href], button:not(:disabled), [role="button"], summary, label, select, .cursor-pointer, [data-cursor="hover"]';

// di area ketik, balik ke kursor teks biasa
const TEXT_FIELD =
  'textarea, [contenteditable="true"], input:not([type="button"], [type="submit"], [type="checkbox"], [type="radio"], [type="range"])';

const CSS = `
  .custom-cursor-on, .custom-cursor-on * { cursor: none !important; }
  .custom-cursor-on :is(${TEXT_FIELD}) { cursor: text !important; }
  .cursor-flower { animation: cursor-spin 3s linear infinite; }
  @keyframes cursor-spin { to { transform: rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) { .cursor-flower { animation: none; } }
`;

export default function CustomCursor({ size = 24, flowerSize = 56 }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  const [hovering, setHovering] = useState(false);
  const { enabled } = useAnimation();
  useEffect(() => {
    // cuma buat mouse, HP/tablet tetap normal
    if (!enabled || !window.matchMedia("(pointer: fine)").matches) return;
    const root = document.documentElement;
    root.classList.add("custom-cursor-on");

    const onMove = (e) => {
      ref.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      setVisible(!e.target.closest(TEXT_FIELD));
      setHovering(Boolean(e.target.closest(HOVERABLE)));
    };
    const onLeave = () => setVisible(false);

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerover", onMove, { passive: true });
    root.addEventListener("pointerleave", onLeave);

    return () => {
      root.classList.remove("custom-cursor-on");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerover", onMove);
      root.removeEventListener("pointerleave", onLeave);
    };
  }, [enabled]);
  if (!enabled) return null;
  const box = hovering ? flowerSize : size;

  return (
    <>
      <style>{CSS}</style>
      <div
        ref={ref}
        aria-hidden="true"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          zIndex: 9999,
          pointerEvents: "none",
          mixBlendMode: "difference", // ini efek negatifnya
          opacity: visible ? 1 : 0,
        }}
      >
        <div
          style={{
            width: box,
            height: box,
            transform: "translate(-50%, -50%)",
            transition: "width .2s, height .2s",
          }}
        >
          <svg
            viewBox="0 0 100 100"
            width="100%"
            height="100%"
            fill="#fff"
            className={hovering ? "cursor-flower" : undefined}
            style={{ display: "block" }}
          >
            {hovering ? (
              <>
                {[0, 60, 120, 180, 240, 300].map((deg) => (
                  <circle
                    key={deg}
                    cx="50"
                    cy="18"
                    r="16"
                    transform={`rotate(${deg} 50 50)`}
                  />
                ))}
                <circle cx="50" cy="50" r="25" />
              </>
            ) : (
              <circle cx="50" cy="50" r="50" />
            )}
          </svg>
        </div>
      </div>
    </>
  );
}
