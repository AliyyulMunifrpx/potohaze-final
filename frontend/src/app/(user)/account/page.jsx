"use client";

import { useState } from "react";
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
import { fieldError, toFormError } from "../../../lib/form-errors.js";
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

function EmailSection({ email }) {
  const changeMutation = useChangeEmail();
  const [sentTo, setSentTo] = useState(null);

  const handleSubmit = async (values) => {
    const same = checkNewEmail(email, values.email);
    if (same) throw fieldError("email", same);

    const next = trim(values.email);

    try {
      await changeMutation.mutateAsync(next);
    } catch (error) {
      throw toFormError(error, { EMAIL_ALREADY_EXIST: { field: "email" } });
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

      {sentTo && (
        <p
          role="status"
          className="rounded-lg border border-secondary/15 bg-surface p-3 text-sm"
        >
          Kami mengirim tautan konfirmasi ke email lama dan ke {sentTo}. Email
          akun baru berganti setelah <strong>keduanya</strong> dikonfirmasi.
        </p>
      )}

      <Form
        fields={emailFields()}
        onSubmit={handleSubmit}
        submitLabel="Kirim konfirmasi"
        resetOnSuccess
      />
    </SettingsSection>
  );
}

const GOOGLE_ONLY_TEXT =
  "Akun ini masuk lewat Google, jadi tidak punya kata sandi dan tidak ada yang perlu diganti di sini. Keamanan akun dikelola lewat akun Google Anda.";

function PasswordSection({ user }) {
  const changeMutation = useChangePassword();

  // Diisi kalau server menjawab PASSWORD_NOT_SET padahal /users/me belum memberi tahu
  const [noPassword, setNoPassword] = useState(false);

  const handleSubmit = async (values) => {
    try {
      await changeMutation.mutateAsync({
        currentPassword: values.current_password,
        newPassword: values.new_password,
      });
    } catch (error) {
      // Akun Google: ganti form dengan penjelasan, jangan tampilkan sebagai kegagalan
      if (normalizeApiError(error).code === "PASSWORD_NOT_SET") {
        setNoPassword(true);
        return;
      }

      // Kalau backend memakai ulang kode login untuk password lama yang salah,
      // pesan "Email atau kata sandi salah" menyesatkan di halaman ini.
      throw toFormError(error, {
        INCORRECT_EMAIL_OR_PASSWORD: {
          field: "current_password",
          message: "Kata sandi lama salah.",
        },
      });
    }

    notify.success("Kata sandi diganti. Perangkat lain otomatis keluar.");
  };

  if (passwordState(user) === "not_set" || noPassword) {
    return (
      <SettingsSection title="Kata sandi">
        <p
          role="status"
          className="rounded-lg border border-secondary/15 bg-surface p-3 text-sm"
        >
          {GOOGLE_ONLY_TEXT}
        </p>
      </SettingsSection>
    );
  }

  return (
    <SettingsSection
      title="Kata sandi"
      description="Hanya untuk akun yang masuk dengan email dan kata sandi. Kalau Anda masuk lewat Google, akun ini tidak punya kata sandi."
    >
      <p className="text-sm text-secondary/60">
        Setelah diganti, perangkat lain otomatis keluar. Perangkat ini tetap
        masuk.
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
            <EmailSection email={user.email} />
            <PasswordSection user={user} />
          </>
        )}
      </QueryState>
    </SettingsShell>
  );
}
