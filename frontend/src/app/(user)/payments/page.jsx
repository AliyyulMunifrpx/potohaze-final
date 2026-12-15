"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SettingsShell } from "../../../components/settings-ui.jsx";
import TableSection from "../../../components/table-section.jsx";
import DataTable from "../../../components/data-table.jsx";
import QueryState from "../../../components/query-state.jsx";
import Button from "../../../components/button.jsx";
import BankAccountFormModal from "../../../components/user/bank-account-form-modal.jsx";
import notify from "../../../lib/notify.js";
import { normalizeApiError } from "../../../lib/api/errors.js";
import { usesProQuota } from "../../../lib/settings-utils.js";
import { useBankAccounts } from "../../../features/user/bank-account/hooks.js";
import { useSubscription } from "../../../features/user/subscription/hooks.js";

// Batas dari dokumen. Kalau server memakai angka lain, kesalahannya tetap
// muncul sebagai BANK_ACCOUNT_LIMIT_REACHED.
const MAX_ACCOUNTS = 10;

export default function PaymentsPage() {
  const { data, isLoading, isFetching, error, refetch } = useBankAccounts();
  const { data: sub } = useSubscription();

  // Membaca selalu boleh; menambah, mengubah, dan menghapus butuh trial atau PRO aktif.
  // Selama status belum dimuat dianggap boleh, supaya tombol tidak berkedip nonaktif.
  const canWrite = !sub || usesProQuota(sub);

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
        <Button
          secondary
          label="Ubah"
          disabled={!canWrite}
          onClick={() => openEdit(row)}
        />
      ),
    },
  ];

  return (
    <SettingsShell wide>
      <TableSection
        actions={[
          {
            label: "+ Rekening",
            onClick: openCreate,
            disabled: !data || isFull || !canWrite,
          },
        ]}
      >
        <p className="text-sm text-secondary/60">
          Rekening ini muncul di pesan chat lewat placeholder {"{rekening}"},
          satu baris per rekening.{" "}
          {data ? `${count}/${MAX_ACCOUNTS} rekening.` : ""}
          {isFull && " Batas tercapai, hapus satu untuk menambah."}
        </p>

        {!canWrite && (
          <p
            role="status"
            className="rounded-lg border border-accent/40 bg-accent/10 p-3 text-sm"
          >
            Menambah, mengubah, atau menghapus rekening butuh trial atau PRO
            aktif.{" "}
            <Link href="/subscriptions" className="text-accent underline">
              Lihat langganan
            </Link>
          </p>
        )}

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
