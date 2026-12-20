"use client";

import { useRef, useState } from "react";
import { Turnstile } from "@marsidev/react-turnstile";
import { useRouter } from "next/navigation";
import Link from "next/link.js";
import Button from "../../../../components/button.jsx";
import Input from "../../../../components/input-field.jsx";
import GoogleButton from "../../../../components/google-button.jsx";
import { IoLogoStencil } from "react-icons/io5";
import { useRegister } from "../../../../features/auth/hooks";
import notify from "../../../../lib/notify.js";
import { normalizeApiError } from "../../../../lib/api/errors.js";
import Image from "next/image.js";

export default function RegisterPage() {
  const dummy = { name: "potoassist", logo: "/assets/logo.webp" };

  const router = useRouter();
  const { mutate: register, isPending } = useRegister();
  const turnstileRef = useRef(null);
  const [captchaToken, setCaptchaToken] = useState(null);
  const [agreed, setAgreed] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    business_name: "",
  });
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined, form: undefined }));
  };

  const handleAgreeChange = (e) => {
    setAgreed(e.target.checked);
    setErrors((prev) => ({ ...prev, agreed: undefined }));
  };

  const resetCaptcha = () => {
    setCaptchaToken(null);
    turnstileRef.current?.reset();
  };

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = "Nama wajib diisi";
    if (!form.email.trim()) next.email = "Email wajib diisi";
    if (form.password.length < 8) next.password = "Password minimal 8 karakter";
    if (!agreed) next.agreed = "Kamu harus menyetujui syarat dan ketentuan";
    setErrors(next);

    if (!captchaToken) {
      notify.error("Selesaikan verifikasi captcha dulu");
      return false;
    }
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isPending || !validate()) return;

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      password: form.password,
      captcha_token: captchaToken,
      ...(form.business_name.trim() && {
        business_name: form.business_name.trim(),
      }),
    };

    register(payload, {
      onSuccess: () => {
        router.push(`/auth/verify?email=${encodeURIComponent(payload.email)}`);
        notify.success("email verifikasi akan dikirimkan jika email terdaftar");
      },
      onError: (err) => {
        const apiError = normalizeApiError(err);
        notify.error(apiError.message);
        resetCaptcha(); // token sekali pakai, wajib minta baru setelah gagal apa pun
      },
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-3 w-full max-w-md px-4 items-center py-8"
    >
      <Image alt={dummy.name} src={dummy.logo} width={50} height={50}></Image>
      <p className="text-secondary text-4xl pb-8 text-center font-normal">
        Saatnya Bekerja Lebih{" "}
        <span className="font-semibold">Terorganisir.</span>
      </p>

      <Input
        type="text"
        label="Nama Lengkap"
        name="name"
        maxLength={100}
        value={form.name}
        onChange={handleChange}
        error={errors.name}
      />
      <Input
        type="email"
        placeholder="you@example.com"
        label="Email"
        name="email"
        value={form.email}
        onChange={handleChange}
        error={errors.email}
      />
      <Input
        type="password"
        placeholder="minimal 8 karakter"
        label="Password"
        name="password"
        maxLength={72}
        value={form.password}
        onChange={handleChange}
        error={errors.password}
      />
      <Turnstile
        ref={turnstileRef}
        className=""
        siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY}
        onSuccess={setCaptchaToken}
        onExpire={() => setCaptchaToken(null)}
        onError={() => setCaptchaToken(null)}
        options={{ theme: "dark", size: "flexible" }}
      />

      <div className="w-full flex flex-col gap-1">
        <label className="flex items-start gap-2 cursor-pointer text-secondary/70 text-sm">
          <input
            type="checkbox"
            name="agreed"
            checked={agreed}
            onChange={handleAgreeChange}
            className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-current"
          />
          <span>
            Saya sudah membaca dan menyetujui{" "}
            <Link
              href="/privacy-policy"
              target="_blank"
              rel="noopener noreferrer"
              className="text-secondary underline"
            >
              syarat dan ketentuan
            </Link>
            .
          </span>
        </label>
        {errors.agreed && (
          <p className="text-red-500 text-sm">{errors.agreed}</p>
        )}
      </div>

      <Button
        type="submit"
        label={isPending ? "Memproses..." : "Coba Gratis 7 Hari"}
        disabled={isPending || !captchaToken || !agreed}
        className="w-full"
      />

      <p className="text-secondary text-center">
        -------- atau lanjut dengan --------
      </p>
      <GoogleButton
        onSuccess={(user) =>
          router.replace(user?.role === "SUPER_ADMIN" ? "/admin" : "/dashboard")
        }
      />

      <p className="text-secondary/70 text-center">
        Sudah punya akun?{" "}
        <Link href="/auth/login" className="text-secondary underline">
          masuk
        </Link>
      </p>
    </form>
  );
}
