"use client";

import { useState } from "react";
import ResponsiveModal from "../responsive-modal.jsx";
import ConfirmModal from "../confirm-modal.jsx";
import Form from "../form.jsx"; // sesuaikan path
import Button from "../button.jsx";
import notify from "../../lib/notify.js";
import { normalizeApiError } from "../../lib/api/errors.js";
import { toFormError } from "../../lib/form-errors.js";
import {
  NO_CHANGES,
  bankAccountFields,
  bankValues,
  diffBank,
} from "../../lib/settings-fields.js";
import {
  useCreateBankAccount,
  useUpdateBankAccount,
  useDeleteBankAccount,
} from "../../features/user/bank-account/hooks.js";

/*
  account = null  -> tambah rekening
  account = {...} -> ubah / hapus rekening itu
*/
export default function BankAccountFormModal({ open, onClose, account }) {
  const isEdit = Boolean(account);

  const createMutation = useCreateBankAccount();
  const updateMutation = useUpdateBankAccount();
  const deleteMutation = useDeleteBankAccount();

  const [confirmDelete, setConfirmDelete] = useState(false);

  // Saat edit hanya field yang berubah yang dikirim
  const handleSubmit = async (values) => {
    const payload = diffBank(account, values);
    if (isEdit && Object.keys(payload).length === 0)
      throw new Error(NO_CHANGES);

    try {
      if (isEdit) {
        await updateMutation.mutateAsync({ id: account.id, payload });
      } else {
        await createMutation.mutateAsync(payload);
      }
    } catch (error) {
      const formError = toFormError(error);
      notify.error(formError.message);
      throw formError;
    }

    notify.success(
      isEdit
        ? "Rekening berhasil diperbarui."
        : "Rekening berhasil ditambahkan.",
    );
    onClose?.();
  };

  const handleDelete = async () => {
    if (!account) return;

    try {
      await deleteMutation.mutateAsync({ id: account.id });

      setConfirmDelete(false);
      notify.success("Rekening berhasil dihapus.");
      onClose?.();
    } catch (error) {
      setConfirmDelete(false);
      notify.error(normalizeApiError(error).message);
    }
  };

  return (
    <>
      <ResponsiveModal
        open={open}
        onClose={onClose}
        title={isEdit ? "Ubah Rekening" : "Tambah Rekening"}
      >
        {/* Dirender hanya saat terbuka, jadi isian selalu mulai dari awal */}
        {open && (
          <div className="flex flex-col gap-4">
            <Form
              key={account?.id ?? "new"}
              fields={bankAccountFields()}
              initialValues={bankValues(account)}
              onSubmit={handleSubmit}
              submitLabel="Simpan"
              cancelLabel="Batal"
              onCancel={onClose}
            />

            {isEdit && (
              <div className="flex border-t border-secondary/15 pt-4">
                <Button
                  type="button"
                  secondary
                  label="Hapus rekening"
                  disabled={deleteMutation.isPending}
                  onClick={() => setConfirmDelete(true)}
                />
              </div>
            )}
          </div>
        )}
      </ResponsiveModal>

      <ConfirmModal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Hapus rekening?"
        message={`Rekening ${account?.bank_name ?? ""} ${account?.account_number ?? ""} akan dihapus. Pesan chat berikutnya tidak lagi memuatnya, pesan yang sudah dikirim tidak berubah.`}
        confirmLabel="Hapus"
        busyLabel="Menghapus..."
        onConfirm={handleDelete}
      />
    </>
  );
}
