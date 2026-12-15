"use client";

// Taruh sebagai app/admin/users/page.jsx
// Jumlah "../" di import mengikuti kedalaman folder; sesuaikan kalau berbeda.

import { useEffect, useState } from "react";
import AdminStatsCards from "../../../../components/admin/admin-stats-cards.jsx";
import DataTable from "../../../../components/data-table.jsx";
import TableSection from "../../../../components/table-section.jsx";
import UniversalTag from "../../../../components/tag.jsx";
import Button from "../../../../components/button.jsx";
import ConfirmModal from "../../../../components/confirm-modal.jsx";
import notify from "../../../../lib/notify.js";
import { normalizeApiError } from "../../../../lib/api/errors.js";
import { formatDate } from "../../../../lib/format.js";
import { useMe } from "../../../../features/auth/hooks.js";
import {
  useAdminUsers,
  useUpdateUserStatus,
} from "../../../../features/admin/users/hooks.js";

const LIMIT = 20;
const DEBOUNCE_MS = 400;

export default function AdminUsersPage() {
  const { data: me } = useMe();
  const timeZone = me?.timezone ?? "Asia/Jakarta";
  const [searchInput, setSearchInput] = useState(""); // isi kolom cari (langsung)
  const [search, setSearch] = useState(""); // dikirim ke server setelah jeda ketik
  const [page, setPage] = useState(1);

  // Debounce: request baru dikirim setelah berhenti mengetik; hasil baru selalu mulai dari halaman 1.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data, isLoading, isFetching, error, refetch } = useAdminUsers({
    page,
    limit: LIMIT,
    search,
  });

  useEffect(() => {
    if (!error) return;
    notify.error(normalizeApiError(error).message);
  }, [error]);

  const users = data?.data ?? [];
  const paging = data?.paging;
  const totalPages = Math.max(1, paging?.total_pages ?? 1);

  // Suspend: konfirmasi dulu (ConfirmModal mengunci tombolnya sendiri selama onConfirm berjalan, jadi
  // pakai mutateAsync dan error ditangani di sini). Mengaktifkan lagi langsung tanpa konfirmasi.
  const [toSuspend, setToSuspend] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const { mutateAsync: updateStatus } = useUpdateUserStatus();

  const changeStatus = async (user, isActive) => {
    setBusyId(user.id);
    try {
      await updateStatus({ id: user.id, is_active: isActive });
      notify.success(isActive ? "User diaktifkan" : "User dinonaktifkan");
    } catch (err) {
      notify.error(normalizeApiError(err).message);
    } finally {
      setBusyId(null);
    }
  };

  const confirmSuspend = async () => {
    if (!toSuspend) return;
    await changeStatus(toSuspend, false);
    setToSuspend(null);
  };

  const columns = [
    {
      header: "No",
      render: (_, i) => (page - 1) * LIMIT + i + 1,
      className: "w-12",
      hideOnMobile: true,
    },
    {
      header: "Nama",
      align: "left",
      primary: true,
      render: (user) => (
        <div className="flex flex-col">
          <span>{user.name}</span>
          <span className="text-xs font-normal text-secondary/60">
            {user.email}
          </span>
        </div>
      ),
    },
    {
      header: "Usaha",
      align: "left",
      render: (user) => user.business_name || "-",
    },
    {
      header: "Status",
      render: (user) =>
        user.is_active ? (
          <UniversalTag success>Aktif</UniversalTag>
        ) : (
          <UniversalTag danger>Nonaktif</UniversalTag>
        ),
    },
    {
      header: "Login terakhir",
      render: (user) =>
        user.last_login_at ? (
          <div className="flex flex-col">
            <span>{formatDate(user.last_login_at, timeZone)}</span>
            <span className="text-xs text-secondary/60">
              {new Date(user.last_login_at).toLocaleTimeString("id-ID", {
                hour: "2-digit",
                minute: "2-digit",
                timeZone,
              })}
            </span>
          </div>
        ) : (
          "Belum pernah login"
        ),
    },
    {
      header: "Bergabung",
      render: (user) => formatDate(user.created_at, timeZone),
    },
    {
      header: "Aksi",
      actions: true,
      render: (user) =>
        user.is_active ? (
          <Button
            type="button"
            secondary
            label="Nonaktifkan"
            className="bg-secondary/5 text-destructive"
            disabled={busyId === user.id}
            onClick={() => setToSuspend(user)}
          />
        ) : (
          <Button
            type="button"
            label={busyId === user.id ? "Memproses..." : "Aktifkan"}
            disabled={busyId === user.id}
            onClick={() => changeStatus(user, true)}
          />
        ),
    },
  ];

  return (
    <div className="flex min-h-full w-full flex-col gap-2 bg-surface">
      <AdminStatsCards />

      <TableSection
        filters={[]}
        search={{
          value: searchInput,
          onChange: setSearchInput,
          placeholder: "cari nama, email, atau nama usaha ....",
        }}
        page={Math.min(page, totalPages)}
        totalPages={totalPages}
        onPageChange={setPage}
      >
        {isLoading ? (
          <div
            className="flex flex-col gap-2 rounded-xl bg-primary p-4"
            aria-busy="true"
          >
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-12 animate-pulse rounded-xl bg-secondary/10"
              />
            ))}
          </div>
        ) : !data ? (
          <div className="flex flex-col items-center gap-4 py-10">
            <p className="text-secondary/70">Data user tidak bisa dimuat.</p>
            <div className="w-full max-w-xs">
              <Button
                type="button"
                label="Coba Lagi"
                disabled={isFetching}
                onClick={() => refetch()}
              />
            </div>
          </div>
        ) : users.length === 0 ? (
          <p className="py-10 text-center text-secondary/70">
            {search ? "Tidak ada user yang cocok." : "Belum ada user."}
          </p>
        ) : (
          <div
            className={`transition-opacity ${isFetching ? "opacity-60" : ""}`}
          >
            <DataTable
              accentHeader
              columns={columns}
              data={users}
              rowKey={(user) => user.id}
            />
          </div>
        )}
      </TableSection>

      <ConfirmModal
        open={Boolean(toSuspend)}
        onClose={() => setToSuspend(null)}
        title="Nonaktifkan user?"
        message={`${toSuspend?.name ?? "User ini"} (${toSuspend?.email ?? ""}) tidak akan bisa login atau mengakses apa pun. Kalau sedang login, request berikutnya langsung ditolak. Kamu bisa mengaktifkannya lagi kapan saja.`}
        confirmLabel="Nonaktifkan"
        onConfirm={confirmSuspend}
      />
    </div>
  );
}
