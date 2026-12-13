"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { IoCloseOutline, IoPrintOutline } from "react-icons/io5";
import Button from "./button.jsx";

const CLOSE_MS = 300;

// Tepi bawah bergerigi seperti struk, titiknya dihitung sekali
const TEETH = 48;
const ZIGZAG_POINTS = (() => {
  const points = ["0,0", "100,0"];
  for (let i = TEETH; i >= 0; i--) {
    points.push(`${(i * 100) / TEETH},${i % 2 === 0 ? 1 : 6}`);
  }
  return points.join(" ");
})();

/*
  Dokumen cetak (kuitansi, nanti invoice) sebagai kertas yang melayang di atas
  latar gelap. Dipasang di <body> lewat portal, jadi menutupi layout aplikasi.

  Saat dicetak, paper-print.css menyembunyikan semua elemen body selain
  elemen ber-kelas `paper-root`, jadi kelas itu harus tetap ada di lapisan
  paling luar. Latar gelap, toolbar, dan tepi bergerigi disembunyikan saat cetak.

  Kertas SENGAJA selalu putih (neutral-*), bukan token tema, supaya sama
  dengan hasil cetaknya, juga di mode gelap.

  title    nomor / judul dokumen: tampil di toolbar dan jadi nama file bawaan
           saat "Simpan sebagai PDF"
  canPrint tombol cetak aktif kalau dokumennya sudah ada
*/
export default function PaperModal({
  open,
  onClose,
  title,
  canPrint = true,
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

  // Judul dokumen = nama file bawaan "Simpan sebagai PDF"
  useEffect(() => {
    if (!mounted || !title) return undefined;

    const previousTitle = document.title;
    document.title = title;
    return () => {
      document.title = previousTitle;
    };
  }, [mounted, title]);

  if (!mounted) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title ?? "Dokumen"}
      className={`paper-root fixed inset-0 z-[100] overflow-y-auto overscroll-contain transition-opacity duration-300 print:bg-secondary ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      {/* Latar gelap, klik untuk menutup */}
      <div
        onClick={onClose}
        aria-hidden
        className="fixed inset-0 bg-neutral-950/75 backdrop-blur-sm print:hidden"
      />

      <div className="relative mx-auto flex max-w-[780px] flex-col gap-3 px-3 py-4 sm:px-6 sm:py-8 print:p-0">
        {/* Toolbar melayang */}
        <div className="sticky top-2 z-10 flex items-center justify-between gap-2 rounded-full bg-primary/60 py-1.5 pl-4 pr-1.5 ring-1 ring-secondary/15 backdrop-blur-md print:hidden">
          <span className="min-w-0 truncate text-sm font-medium text-secondary/80">
            {title ?? "Dokumen"}
          </span>

          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              type="button"
              disabled={!canPrint}
              Icon={IoPrintOutline}
              label={`Cetak / simpan PDF`}
              onClick={() => window.print()}
            ></Button>
            <Button
              type="button"
              onClick={onClose}
              label={<IoCloseOutline />}
              aria-label="Tutup"
              className="cursor-pointer rounded-full bg-secondary/10 p-2 text-xl text-secondary transition-colors hover:bg-secondary/25"
            ></Button>
          </div>
        </div>

        {/* Kertas: jatuh dan lurus saat muncul */}
        <div
          className={`transition-all duration-300 ease-out print:transform-none print:opacity-100 ${
            visible
              ? "translate-y-0 rotate-0 scale-100 opacity-100"
              : "translate-y-8 -rotate-1 scale-95 opacity-0"
          }`}
        >
          <article className="overflow-hidden rounded-t-xl bg-secondary text-sm text-neutral-900 shadow-2xl ring-1 ring-black/5 [-webkit-print-color-adjust:exact] [print-color-adjust:exact] print:rounded-none print:shadow-none print:ring-0">
            <div aria-hidden className="h-1.5 bg-accent" />
            <div className="flex flex-col gap-6 px-5 py-6 sm:px-10 sm:py-10 print:p-0">
              {children}
            </div>
          </article>

          {/* Tepi bawah bergerigi seperti struk */}
          <svg
            aria-hidden
            viewBox="0 0 100 6"
            preserveAspectRatio="none"
            className="block h-3 w-full fill-secondary drop-shadow-xl print:hidden"
          >
            <polygon points={ZIGZAG_POINTS} />
          </svg>
        </div>
      </div>
    </div>,
    document.body,
  );
}

// Keadaan muat dan gagal untuk di dalam kertas (warna eksplisit, selalu terang)
export function PaperLoading() {
  return (
    <div
      aria-busy="true"
      className="h-[420px] animate-pulse rounded-lg bg-neutral-100"
    />
  );
}

export function PaperError({ message, onRetry, retrying = false }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-4 py-10 text-center text-neutral-700"
    >
      <p>{message}</p>
      {onRetry && (
        <Button
          type="button"
          disabled={retrying}
          onClick={() => onRetry()}
          label={retrying ? "Memuat..." : "Coba Lagi"}
          className="rounded-full bg-neutral-900 px-5 py-2 text-sm font-medium text-secondary enabled:cursor-pointer enabled:hover:bg-neutral-700 disabled:opacity-50"
        ></Button>
      )}
    </div>
  );
}
