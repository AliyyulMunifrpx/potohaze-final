"use client";

import Form from "../form.jsx";
import ResponsiveModal from "../responsive-modal.jsx";
import notify from "../../lib/notify.js";
import { normalizeApiError } from "../../lib/api/errors.js";
import { trim, maxLen } from "../../lib/validate.js";
import {
  useCreateAdditionalCost,
  useUpdateAdditionalCost,
} from "../../features/user/additional-cost/hooks.js";

// Tanpa `item` = tambah baru. Dengan `item` ({ id, name }) = ubah nama.
export default function AdditionalCostModal({ open, onClose, item }) {
  const isEdit = Boolean(item);
  const { mutateAsync: createCost } = useCreateAdditionalCost();
  const { mutateAsync: updateCost } = useUpdateAdditionalCost();

  const handleSubmit = async (v) => {
    const name = trim(v.name);

    // Tidak ada yang berubah, tidak perlu request
    if (isEdit && name === item.name) {
      onClose();
      return;
    }

    try {
      if (isEdit) {
        await updateCost({ id: item.id, name });
        notify.success("Biaya tambahan diperbarui");
      } else {
        await createCost(name);
        notify.success("Biaya tambahan ditambahkan");
      }
      onClose();
    } catch (err) {
      const apiError = normalizeApiError(err);
      notify.error(apiError.message);
    }
  };

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      title={isEdit ? "Ubah Biaya Tambahan" : "Biaya Tambahan Baru"}
      size="sm"
    >
      {/* key: form dibuat ulang per item, jadi isinya tidak terbawa antar item */}
      <Form
        key={item?.id ?? "new"}
        initialValues={{ name: item?.name ?? "" }}
        submitLabel={isEdit ? "Simpan perubahan" : "Tambah biaya"}
        cancelLabel="Batal"
        onCancel={onClose}
        onSubmit={handleSubmit}
        fields={[
          {
            name: "name",
            label: "Nama Biaya",
            placeholder: "Cetak foto",
            required: true,
            validate: maxLen(100),
            hint: isEdit
              ? "Nama baru digunakan untuk booking baru, booking lama tetap menggunakan nama sebelumnya"
              : "Harganya diisi per booking, bukan di sini",
          },
        ]}
      />
    </ResponsiveModal>
  );
}
