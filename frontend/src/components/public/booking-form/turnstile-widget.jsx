"use client";

// Taruh sebagai components/public/booking-form/turnstile-widget.jsx
// Pembungkus tipis <Turnstile /> dari @marsidev/react-turnstile (pustaka yang sama dengan halaman register),
// dengan site key yang sama (env NEXT_PUBLIC_TURNSTILE_SITE_KEY).
// Token SEKALI PAKAI: naikkan `resetSignal` (angka) setelah setiap kiriman supaya widget minta token baru.
// Pastikan domain tempat form tampil (domain FE) terdaftar di pengaturan site key Turnstile.

import { useEffect, useRef } from "react";
import { Turnstile } from "@marsidev/react-turnstile";

export default function TurnstileWidget({
  siteKey,
  onToken,
  onExpire,
  onError,
  resetSignal = 0,
  theme = "auto",
  className,
}) {
  const ref = useRef(null);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    ref.current?.reset();
  }, [resetSignal]);

  if (!siteKey) return null;
  return (
    <Turnstile
      ref={ref}
      className={className}
      siteKey={siteKey}
      onSuccess={onToken}
      onExpire={onExpire}
      onError={onError}
      options={{ theme, size: "flexible" }}
    />
  );
}
