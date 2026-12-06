"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Script from "next/script";
import { FcGoogle } from "react-icons/fc";
import Button from "./button.jsx";
import notify from "../lib/notify.js";
import { normalizeApiError } from "../lib/api/errors.js";
import { useGoogleLogin } from "../features/auth/hooks.js";
import { fetchGoogleNonce } from "../features/auth/api.js";

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
// Nonce hanya berlaku 5 menit, jadi disiapkan ulang sebelum hangus.
const NONCE_REFRESH_MS = 4 * 60 * 1000;
// Ukuran tombol asli Google (lebar maks 400, size "large" tingginya 40).
// Tombol ini di-scale supaya pas menutupi Button kita.
const GOOGLE_W = 400;
const GOOGLE_H = 40;

export default function GoogleButton({ onSuccess, label = "Google" }) {
  const overlayRef = useRef(null); // area klik yang menutupi Button
  const boxRef = useRef(null); // target render tombol Google
  const settingUpRef = useRef(false);
  const { mutateAsync: googleLogin } = useGoogleLogin();
  const [ready, setReady] = useState(false); // script Google sudah dimuat
  const [rendered, setRendered] = useState(false); // tombol Google sudah tampil
  const [hovered, setHovered] = useState(false);

  // Simpan versi terbaru di ref supaya callback Google (didaftarkan sekali
  // saat initialize) tidak memegang closure basi.
  const onSuccessRef = useRef(onSuccess);
  const googleLoginRef = useRef(googleLogin);
  useEffect(() => {
    onSuccessRef.current = onSuccess;
    googleLoginRef.current = googleLogin;
  });

  // Regangkan tombol Google (transparan) supaya persis menutupi Button.
  const fit = useCallback(() => {
    const overlay = overlayRef.current;
    const box = boxRef.current;
    if (!overlay || !box) return;
    const { width, height } = overlay.getBoundingClientRect();
    if (!width || !height) return;
    box.style.transform = `scale(${width / GOOGLE_W}, ${height / GOOGLE_H})`;
  }, []);

  const setup = useCallback(async () => {
    // Guard: nonce di-set lewat cookie, jadi jangan ada dua setup berjalan
    // bersamaan (React Strict Mode menjalankan efek dua kali di dev).
    if (settingUpRef.current) return;
    if (!window.google?.accounts?.id || !boxRef.current) return;
    settingUpRef.current = true;

    try {
      const nonce = await fetchGoogleNonce();

      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        nonce,
        callback: async ({ credential }) => {
          try {
            const user = await googleLoginRef.current({ credential });
            onSuccessRef.current?.(user);
          } catch (err) {
            const apiError = normalizeApiError(err);
            notify.error(apiError.message);
            setup(); // nonce sudah hangus (sekali pakai), siapkan yang baru
          }
        },
      });

      window.google.accounts.id.renderButton(boxRef.current, {
        theme: "outline",
        size: "large",
        text: "continue_with",
        width: GOOGLE_W,
      });
      setRendered(true);
      fit();
    } catch (err) {
      const apiError = normalizeApiError(err);
      notify.error(apiError.message);
    } finally {
      settingUpRef.current = false;
    }
  }, [fit]);

  // Ikuti perubahan ukuran Button (responsive).
  useEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(overlay);
    return () => observer.disconnect();
  }, [fit]);

  // Siapkan ulang berkala supaya nonce tidak kedaluwarsa kalau halaman
  // dibiarkan terbuka lama.
  useEffect(() => {
    if (!ready) return;
    const id = setInterval(setup, NONCE_REFRESH_MS);
    return () => clearInterval(id);
  }, [ready, setup]);

  if (!GOOGLE_CLIENT_ID) {
    return (
      <p className="text-center text-sm text-red-500">
        NEXT_PUBLIC_GOOGLE_CLIENT_ID belum diatur. Isi di .env lalu restart
        server.
      </p>
    );
  }

  return (
    <>
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onReady={() => {
          setReady(true);
          setup();
        }}
      />

      <div className="relative w-full">
        {/* Tampilan: Button kita. Aktif setelah tombol Google siap. */}
        <Button
          secondary
          type="button"
          label={label}
          className="w-full"
          Icon={FcGoogle}
          hovered={hovered}
          disabled={!rendered}
          tabIndex={-1}
        />

        {/* Klik sebenarnya: tombol Google resmi, transparan di atas Button. */}
        <div
          ref={overlayRef}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          className="absolute inset-0 overflow-hidden"
          style={{ opacity: 0.001 }}
        >
          <div
            ref={boxRef}
            style={{
              width: GOOGLE_W,
              height: GOOGLE_H,
              transformOrigin: "top left",
            }}
          />
        </div>
      </div>
    </>
  );
}
