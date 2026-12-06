"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link.js";
import Image from "next/image.js";
import { IoMailOutline } from "react-icons/io5";
import { Turnstile } from "@marsidev/react-turnstile";
import Button from "../../../../components/button.jsx";
import Input from "../../../../components/input-field.jsx";
import notify from "../../../../lib/notify.js";
import { normalizeApiError } from "../../../../lib/api/errors.js";
import { useForgotPassword } from "../../../../features/auth/hooks.js";

const RESEND_SECONDS = 60;
const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

/* ------------------- Penyimpanan deadline kirim ulang -------------------- */
// Yang disimpan adalah WAKTU SELESAI (timestamp ms), bukan sisa detik,
// supaya cooldown tetap lanjut setelah refresh / tutup-buka tab.

const storageKey = (email) => `forgot-resend-at:${email}`;

function readDeadline(email) {
  try {
    const value = Number(localStorage.getItem(storageKey(email)));
    return Number.isFinite(value) && value > Date.now() ? value : null;
  } catch {
    return null;
  }
}

function writeDeadline(email, timestamp) {
  try {
    localStorage.setItem(storageKey(email), String(timestamp));
  } catch {
    // localStorage bisa diblokir (private mode, dll). Abaikan saja.
  }
}

function ForgotContent() {
  const dummy = { name: "potoassist", logo: "/assets/logo.webp" };
  const params = useSearchParams();
  const emailFromQuery = (params.get("email") ?? "").trim().toLowerCase();
  const { mutate: sendReset, isPending } = useForgotPassword();
  const turnstileRef = useRef(null);
  const [captchaToken, setCaptchaToken] = useState(null);
  const [captchaError, setCaptchaError] = useState(null);
  // Email dari halaman login. Input hanya tampil kalau halaman ini dibuka
  // tanpa email (mis. langsung lewat URL).
  const [email, setEmail] = useState(emailFromQuery);
  const [sent, setSent] = useState(false);
  const [deadline, setDeadline] = useState(null); // timestamp ms
  const [seconds, setSeconds] = useState(0);

  const cleanEmail = email.trim().toLowerCase();

  // Lanjutkan cooldown yang tersimpan (kalau halaman di-refresh).
  // Harus di effect karena localStorage tidak ada di server.
  useEffect(() => {
    if (!emailFromQuery) return;
    const stored = readDeadline(emailFromQuery);
    if (stored) {
      setDeadline(stored);
      setSent(true);
    }
  }, [emailFromQuery]);

  // Countdown dihitung dari selisih waktu, jadi tetap akurat
  // walau tab di-background dan interval ditahan browser.
  useEffect(() => {
    if (!deadline) return;

    const tick = () =>
      setSeconds(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));

    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [deadline]);

  const handleSend = () => {
    if (isPending || !cleanEmail || !captchaToken) return;

    sendReset(
      { email: cleanEmail, captcha_token: captchaToken },
      {
        onSuccess: (data) => {
          notify.success(
            data?.message ??
              "Jika email terdaftar, link reset password sudah dikirim",
          );
          setCaptchaToken(null);
          setSent(true);

          const next = Date.now() + RESEND_SECONDS * 1000;
          writeDeadline(cleanEmail, next);
          setSeconds(RESEND_SECONDS);
          setDeadline(next);
        },
        onError: (err) => {
          const apiError = normalizeApiError(err);
          notify.error(apiError.message);
          setCaptchaToken(null);
          turnstileRef.current?.reset(); // token sekali pakai
        },
      },
    );
  };

  const mm = Math.floor(seconds / 60);
  const ss = String(seconds % 60).padStart(2, "0");

  return (
    <div className="flex flex-col gap-4 w-full max-w-md px-4 py-8">
      {sent ? (
        <></>
      ) : (
        <Image
          alt={dummy.name}
          src={dummy.logo}
          width={50}
          height={50}
          className="mx-auto"
        />
      )}

      {sent ? (
        <>
          <p className="text-secondary text-4xl pb-2 text-center font-normal">
            Cek <span className="font-semibold">Email Kamu.</span>
          </p>
          <p className="text-secondary/70 text-center pb-6">
            Jika{" "}
            <span className="text-secondary font-medium break-all">
              {cleanEmail}
            </span>{" "}
            terdaftar, kami mengirim link untuk mengatur ulang password.
          </p>
        </>
      ) : (
        <>
          <p className="text-secondary text-4xl pb-2 text-center font-normal">
            Lupa <span className="font-semibold">Password?</span>
          </p>
          <p className="text-secondary/70 text-center pb-6">
            {emailFromQuery ? (
              <>
                Kami akan mengirim link reset password ke{" "}
                <span className="text-secondary font-medium break-all">
                  {emailFromQuery}
                </span>
                .
              </>
            ) : (
              "Masukkan email akunmu, kami kirim link untuk mengatur ulang password."
            )}
          </p>
        </>
      )}

      {!emailFromQuery && !sent && (
        <Input
          type="email"
          name="email"
          autoComplete="email"
          placeholder="you@example.com"
          label="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={isPending}
        />
      )}

      {seconds > 0 ? (
        <p className="text-secondary/70 text-center">
          Kirim ulang link dalam{" "}
          <span className="text-secondary tabular-nums">
            {mm}:{ss}
          </span>
        </p>
      ) : (
        <>
          {TURNSTILE_SITE_KEY ? (
            <Turnstile
              ref={turnstileRef}
              siteKey={TURNSTILE_SITE_KEY}
              onSuccess={(t) => {
                setCaptchaError(null);
                setCaptchaToken(t);
              }}
              onExpire={() => setCaptchaToken(null)}
              onError={(code) => {
                // Kode umum: 110200 = domain belum didaftarkan di Turnstile,
                // 110100/110110 = site key salah.
                console.error("Turnstile error:", code);
                setCaptchaError(String(code ?? "unknown"));
                setCaptchaToken(null);
              }}
              options={{ theme: "dark", size: "flexible" }}
            />
          ) : (
            <p className="text-center text-sm text-red-500">
              NEXT_PUBLIC_TURNSTILE_SITE_KEY belum diatur. Isi di .env lalu
              restart server.
            </p>
          )}

          {captchaError && (
            <p role="alert" className="text-center text-sm text-red-500">
              Verifikasi captcha gagal (kode {captchaError}). Pastikan domain
              ini terdaftar di Cloudflare Turnstile dan site key benar.
            </p>
          )}

          <Button
            type="button"
            label={
              isPending
                ? "Mengirim..."
                : !captchaToken
                  ? "Memverifikasi..."
                  : sent
                    ? "Kirim Ulang Link"
                    : "Kirim Link Reset"
            }
            disabled={isPending || !captchaToken || !cleanEmail}
            onClick={handleSend}
            className="w-full"
          />
        </>
      )}

      <p className="text-secondary/70 text-center">
        Ingat password?{" "}
        <Link href="/auth/login" className="text-secondary underline">
          masuk
        </Link>
      </p>
    </div>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ForgotContent />
    </Suspense>
  );
}
