"use client";

import Form from "../form.jsx";
import ResponsiveModal from "../responsive-modal.jsx";
import notify from "../../lib/notify.js";
import { normalizeApiError } from "../../lib/api/errors.js";
import {
  useCreateModalTemplate,
  useUpdateModalTemplate,
} from "../../features/user/modal-template/hooks.js";
import { trim, maxLen } from "../../lib/validate.js";
import { formatRupiahInput, parseRupiahInput } from "../../lib/format.js";

export default function ModalTemplateModal({ open, onClose, item }) {
  const isEdit = Boolean(item);

  const { mutateAsync: createItem } = useCreateModalTemplate();
  const { mutateAsync: updateItem } = useUpdateModalTemplate();

  const handleSubmit = async (values) => {
    const name = trim(values.name);
    const amount = parseRupiahInput(values.amount) ?? 0;
    const payload = { name, amount };

    if (isEdit) {
      const changed = {};

      if (name !== item.name) changed.name = name;
      if (amount !== item.amount) changed.amount = amount;

      if (Object.keys(changed).length === 0) {
        onClose();
        return;
      }
    }

    try {
      if (isEdit) {
        const changed = {};

        if (name !== item.name) changed.name = name;
        if (amount !== item.amount) changed.amount = amount;

        await updateItem({ id: item.id, payload: changed });
        notify.success("Template modal diperbarui");
      } else {
        await createItem(payload);
        notify.success("Template modal ditambahkan");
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
      title={isEdit ? "Ubah Template Modal" : "Template Modal Baru"}
      size="sm"
    >
      <Form
        key={item?.id ?? "new"}
        initialValues={{
          name: item?.name ?? "",
          amount: formatRupiahInput(item?.amount ?? 0),
        }}
        submitLabel={isEdit ? "Simpan perubahan" : "Tambah template"}
        cancelLabel="Batal"
        onCancel={onClose}
        onSubmit={handleSubmit}
        fields={[
          {
            name: "name",
            label: "Nama Template",
            placeholder: "Uang bensin",
            required: true,
            validate: maxLen(150),
            hint: "Nama modal yang akan digunakan pada booking",
          },
          {
            name: "amount",
            label: "Nominal Bawaan (Rp)",
            type: "text",
            inputMode: "numeric",
            placeholder: "Rp 0",
            format: formatRupiahInput,
            validate: (value) => {
              const amount = parseRupiahInput(value) ?? 0;

              if (amount > 500_000_000) {
                return "Nominal maksimal Rp500.000.000";
              }

              return "";
            },
            hint: "Boleh dikosongkan atau diisi 0. Maksimal Rp500.000.000",
          },
        ]}
      />
    </ResponsiveModal>
  );
}
