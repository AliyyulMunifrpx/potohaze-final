"use client";

import Form from "../form.jsx";
import ResponsiveModal from "../responsive-modal.jsx";
import notify from "../../lib/notify.js";
import { normalizeApiError } from "../../lib/api/errors.js";
import { trim, maxLen } from "../../lib/validate.js";
import {
  useCreateWorkflow,
  useUpdateWorkflow,
} from "../../features/user/workflow/hooks.js";

// Tanpa item = tambah.
// Dengan item = edit.
export default function WorkflowModal({ open, onClose, item }) {
  const isEdit = Boolean(item);

  const { mutateAsync: createWorkflow } = useCreateWorkflow();
  const { mutateAsync: updateWorkflow } = useUpdateWorkflow();

  const handleSubmit = async (v) => {
    const name = trim(v.name);

    if (isEdit && name === item.name) {
      onClose();
      return;
    }

    try {
      if (isEdit) {
        await updateWorkflow({
          id: item.id,
          name,
        });

        notify.success("Tahap alur kerja diperbarui");
      } else {
        await createWorkflow(name);

        notify.success("Tahap alur kerja ditambahkan");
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
      title={isEdit ? "Ubah Tahap alur kerja" : "Tahap alur kerja Baru"}
      size="sm"
    >
      <Form
        key={item?.id ?? "new"}
        initialValues={{
          name: item?.name ?? "",
        }}
        submitLabel={isEdit ? "Simpan perubahan" : "Tambah tahap"}
        cancelLabel="Batal"
        onCancel={onClose}
        onSubmit={handleSubmit}
        fields={[
          {
            name: "name",
            label: "Nama Tahap",
            placeholder: "Contoh: Editing",
            required: true,
            validate: maxLen(100),
            hint: isEdit
              ? "Mengubah nama tidak mengubah progres booking"
              : "Tahap baru otomatis ditambahkan ke semua booking yang sudah ada kecuali yang sudah selesai atau dibatalkna",
          },
        ]}
      />
    </ResponsiveModal>
  );
}
