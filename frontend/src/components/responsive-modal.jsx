"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { IoCloseOutline } from "react-icons/io5";

const CLOSE_MS = 300;

// Lebar modal di layar lg ke atas. Di bawah lg selalu laci penuh layar.
const SIZES = {
  md: "lg:max-w-2xl",
  sm: "lg:max-w-md",
};

// lg ke atas: modal melayang di tengah layar.
// Di bawah lg: laci penuh layar yang naik dari bawah.
export default function ResponsiveModal({
  open,
  onClose,
  title,
  size = "md",
  headerAction,
  children,
}) {
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(false);

  // Mount dulu, baru nyalakan transisi di frame berikutnya.
  // Saat ditutup, mainkan transisi keluar lalu lepas dari DOM.
  useEffect(() => {
    if (open) {
      setMounted(true);
      let raf2;
      const raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => setVisible(true));
      });
      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
      };
    }

    setVisible(false);
    const timer = setTimeout(() => setMounted(false), CLOSE_MS);
    return () => clearTimeout(timer);
  }, [open]);

  // Escape menutup, scroll halaman di belakang dikunci.
  useEffect(() => {
    if (!mounted) return;

    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    document.addEventListener("keydown", onKeyDown);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [mounted, onClose]);

  if (!mounted) return null;

  // Portal ke body supaya tidak terjebak stacking context Topbar (sticky + z-20).
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-end lg:items-center lg:justify-center"
    >
      <div
        onClick={onClose}
        aria-hidden
        className={`absolute inset-0 bg-black/60 transition-opacity backdrop-blur-md duration-300 ${
          visible ? "opacity-100" : "opacity-0"
        }`}
      />

      <div
        className={`relative flex h-dvh w-full flex-col bg-surface text-secondary
          transition-transform duration-300 ease-out
          lg:h-auto lg:max-h-[90dvh] ${SIZES[size] ?? SIZES.md} lg:border lg:border-secondary/15
          lg:shadow-2xl lg:transition-all
          ${
            visible
              ? "translate-y-0 lg:scale-100 lg:opacity-100"
              : "translate-y-full lg:translate-y-0 lg:scale-95 lg:opacity-0"
          }`}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-secondary/15 px-4 py-3 lg:px-6 lg:py-4">
          <h2 className="min-w-0 truncate text-lg font-bold tracking-tight">
            {title}
          </h2>
          <div className="flex shrink-0 items-center gap-2">
            {headerAction}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="cursor-pointer p-1 text-2xl text-secondary/70 transition-colors hover:text-secondary"
            >
              <IoCloseOutline />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 lg:p-6">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
