"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link.js";
import Button from "../../../../components/button.jsx";
import Input from "../../../../components/input-field.jsx";
import GoogleButton from "../../../../components/google-button.jsx";
import notify from "../../../../lib/notify.js";
import { normalizeApiError } from "../../../../lib/api/errors.js";
import { useLogin } from "../../../../features/auth/hooks.js";
import Image from "next/image.js";

export default function LoginPage() {
  const dummy = { name: "potoassist", logo: "/assets/logo.webp" };
  const router = useRouter();
  const { mutate: login, isPending } = useLogin();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const redirectByRole = (user) => {
    router.replace(user?.role === "SUPER_ADMIN" ? "/admin" : "/dashboard");
  };

  const cleanEmail = email.trim().toLowerCase();
  const forgotHref = cleanEmail
    ? `/auth/forgot-password?email=${encodeURIComponent(cleanEmail)}`
    : "/auth/forgot-password";

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isPending) return;

    if (!cleanEmail || !password) {
      notify.error("Email dan password wajib diisi");
      return;
    }

    login(
      { email: cleanEmail, password },
      {
        onSuccess: redirectByRole,
        onError: (err) => {
          const apiError = normalizeApiError(err);
          notify.error(apiError.message);
        },
      },
    );
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-3 w-full max-w-md px-4 items-center py-8"
    >
      <Image alt={dummy.name} src={dummy.logo} width={50} height={50}></Image>
      <p className="text-secondary text-4xl pb-8 text-center font-normal">
        Selamat Datang <span className="font-semibold">Kembali.</span>
      </p>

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
      <Input
        type="password"
        name="password"
        autoComplete="current-password"
        placeholder="masukkan password"
        label="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        disabled={isPending}
      />

      <div className="flex justify-end w-full -mt-2">
        <Link
          href={forgotHref}
          className="text-secondary/70 text-end text-sm hover:text-secondary transition-colors"
        >
          Lupa password?
        </Link>
      </div>

      <Button
        type="submit"
        className="w-full"
        label={isPending ? "Memproses..." : "Masuk"}
        disabled={isPending}
      />

      <p className="text-secondary text-center">
        -------- atau lanjut dengan --------
      </p>
      <GoogleButton onSuccess={redirectByRole} />

      <p className="text-secondary/70 text-center">
        Belum punya akun?{" "}
        <Link href="/auth/register" className="text-secondary underline">
          daftar
        </Link>
      </p>
    </form>
  );
}
