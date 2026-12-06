"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link.js";
import Image from "next/image.js";
import { IoCloseCircleOutline } from "react-icons/io5";
import Button from "../../../../components/button.jsx";
import Input from "../../../../components/input-field.jsx";
import notify from "../../../../lib/notify.js";
import { normalizeApiError } from "../../../../lib/api/errors.js";
import { useResetPassword } from "../../../../features/auth/hooks.js";

// Setelah error ini, token sudah hangus (dipakai / kedaluwarsa / ditolak
// aturan password), jadi user harus minta link baru.
const LINK_DEAD_CODES = ["RESET_LINK_INVALID", "WEAK_PASSWORD"];

function ResetContent() {
  const dummy = { name: "potoassist", logo: "/assets/logo.webp" };
  const router = useRouter();
  const params = useSearchParams();
  const tokenHash = params.get("token_hash");
  const { mutate: reset, isPending } = useResetPassword();

  const [form, setForm] = useState({ password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [linkDead, setLinkDead] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (form.password.length < 8) next.password = "Password minimal 8 karakter";
    else if (form.password.length > 72)
      next.password = "Password maksimal 72 karakter";
    if (form.confirm !== form.password)
      next.confirm = "Konfirmasi password tidak sama";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isPending || !validate()) return;

    reset(
      { token_hash: tokenHash, password: form.password },
      {
        onSuccess: (data) => {
          notify.success(
            data?.message ??
              "Password berhasil diubah, silakan masuk dengan password baru",
          );
          router.replace("/auth/login");
        },
        onError: (err) => {
          const apiError = normalizeApiError(err);
          notify.error(apiError.message);
          if (LINK_DEAD_CODES.includes(apiError?.code)) setLinkDead(true);
        },
      },
    );
  };

  // Tanpa token, atau token sudah hangus
  if (!tokenHash || linkDead) {
    return (
      <div className="flex flex-col gap-4 w-full max-w-md px-4 py-8">
        <IoCloseCircleOutline className="mx-auto text-red-500 text-6xl" />
        <p className="text-secondary text-4xl pb-2 text-center font-normal">
          Link Tidak <span className="font-semibold">Bisa Dipakai.</span>
        </p>
        <p className="text-secondary/70 text-center pb-6">
          Link reset password sudah kedaluwarsa, sudah dipakai, atau tidak
          benar. Silakan minta link baru.
        </p>
        <Button
          type="button"
          className="w-full"
          label="Minta Link Baru"
          onClick={() => router.push("/auth/forgot-password")}
        />
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-4 w-full max-w-md px-4 py-8"
    >
      <Image
        alt={dummy.name}
        src={dummy.logo}
        width={50}
        height={50}
        className="mx-auto"
      />
      <p className="text-secondary text-4xl pb-8 text-center font-normal">
        Atur Ulang <span className="font-semibold">Password.</span>
      </p>

      <Input
        type="password"
        name="password"
        autoComplete="new-password"
        placeholder="minimal 8 karakter"
        label="Password Baru"
        maxLength={72}
        value={form.password}
        onChange={handleChange}
        error={errors.password}
        disabled={isPending}
      />
      <Input
        type="password"
        name="confirm"
        autoComplete="new-password"
        placeholder="ulangi password baru"
        label="Konfirmasi Password"
        maxLength={72}
        value={form.confirm}
        onChange={handleChange}
        error={errors.confirm}
        disabled={isPending}
      />

      <Button
        type="submit"
        label={isPending ? "Menyimpan..." : "Simpan Password"}
        disabled={isPending}
        className="w-full"
      />

      <p className="text-secondary/70 text-center">
        Ingat password?{" "}
        <Link href="/auth/login" className="text-secondary underline">
          masuk
        </Link>
      </p>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetContent />
    </Suspense>
  );
}
