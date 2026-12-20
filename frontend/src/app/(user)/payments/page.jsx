"use client";

import { useEffect, useState } from "react";
import { SettingsShell } from "../../../components/settings-ui.jsx";
import TableSection from "../../../components/table-section.jsx";
import DataTable from "../../../components/data-table.jsx";
import QueryState from "../../../components/query-state.jsx";
import Button from "../../../components/button.jsx";
import BankAccountFormModal from "../../../components/user/bank-account-form-modal.jsx";
import notify from "../../../lib/notify.js";
import { normalizeApiError } from "../../../lib/api/errors.js";
import { useBankAccounts } from "../../../features/user/bank-account/hooks.js";

// Batas rekening per akun, sama untuk semua plan (termasuk free). Kalau server memakai
// angka lain, kesalahannya tetap muncul sebagai BANK_ACCOUNT_LIMIT_REACHED.
const MAX_ACCOUNTS = 15;

export default function PaymentsPage() {
  const { data, isLoading, isFetching, error, refetch } = useBankAccounts();

  // account = null -> tambah, terisi -> ubah
  const [form, setForm] = useState({ open: false, account: null });

  const openCreate = () => setForm({ open: true, account: null });
  const openEdit = (account) => setForm({ open: true, account });
  const closeForm = () => setForm((prev) => ({ ...prev, open: false }));

  useEffect(() => {
    if (!error) return;
    notify.error(normalizeApiError(error).message);
  }, [error]);

  const count = data?.length ?? 0;
  const isFull = count >= MAX_ACCOUNTS;

  const columns = [
    { header: "Bank", key: "bank_name", align: "left", primary: true },
    { header: "Nomor", key: "account_number", align: "left" },
    { header: "Atas nama", key: "account_name", align: "left" },
    {
      header: "Aksi",
      actions: true,
      render: (row) => (
        <Button secondary label="Ubah" onClick={() => openEdit(row)} />
      ),
    },
  ];

  return (
    <SettingsShell wide>
      <TableSection>
        <QueryState
          isLoading={isLoading}
          data={data}
          onRetry={refetch}
          retrying={isFetching}
          message="Data rekening tidak bisa dimuat."
        >
          {() =>
            data.length === 0 ? (
              <p className="py-10 text-center text-secondary/70">
                Belum ada rekening. Tambahkan supaya pesan minta DP dan tagihan
                bisa menyertakan nomor tujuan transfer.
              </p>
            ) : (
              <div
                className={
                  isFetching ? "opacity-60 transition-opacity" : undefined
                }
              >
                <DataTable
                  accentHeader
                  columns={columns}
                  data={data}
                  rowKey={(row) => row.id}
                />
              </div>
            )
          }
        </QueryState>
      </TableSection>

      <BankAccountFormModal
        open={form.open}
        onClose={closeForm}
        account={form.account}
      />
    </SettingsShell>
  );
}
