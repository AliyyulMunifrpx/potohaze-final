"use client";

import Form from "../form.jsx";
import ResponsiveModal from "../responsive-modal.jsx";
import notify from "../../lib/notify.js";
import { normalizeApiError } from "../../lib/api/errors.js";
import { trim, maxLen } from "../../lib/validate.js";
import {
  useCreateChecklistItem,
  useUpdateChecklistItem,
} from "../../features/user/checklist/hooks.js";

// Tanpa `item` = tambah baru. Dengan `item` ({ id, title }) = ubah judul.
export default function ChecklistModal({ open, onClose, item }) {
  const isEdit = Boolean(item);
  const { mutateAsync: createItem } = useCreateChecklistItem();
  const { mutateAsync: updateItem } = useUpdateChecklistItem();

  const handleSubmit = async (v) => {
    const title = trim(v.title);

    // Tidak ada yang berubah, tidak perlu request
    if (isEdit && title === item.title) {
      onClose();
      return;
    }

    try {
      if (isEdit) {
        await updateItem({ id: item.id, title });
        notify.success("Item checklist diperbarui");
      } else {
        await createItem(title);
        notify.success("Item checklist ditambahkan");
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
      title={isEdit ? "Ubah Item Checklist" : "Item Checklist Baru"}
      size="sm"
    >
      {/* key: form dibuat ulang per item, jadi isinya tidak terbawa antar item */}
      <Form
        key={item?.id ?? "new"}
        initialValues={{ title: item?.title ?? "" }}
        submitLabel={isEdit ? "Simpan perubahan" : "Tambah item"}
        cancelLabel="Batal"
        onCancel={onClose}
        onSubmit={handleSubmit}
        fields={[
          {
            name: "title",
            label: "Judul Item",
            placeholder: "Tripod",
            required: true,
            validate: maxLen(150),
            hint: isEdit
              ? "Booking yang sudah ada tidak ikut berubah"
              : "Item baru masuk di urutan paling bawah",
          },
        ]}
      />
    </ResponsiveModal>
  );
}
