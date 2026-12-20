"use client";

import { useState } from "react";
import Link from "next/link";
import {
  SettingsShell,
  SettingsSection,
} from "../../../components/settings-ui.jsx";
import QueryState from "../../../components/query-state.jsx";
import Form from "../../../components/form.jsx"; // sesuaikan path
import notify from "../../../lib/notify.js";
import { normalizeApiError } from "../../../lib/api/errors.js";
import { passwordState } from "../../../lib/settings-utils.js";
import { trim } from "../../../lib/validate.js";
import { fieldError } from "../../../lib/form-errors.js";
import {
  emailFields,
  checkNewEmail,
  passwordFields,
} from "../../../lib/settings-fields.js";
import { useMe } from "../../../features/auth/hooks.js";
import {
  useChangeEmail,
  useChangePassword,
} from "../../../features/user/hooks.js";

// Halaman "Lupa password" (satu-satunya cara akun Google membuat password). Sesuaikan route
// dan cara email diteruskan ke halaman itu.
const FORGOT_PASSWORD_PATH = "/auth/forgot-password";

// Aturan akun: `auth` dari /me. can_change_email = !has_google, can_change_password = has_password.
// Kalau backend belum mengirim `auth`, jatuh ke perilaku lama (cek password lewat passwordState)
// dan email dianggap boleh diganti; server tetap menolak dengan EMAIL_MANAGED_BY_GOOGLE.
function accountAbilities(user) {
  const auth = user?.auth;

  return {
    canChangeEmail: auth ? auth.can_change_email : true,
    canChangePassword: auth
      ? auth.can_change_password
      : passwordState(user) !== "not_set",
  };
}

const GOOGLE_EMAIL_TEXT =
  "Email akun ini terhubung dengan Google, jadi tidak bisa diganti dari sini. Kalau ingin memakai email lain, masuk dengan akun Google lain.";

function EmailSection({ user }) {
  const { email } = user;
  const changeMutation = useChangeEmail();
  const [sentTo, setSentTo] = useState(null);

  // Diisi kalau server menjawab EMAIL_MANAGED_BY_GOOGLE padahal /me belum memberi tahu
  const [managedByGoogle, setManagedByGoogle] = useState(false);

  const locked = !accountAbilities(user).canChangeEmail || managedByGoogle;

  const handleSubmit = async (values) => {
    const same = checkNewEmail(email, values.email);
    if (same) throw fieldError("email", same);

    const next = trim(values.email);

    try {
      await changeMutation.mutateAsync(next);
    } catch (error) {
      const apiError = normalizeApiError(error);

      // Akun Google: ganti form dengan penjelasan, jangan tampilkan sebagai kegagalan
      if (apiError.code === "EMAIL_MANAGED_BY_GOOGLE") {
        setManagedByGoogle(true);
        return;
      }

      // Gagal: jangan lanjut ke pesan "konfirmasi terkirim"
      notify.error(apiError.message);
      return false;
    }

    setSentTo(next);
  };

  return (
    <SettingsSection
      title="Email"
      description="Email sekarang dipakai untuk masuk dan menerima notifikasi."
    >
      <div className="flex min-w-0 flex-col gap-1">
        <span className="text-sm font-medium">Email sekarang</span>
        <p className="break-words text-secondary/80">{email}</p>
      </div>

      {locked ? (
        <p
          role="status"
          className="rounded-lg border border-secondary/15 bg-surface p-3 text-sm"
        >
          {GOOGLE_EMAIL_TEXT}
        </p>
      ) : (
        <>
          {sentTo && (
            <p
              role="status"
              className="rounded-lg border border-secondary/15 bg-surface p-3 text-sm"
            >
              Kami mengirim tautan konfirmasi ke email lama dan ke {sentTo}.
              Email akun baru berganti setelah <strong>keduanya</strong>{" "}
              dikonfirmasi. Sebelum itu, masuk tetap memakai email lama.
            </p>
          )}

          <Form
            fields={emailFields()}
            onSubmit={handleSubmit}
            submitLabel="Kirim konfirmasi"
            resetOnSuccess
          />
        </>
      )}
    </SettingsSection>
  );
}

function PasswordSection({ user }) {
  const changeMutation = useChangePassword();

  // Diisi kalau server menjawab PASSWORD_NOT_SET padahal /me belum memberi tahu
  const [noPassword, setNoPassword] = useState(false);

  const canChange = accountAbilities(user).canChangePassword && !noPassword;

  const handleSubmit = async (values) => {
    let result;

    try {
      result = await changeMutation.mutateAsync({
        currentPassword: values.current_password,
        newPassword: values.new_password,
      });
    } catch (error) {
      const apiError = normalizeApiError(error);

      // Akun Google saja: ganti form dengan penjelasan, jangan tampilkan sebagai kegagalan
      if (apiError.code === "PASSWORD_NOT_SET") {
        setNoPassword(true);
        return;
      }

      // Gagal (password lama salah, password baru lemah / sama, terlalu sering mencoba, dst):
      // jangan lanjut ke toast sukses. Pesannya sudah ramah dari normalizeApiError.
      notify.error(apiError.message);
      return false;
    }

    // other_sessions_signed_out: false = password berubah, tapi session lain gagal dicabut
    const signedOut =
      result?.other_sessions_signed_out ??
      result?.data?.other_sessions_signed_out;

    notify.success(
      signedOut === false
        ? "Kata sandi diganti, tetapi perangkat lain belum berhasil dikeluarkan."
        : "Kata sandi diganti. Perangkat lain otomatis keluar.",
    );
  };

  if (!canChange) {
    return (
      <SettingsSection title="Kata sandi">
        <div
          role="status"
          className="flex flex-col gap-2 rounded-lg border border-secondary/15 bg-surface p-3 text-sm"
        >
          <p>
            Akun ini masuk lewat Google dan belum punya kata sandi. Kalau ingin
            membuatnya, gunakan Lupa password. Setelah itu Anda bisa masuk lewat
            Google maupun dengan email dan kata sandi.
          </p>
          <Link
            href={`${FORGOT_PASSWORD_PATH}?email=${encodeURIComponent(user.email)}`}
            className="w-fit text-accent underline"
          >
            Buat kata sandi lewat Lupa password
          </Link>
        </div>
      </SettingsSection>
    );
  }

  return (
    <SettingsSection
      title="Kata sandi"
      description="Untuk akun yang punya kata sandi (email dan kata sandi, atau gabungan dengan Google)."
    >
      <p className="text-sm text-secondary/60">
        Setelah diganti, perangkat lain otomatis keluar. Perangkat ini tetap
        masuk. Lupa kata sandi lama? Gunakan{" "}
        <Link
          href={`${FORGOT_PASSWORD_PATH}?email=${encodeURIComponent(user.email)}`}
          className="text-accent underline"
        >
          Lupa password
        </Link>
        .
      </p>

      <Form
        fields={passwordFields()}
        onSubmit={handleSubmit}
        submitLabel="Ganti kata sandi"
        resetOnSuccess
      />
    </SettingsSection>
  );
}

export default function AccountPage() {
  const { data: user, isLoading, isFetching, refetch } = useMe();

  return (
    <SettingsShell>
      <QueryState
        isLoading={isLoading}
        data={user}
        onRetry={refetch}
        retrying={isFetching}
        message="Data akun tidak bisa dimuat."
      >
        {(user) => (
          <>
            <EmailSection user={user} />
            <PasswordSection user={user} />
          </>
        )}
      </QueryState>
    </SettingsShell>
  );
}
