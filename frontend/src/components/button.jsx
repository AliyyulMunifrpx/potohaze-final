"use client";

import { useEffect, useState } from "react";
import { twMerge } from "tailwind-merge";

export default function Button({
  label,
  secondary,
  Icon,
  className = "",
  disabled,
  hovered, // opsional: dikontrol dari luar (dipakai tombol Google)
  onMouseEnter,
  onMouseLeave,
  onAnimationEnd,
  ...props
}) {
  const [phase, setPhase] = useState("idle"); // idle | in | out

  useEffect(() => {
    if (hovered === undefined || disabled) return;
    setPhase((p) => (hovered ? "in" : p === "in" ? "out" : p));
  }, [hovered, disabled]);

  const paper = secondary ? "bg-accent" : "bg-primary";

  return (
    <button
      {...props}
      disabled={disabled}
      data-phase={phase}
      onMouseEnter={(e) => {
        if (!disabled) setPhase("in");
        onMouseEnter?.(e);
      }}
      onMouseLeave={(e) => {
        setPhase((p) => (p === "in" ? "out" : p));
        onMouseLeave?.(e);
      }}
      onAnimationEnd={(e) => {
        if (e.target.classList.contains("curtain-paper")) {
          setPhase((p) => (p === "out" ? "idle" : p));
        }
        onAnimationEnd?.(e);
      }}
      className={twMerge(
        `btn-curtain relative isolate inline-flex w-fit items-center justify-center overflow-hidden rounded-full px-5 py-3
        enabled:cursor-pointer disabled:cursor-not-allowed disabled:opacity-50
        transition-colors duration-500 ease-out
        ${
          secondary
            ? "bg-surface text-secondary enabled:hover:text-primary"
            : "bg-accent text-primary enabled:hover:text-secondary"
        }`,
        className,
      )}
    >
      <span
        aria-hidden
        className={`curtain-paper pointer-events-none absolute inset-0 -z-10 ${paper}`}
      />

      {Icon && <Icon className="relative z-10 mr-2 inline-block text-2xl" />}
      <span className="relative z-10 leading-none">{label}</span>
    </button>
  );
}
