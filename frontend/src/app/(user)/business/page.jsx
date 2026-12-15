"use client";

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
  NO_CHANGES,
  businessFields,
  businessValues,
  businessKey,
  diffBusiness,
} from "../../../lib/settings-fields.js";
import {
  useBusiness,
  useUpdateBusiness,
  useUploadBusinessLogo,
  useDeleteBusinessLogo,
} from "../../../features/user/business/hooks.js";

function BusinessForm({ business }) {
  const updateMutation = useUpdateBusiness();
  const uploadMutation = useUploadBusinessLogo();
  const deleteMutation = useDeleteBusinessLogo();

  const logoBusy = uploadMutation.isPending || deleteMutation.isPending;

  const handleSubmit = async (values) => {
    const payload = diffBusiness(business, values);
    if (Object.keys(payload).length === 0) throw new Error(NO_CHANGES);

    try {
      await updateMutation.mutateAsync(payload);
    } catch (error) {
      const formError = toFormError(error);

      notify.error(formError.message);
      throw formError;
    }

    notify.success("Data usaha berhasil disimpan.");
  };

  const handleUpload = async (file) => {
    try {
      await uploadMutation.mutateAsync(file);
      notify.success("Logo diperbarui.");
    } catch (error) {
      notify.error(normalizeApiError(error).message);
    }
  };

  const handleRemove = async () => {
    try {
      await deleteMutation.mutateAsync();
      notify.success("Logo dihapus.");
    } catch (error) {
      notify.error(normalizeApiError(error).message);
    }
  };

  return (
    <>
      <SettingsSection
        title="Logo"
        description="Tampil di halaman tracking untuk klien."
      >
        <ImageUploader
          label="Logo usaha"
          shape="square"
          imageUrl={business.logo_url}
          fallback={initials(business.business_name)}
          busy={logoBusy}
          onUpload={handleUpload}
          onRemove={handleRemove}
        />
      </SettingsSection>

      <SettingsSection
        title="Data usaha"
        description="Klien hanya melihat nama usaha, logo, dan WhatsApp (di halaman tracking). Sosmed, alamat, dan link Google tidak ikut tampil."
      >
        {/* key: setelah simpan, form menampilkan nilai versi server (sudah dirapikan).
            Hanya berubah kalau field-nya yang berubah, bukan saat logo diganti. */}
        <Form
          key={businessKey(business)}
          fields={businessFields()}
          initialValues={businessValues(business)}
          columns={2}
          onSubmit={handleSubmit}
          submitLabel="Simpan"
        />
      </SettingsSection>
    </>
  );
}

export default function BusinessPage() {
  const { data, isLoading, isFetching, refetch } = useBusiness();

  return (
    <SettingsShell>
      <QueryState
        isLoading={isLoading}
        data={data}
        onRetry={refetch}
        retrying={isFetching}
        message="Data usaha tidak bisa dimuat."
      >
        {(business) => <BusinessForm business={business} />}
      </QueryState>
    </SettingsShell>
  );
}
