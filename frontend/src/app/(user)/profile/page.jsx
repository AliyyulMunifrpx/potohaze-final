"use client";

import Link from "next/link";
import {
  SettingsShell,
  SettingsSection,
} from "../../../components/settings-ui.jsx";
import QueryState from "../../../components/query-state.jsx";
import Form from "../../../components/form.jsx"; // sesuaikan path
import ImageUploader from "../../../components/image-uploader.jsx";
import notify from "../../../lib/notify.js";
import { normalizeApiError } from "../../../lib/api/errors.js";
import { toFormError } from "../../../lib/form-errors.js";
import { initials } from "../../../lib/settings-utils.js";
import {
  DEFAULT_TIMEZONE,
  NO_CHANGES,
  profileFields,
  profileValues,
  diffProfile,
} from "../../../lib/settings-fields.js";
import { useMe } from "../../../features/auth/hooks.js";
import {
  useUpdateProfile,
  useUploadAvatar,
  useDeleteAvatar,
} from "../../../features/user/hooks.js";

function ProfileForm({ user }) {
  const updateMutation = useUpdateProfile();
  const uploadMutation = useUploadAvatar();
  const deleteMutation = useDeleteAvatar();

  const currentZone = user.timezone ?? DEFAULT_TIMEZONE;
  const avatarBusy = uploadMutation.isPending || deleteMutation.isPending;

  // Form menampilkan error yang dilempar dari sini di bawah form
  const handleSubmit = async (values) => {
    const payload = diffProfile(user, values);
    if (Object.keys(payload).length === 0) throw new Error(NO_CHANGES);

    try {
      await updateMutation.mutateAsync(payload);
    } catch (error) {
      const formError = toFormError(error);
      notify.error(formError.message);
      throw formError;
    }

    notify.success("Profil berhasil disimpan.");
  };

  const handleUpload = async (file) => {
    try {
      await uploadMutation.mutateAsync(file);
      notify.success("Foto profil diperbarui.");
    } catch (error) {
      notify.error(normalizeApiError(error).message);
    }
  };

  const handleRemove = async () => {
    try {
      await deleteMutation.mutateAsync();
      notify.success("Foto profil dihapus.");
    } catch (error) {
      notify.error(normalizeApiError(error).message);
    }
  };

  return (
    <>
      <SettingsSection title="Foto profil">
        <ImageUploader
          label="Foto profil"
          shape="circle"
          imageUrl={user.avatar_url}
          fallback={initials(user.name)}
          busy={avatarBusy}
          onUpload={handleUpload}
          onRemove={handleRemove}
        />
      </SettingsSection>

      <SettingsSection
        title="Data diri"
        description="Nama dan zona waktu akun Anda."
      >
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-sm font-medium">Email</span>
          <p className="break-words text-secondary/80">{user.email}</p>
          <Link
            href="/account"
            className="w-fit text-sm text-accent hover:underline"
          >
            Ubah email atau kata sandi
          </Link>
        </div>

        {/* key: form ikut berubah kalau data tersimpan berubah, tanpa mengganggu ketikan */}
        <Form
          key={`${user.name}|${currentZone}`}
          fields={profileFields(currentZone)}
          initialValues={profileValues(user)}
          onSubmit={handleSubmit}
          submitLabel="Simpan"
        />
      </SettingsSection>
    </>
  );
}

export default function ProfilePage() {
  const { data: user, isLoading, isFetching, refetch } = useMe();

  return (
    <SettingsShell>
      <QueryState
        isLoading={isLoading}
        data={user}
        onRetry={refetch}
        retrying={isFetching}
        message="Data profil tidak bisa dimuat."
      >
        {(user) => <ProfileForm key={user.id} user={user} />}
      </QueryState>
    </SettingsShell>
  );
}
