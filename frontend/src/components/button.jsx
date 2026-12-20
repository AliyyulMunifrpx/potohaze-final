"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { twMerge } from "tailwind-merge";

export default function Button({
  label,
  secondary,
  Icon,
  href,
  cancel = false,
  className = "",
  disabled,
  hovered, // opsional: dikontrol dari luar (dipakai tombol Google)
  onClick,
  onMouseEnter,
  onMouseLeave,
  onAnimationEnd,
  ...props
}) {
  const [phase, setPhase] = useState("idle"); // idle | in | out
  const isLink = Boolean(href);

  useEffect(() => {
    if (hovered === undefined || disabled) return;
    setPhase((p) => (hovered ? "in" : p === "in" ? "out" : p));
  }, [hovered, disabled]);

  const paper = secondary ? "bg-accent" : "bg-primary";

  // `enabled:` / `disabled:` hanya berlaku di <button>, jadi link butuh kelas sendiri.
  const interaction = isLink
    ? disabled
      ? "pointer-events-none cursor-not-allowed opacity-50"
      : secondary
        ? "cursor-pointer hover:text-primary"
        : "cursor-pointer hover:text-secondary"
    : secondary
      ? "enabled:cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 enabled:hover:text-primary"
      : "enabled:cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 enabled:hover:text-secondary";

  const shared = {
    ...props,
    "data-phase": phase,
    onMouseEnter: (e) => {
      if (!disabled) setPhase("in");
      onMouseEnter?.(e);
    },
    onMouseLeave: (e) => {
      setPhase((p) => (p === "in" ? "out" : p));
      onMouseLeave?.(e);
    },
    onAnimationEnd: (e) => {
      if (e.target.classList.contains("curtain-paper")) {
        setPhase((p) => (p === "out" ? "idle" : p));
      }
      onAnimationEnd?.(e);
    },
    className: twMerge(
      `btn-curtain relative isolate inline-flex w-fit items-center justify-center overflow-hidden rounded-full px-5 py-3
  transition-colors duration-500 ease-out
  ${
    cancel
      ? "bg-red-500 text-white"
      : secondary
        ? "bg-surface text-secondary"
        : "bg-accent text-primary"
  }
  ${interaction}`,
      className,
    ),
  };

  const content = (
    <>
      <span
        aria-hidden
        className={`curtain-paper pointer-events-none absolute inset-0 -z-10 ${paper}`}
      />
      {Icon && <Icon className="relative z-10 mr-2 inline-block text-2xl" />}
      <span className="relative z-10 leading-none">{label}</span>
    </>
  );

  if (isLink) {
    return (
      <Link
        href={href}
        {...shared}
        aria-disabled={disabled || undefined}
        tabIndex={disabled ? -1 : props.tabIndex}
        onClick={(e) => {
          if (disabled) {
            e.preventDefault();
            return;
          }
          onClick?.(e);
        }}
      >
        {content}
      </Link>
    );
  }

  return (
    <button {...shared} disabled={disabled} onClick={onClick}>
      {content}
    </button>
  );
}
