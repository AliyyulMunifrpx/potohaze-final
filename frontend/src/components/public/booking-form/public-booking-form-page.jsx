"use client";

// Taruh sebagai components/public/booking-form/public-booking-form-page.jsx
// Halaman form booking STANDALONE (desain bawaan FE). Dipakai app/[slug]/page.jsx kalau slug itu tidak punya
// company profile yang tayang (alamat yang sama dengan company profile: satu slug untuk semuanya).
// Memuat data di browser (bukan di server) supaya batas 120/menit per IP dihitung per pengunjung,
// bukan per server Next.js.

import { useEffect, useState } from "react";
import BookingRequestForm from "./booking-request-form.jsx";
import { getPublicBookingForm } from "../../../features/public/booking-form/api.js";
import { normalizeApiError } from "../../../lib/api/errors.js";
import { notFound } from "next/navigation";

const whatsappLink = (phone) => {
  const digits = String(phone ?? "").replace(/\D/g, "");
  if (!digits) return "";
  return `https://wa.me/${digits.startsWith("0") ? `62${digits.slice(1)}` : digits}`;
};
const instagramLink = (v) => {
  const s = String(v ?? "").trim();
  if (!s) return "";
  return /^https?:\/\//i.test(s)
    ? s
    : `https://instagram.com/${s.replace(/^@/, "")}`;
};
function Bar({ className = "" }) {
  return <div className={`skeleton rounded-lg ${className}`} />;
}

export default function PublicBookingFormPage({ slug }) {
  const [state, setState] = useState({
    status: "loading",
    data: null,
    message: "",
  });

  useEffect(() => {
    let cancelled = false;
    setState({ status: "loading", data: null, message: "" });

    getPublicBookingForm(slug)
      .then((body) => {
        if (cancelled) return;
        setState({ status: "ready", data: body?.data, message: "" });
      })
      .catch((err) => {
        if (cancelled) return;
        const api = normalizeApiError(err);
        if (err?.response?.status === 404) {
          setState({ status: "closed", data: null, message: "" });
        } else {
          setState({
            status: "error",
            data: null,
            message:
              err?.response?.status === 429
                ? "Terlalu banyak permintaan. Coba lagi beberapa saat lagi."
                : api.message || "Form tidak bisa dimuat. Coba lagi nanti.",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  const LEBAR = ["w-2/3", "w-1/2", "w-3/4", "w-2/5", "w-3/5"];

  if (state.status === "loading") {
    return (
      <main
        className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-6 py-10"
        aria-busy="true"
        role="status"
      >
        <span className="sr-only">Memuat data…</span>

        {/* header: logo + nama studio */}
        <div className="flex flex-col gap-3">
          <Bar className="h-12 w-24" />
          <Bar className="h-8 w-48" />
          <Bar className="h-4 w-2/3" />
        </div>

        {/* kolom form */}
        <div className="flex flex-col gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex flex-col gap-2">
              <Bar className="h-3 w-24" />
              <Bar className="h-11 w-full rounded-xl" />
            </div>
          ))}
        </div>

        <Bar className="h-12 w-40 rounded-full" />
      </main>
    );
  }

  if (state.status === "closed") notFound();

  // sisanya hanya error jaringan / 429
  if (state.status === "error") {
    return (
      <main className="mx-auto flex w-full max-w-2xl flex-col gap-2 px-6 py-16 text-center text-secondary">
        <h1 className="text-xl font-semibold">Form tidak bisa dimuat</h1>
        <p className="text-secondary/70">{state.message}</p>
      </main>
    );
  }

  const { studio = {}, intro_text: intro, packages = [] } = state.data;
  const wa = whatsappLink(studio.whatsapp);
  const ig = instagramLink(studio.instagram);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-6 py-10 text-secondary">
      <header className="flex flex-col gap-3">
        {studio.logo_url && (
          <img
            src={studio.logo_url}
            alt="Logo"
            className="h-12 w-auto self-start object-contain"
          />
        )}
        <h1 className="text-3xl font-semibold tracking-tight">
          {studio.name ?? "Booking"}
        </h1>
        {intro && (
          <p className="whitespace-pre-line text-secondary/80">{intro}</p>
        )}
        {(wa || ig) && (
          <div className="flex flex-wrap gap-3 text-sm">
            {wa && (
              <a
                href={wa}
                target="_blank"
                rel="noopener noreferrer"
                className="underline"
              >
                WhatsApp
              </a>
            )}
            {ig && (
              <a
                href={ig}
                target="_blank"
                rel="noopener noreferrer"
                className="underline"
              >
                Instagram
              </a>
            )}
          </div>
        )}
      </header>

      <BookingRequestForm slug={state.data.slug ?? slug} packages={packages} />
    </main>
  );
}
