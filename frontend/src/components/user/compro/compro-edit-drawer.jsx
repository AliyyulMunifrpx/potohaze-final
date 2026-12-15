"use client";

// Taruh sebagai components/user/compro/compro-edit-drawer.jsx
// Panel edit yang TIDAK menutupi halaman: di layar lebar menempel di kanan, di HP jadi lembar di bawah.
// Tanpa latar gelap, supaya perubahan terlihat langsung di tampilan sambil mengetik.

import { useEffect } from "react";
import { IoClose } from "react-icons/io5";

export default function ComproEditDrawer({ open, title, onClose, children }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <aside
      role="dialog"
      aria-label={title}
      className="fixed inset-x-2 bottom-2 z-30 flex max-h-[55vh] flex-col rounded-2xl bg-primary shadow-2xl ring-1 ring-secondary/15 md:inset-x-auto md:bottom-4 md:right-4 md:top-20 md:max-h-none md:w-[380px]"
    >
      <div className="flex items-center justify-between gap-2 border-b border-secondary/10 p-3">
        <p className="min-w-0 truncate text-lg font-semibold text-secondary">
          {title}
        </p>
        <button
          type="button"
          aria-label="Tutup panel"
          onClick={onClose}
          className="rounded-full p-1 text-xl text-secondary hover:bg-secondary/10"
        >
          <IoClose />
        </button>
      </div>
      <div className="overflow-y-auto p-3">{children}</div>
    </aside>
  );
}
