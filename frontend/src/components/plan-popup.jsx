"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation.js";
import {
  IoCheckmarkCircle,
  IoClose,
  IoRocket,
  IoSparkles,
} from "react-icons/io5";
import Button from "./button.jsx";
import notify from "../lib/notify.js";
import { normalizeApiError } from "../lib/api/errors.js";
import {
  useSubscription,
  useStartTrial,
} from "../features/user/subscription/hooks.js";

const KEY = "plan-popup-seen";

function getVariant(sub) {
  if (!sub) return null;
  if (sub.plan === "NONE") return "trial"; // belum pernah trial
  if (sub.status === "EXPIRED") return "promo";
  return null;
}

// Salin dari config/plan-quota.js (sisi PRO). Ubah di sini kalau angkanya berubah.
const PRO_BENEFITS = [
  "Booking dan klien tanpa batas",
  "Hingga 15 paket layanan",
  "Template ceklis dan modal sampai 100",
  "Item ceklis dan modal per booking bisa ditambah",
  "Workflow sampai 30 tahap",
];

const CONTENT = {
  trial: {
    badge: "Gratis 7 hari",
    icon: IoSparkles,
    title: "Coba semua fitur PRO, gratis",
    desc: "Rasakan kerja yang lebih terorganisir selama 7 hari. Tanpa pembayaran, tanpa kartu.",
  },
  promo: {
    badge: "Masa aktif berakhir",
    icon: IoRocket,
    title: "Lanjutkan dengan PRO",
    desc: "Data kamu aman. Berlangganan lagi untuk menambah booking, klien, dan lainnya tanpa batas FREE.",
  },
};

export default function PlanPopup() {
  const { data: sub } = useSubscription();
  const startTrial = useStartTrial();
  const variant = getVariant(sub);
  const pathname = usePathname();
  const firstPath = useRef(pathname);

  const [open, setOpen] = useState(false);
  const [show, setShow] = useState(false); // untuk animasi masuk

  const close = () => {
    try {
      sessionStorage.setItem(KEY, "1");
    } catch {}
    setOpen(false);
  };

  // Cek sessionStorage di useEffect supaya tidak hydration mismatch
  useEffect(() => {
    if (!variant) return;
    try {
      if (!sessionStorage.getItem(KEY)) setOpen(true);
    } catch {
      setOpen(true);
    }
  }, [variant]);

  // Tutup kalau user pindah halaman
  useEffect(() => {
    if (pathname !== firstPath.current && open) close();
  }, [pathname]);

  // Animasi masuk
  useEffect(() => {
    if (!open) {
      setShow(false);
      return undefined;
    }
    const id = requestAnimationFrame(() => setShow(true));
    return () => cancelAnimationFrame(id);
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const handleTrial = async () => {
    try {
      await startTrial.mutateAsync();
      notify.success("Trial 7 hari dimulai.");
    } catch (error) {
      notify.error(normalizeApiError(error).message);
    } finally {
      close();
    }
  };

  if (!open || !variant) return null;

  const { badge, icon: Icon, title, desc } = CONTENT[variant];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="plan-popup-title"
      onClick={close}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm transition-opacity duration-200 ${
        show ? "opacity-100" : "opacity-0"
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full max-w-md overflow-hidden rounded-2xl border border-secondary/15 bg-surface shadow-2xl transition-all duration-300 ${
          show ? "translate-y-0 scale-100" : "translate-y-4 scale-95"
        }`}
      >
        {/* Cahaya dekoratif di belakang */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-48 w-80 -translate-x-1/2 rounded-full bg-accent/30 blur-3xl"
        />

        <button
          type="button"
          onClick={close}
          aria-label="Tutup"
          className="absolute right-3 top-3 z-10 cursor-pointer rounded-full p-1.5 text-secondary/60 transition-colors hover:bg-secondary/10 hover:text-secondary"
        >
          <IoClose size={20} />
        </button>

        <div className="relative flex flex-col items-center gap-4 px-6 pb-6 pt-8 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-accent/40 bg-accent/15 text-accent shadow-lg">
            <Icon size={32} />
          </div>

          <span className="rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-xs font-medium text-accent">
            {badge}
          </span>

          <div className="flex flex-col gap-2">
            <h2
              id="plan-popup-title"
              className="text-2xl font-semibold text-secondary"
            >
              {title}
            </h2>
            <p className="text-sm text-secondary/70">{desc}</p>
          </div>

          <ul className="flex w-full flex-col gap-2 rounded-xl border border-secondary/10 bg-secondary/5 p-4 text-left text-sm">
            {PRO_BENEFITS.map((item) => (
              <li key={item} className="flex items-start gap-2 text-secondary">
                <IoCheckmarkCircle
                  size={18}
                  className="mt-0.5 shrink-0 text-accent"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="flex w-full flex-col gap-2">
            {variant === "trial" ? (
              <Button
                className="w-full"
                label={
                  startTrial.isPending ? "Memulai..." : "Mulai trial 7 hari"
                }
                disabled={startTrial.isPending}
                onClick={handleTrial}
              />
            ) : (
              <Button
                className="w-full"
                label="Lihat paket PRO"
                href="/pricing"
                onClick={close}
              />
            )}
            <button
              type="button"
              onClick={close}
              className="cursor-pointer py-1 text-sm text-secondary/60 transition-colors hover:text-secondary"
            >
              Nanti saja
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
