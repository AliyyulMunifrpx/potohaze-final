"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link.js";
import {
  IoLogoStencil,
  IoCloseCircleOutline,
  IoMailOutline,
} from "react-icons/io5";
import Button from "../../../../components/button.jsx";
import { Turnstile } from "@marsidev/react-turnstile";
import notify from "../../../../lib/notify.js";
import { normalizeApiError } from "../../../../lib/api/errors.js";
import {
  useResendVerification,
  useVerifyEmail,
} from "../../../../features/auth/hooks.js";
import Image from "next/image.js";

const RESEND_SECONDS = 60;
const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

/* ------------------- Penyimpanan deadline kirim ulang -------------------- */
// Yang disimpan adalah WAKTU SELESAI (timestamp ms), bukan sisa detik,
// supaya hitungan tetap lanjut setelah refresh / tutup-buka tab.

const storageKey = (email) => `verify-resend-at:${email}`;

function readDeadline(email) {
  try {
    const value = Number(localStorage.getItem(storageKey(email)));
    return Number.isFinite(value) && value > 0 ? value : null;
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

function VerifyContent() {
  const dummy = { name: "potoassist", logo: "/assets/logo.webp" };

  const router = useRouter();
  const params = useSearchParams();
  const email = params.get("email") ?? "";
  const tokenHash = params.get("token_hash");
  const { mutate: resend, isPending: isResending } = useResendVerification();
  const { mutateAsync: verifyEmail } = useVerifyEmail();
  const turnstileRef = useRef(null);
  const [captchaToken, setCaptchaToken] = useState(null);
  const [captchaError, setCaptchaError] = useState(null);
  // pending | loading | error
  const [status, setStatus] = useState(tokenHash ? "loading" : "pending");
  const [deadline, setDeadline] = useState(null); // timestamp ms
  const [seconds, setSeconds] = useState(null); // null = belum dihitung
  const verifiedRef = useRef(false);

  // Verifikasi token_hash dari link email lewat backend (cookie httpOnly
  // di-set oleh server). Sukses -> redirect sesuai role.
  useEffect(() => {
    if (!tokenHash || verifiedRef.current) return;
    // Token hanya berlaku sekali, jadi jangan sampai terpanggil dua kali
    // (React Strict Mode menjalankan effect dua kali di development).
    verifiedRef.current = true;

    // mutateAsync (bukan mutate + callback) supaya hasilnya tetap
    // tertangani walau komponen sempat di-remount oleh Strict Mode.
    verifyEmail(tokenHash)
      .then((user) => {
        router.replace(user?.role === "SUPER_ADMIN" ? "/admin" : "/dashboard");
      })
      .catch((err) => {
        const apiError = normalizeApiError(err);
        notify.error(apiError.message);
        setStatus("error");
      });
  }, [tokenHash, router, verifyEmail]);

  // Baca deadline yang tersimpan, atau buat baru kalau belum ada.
  // Harus di effect (bukan di useState) karena localStorage tidak ada di server.
  useEffect(() => {
    if (tokenHash) return;

    let stored = readDeadline(email);
    if (!stored) {
      stored = Date.now() + RESEND_SECONDS * 1000;
      writeDeadline(email, stored);
    }
    setDeadline(stored);
  }, [email, tokenHash]);

  // Countdown dihitung dari selisih waktu, jadi tetap akurat
  // walau tab di-background dan interval ditahan browser.
  useEffect(() => {
    if (status !== "pending" || !deadline) return;

    const tick = () =>
      setSeconds(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));

    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [status, deadline]);

  const handleResend = () => {
    if (isResending || !email || !captchaToken) return;

    resend(
      { email, captcha_token: captchaToken },
      {
        onSuccess: (data) => {
          notify.success(
            data?.message ??
              "Jika email terdaftar, link verifikasi sudah dikirim",
          );
          setCaptchaToken(null);

          const next = Date.now() + RESEND_SECONDS * 1000;
          writeDeadline(email, next);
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

  const remaining = seconds ?? 0;
  const mm = Math.floor(remaining / 60);
  const ss = String(remaining % 60).padStart(2, "0");

  return (
    <div className="flex flex-col gap-3 w-full max-w-md px-4 items-center py-8">
      <Image alt={dummy.name} src={dummy.logo} width={50} height={50}></Image>
      {status === "pending" && (
        <>
          <p className="text-secondary text-4xl pb-2 text-center font-normal">
            Cek <span className="font-semibold">Email Kamu.</span>
          </p>
          <p className="text-secondary/70 text-center pb-6">
            Kami mengirim link verifikasi ke{" "}
            <span className="text-secondary font-medium break-all">
              {email || "email kamu"}
            </span>
            . Klik link tersebut untuk mengaktifkan akun.
          </p>

          {seconds === null ? null : seconds > 0 ? (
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
                  Verifikasi captcha gagal (kode {captchaError}). Pastikan
                  domain ini terdaftar di Cloudflare Turnstile dan site key
                  benar.
                </p>
              )}

              <Button
                secondary
                type="button"
                className="w-full"
                label={
                  isResending
                    ? "Mengirim..."
                    : !captchaToken
                      ? "Memverifikasi..."
                      : "Kirim Ulang Link"
                }
                disabled={isResending || !captchaToken || !email}
                onClick={handleResend}
              />

              {!email && (
                <p className="text-center text-sm text-red-500">
                  Alamat email tidak ditemukan. Silakan kembali ke halaman
                  daftar.
                </p>
              )}
            </>
          )}

          <p className="text-secondary/70 text-center">
            Salah email?{" "}
            <Link href="/auth/register" className="text-secondary underline">
              kembali
            </Link>
          </p>
        </>
      )}

      {status === "loading" && (
        <>
          <div className="mx-auto size-10 rounded-full border-2 border-secondary/20 border-t-secondary animate-spin" />
          <p className="text-secondary text-4xl pb-2 text-center font-normal">
            Memverifikasi<span className="font-semibold">...</span>
          </p>
          <p className="text-secondary/70 text-center">
            Tunggu sebentar, kami sedang memeriksa link kamu.
          </p>
        </>
      )}

      {status === "error" && (
        <>
          <IoCloseCircleOutline className="mx-auto text-red-500 text-6xl" />
          <p className="text-secondary text-4xl pb-2 text-center font-normal">
            Verifikasi <span className="font-semibold">Gagal.</span>
          </p>
          <p className="text-secondary/70 text-center pb-6">
            Link verifikasi tidak bisa dipakai. Silakan daftar ulang atau minta
            link baru.
          </p>
          <Button
            label="Kembali ke Daftar"
            className="w-full"
            onClick={() => router.push("/auth/register")}
          />
        </>
      )}
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense fallback={null}>
      <VerifyContent />
    </Suspense>
  );
}
