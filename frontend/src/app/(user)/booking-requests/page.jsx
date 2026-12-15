"use client";

// Taruh sebagai app/.../booking-requests/page.jsx (kotak masuk permintaan booking dari form publik)
// Jumlah "../" di import mengikuti kedalaman folder (3 tingkat); sesuaikan.
// Tambahkan juga ke sidebar dan page-config.js (path "/booking-requests", mis. judul "Permintaan Booking").
// Detail / terima / tolak: modal. Pengaturan form (slug, aktif, sapaan): tombol di atas, juga modal.

import { useEffect, useMemo, useState } from "react";
import MetricCard from "../../../components/metric-card.jsx";
import DataTable from "../../../components/data-table.jsx";
import TableSection from "../../../components/table-section.jsx";
import UniversalTag from "../../../components/tag.jsx";
import Button from "../../../components/button.jsx";
import notify from "../../../lib/notify.js";
import { normalizeApiError } from "../../../lib/api/errors.js";
import { formatRupiah, formatSchedule } from "../../../lib/format.js"; // formatSchedule: fungsi baru, tempel di lib/format.js
import { useMe } from "../../../features/auth/hooks.js";
import {
  useBookingRequests,
  usePendingRequestCount,
} from "../../../features/user/booking-requests/hooks.js";
import BookingRequestModal from "../../../components/user/booking-requests/booking-request-modal.jsx";
import BookingFormSettingsModal from "../../../components/user/booking-requests/booking-form-settings-modal.jsx";
import {
  REQUEST_STATUS,
  STATUS_OPTIONS,
} from "../../../components/user/booking-requests/request-status.js";

export default function UserBookingRequestsPage() {
  const { data: me } = useMe();
  const tz = me?.timezone ?? "Asia/Jakarta";

  const [status, setStatus] = useState("PENDING");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const {
    data,
    isLoading,
    isFetching,
    error,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useBookingRequests(status);
  const { data: pending } = usePendingRequestCount();

  useEffect(() => {
    if (!error) return;
    notify.error(normalizeApiError(error).message);
  }, [error]);

  const all = useMemo(
    () => (data?.pages ?? []).flatMap((p) => p?.data?.items ?? []),
    [data],
  );

  // API tidak punya pencarian: cari di data yang sudah dimuat.
  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return all;
    return all.filter((r) =>
      `${r.name ?? ""} ${r.whatsapp ?? ""} ${r.package_name ?? ""}`
        .toLowerCase()
        .includes(q),
    );
  }, [all, search]);

  const columns = [
    {
      header: "Klien",
      key: "name",
      primary: true,
      render: (r) => (
        <div className="flex flex-col">
          <span>{r.name}</span>
          <span className="text-xs text-secondary/60">{r.whatsapp}</span>
        </div>
      ),
    },
    {
      header: "Paket",
      render: (r) => (
        <div className="flex flex-col">
          <span>{r.package_name}</span>
          <span className="text-xs text-secondary/60">
            {formatRupiah(r.package_price)}
          </span>
        </div>
      ),
    },
    {
      header: "Jadwal",
      render: (r) => formatSchedule(r.start_at, r.end_at, tz),
    },
    { header: "Lokasi", hideOnMobile: true, render: (r) => r.location },
    {
      header: "Status",
      render: (r) => {
        const s = REQUEST_STATUS[r.status] ?? REQUEST_STATUS.PENDING;
        return <UniversalTag {...{ [s.tone]: true }}>{s.label}</UniversalTag>;
      },
    },
    {
      header: "Aksi",
      actions: true,
      render: (r) => (
        <Button
          type="button"
          secondary
          label="Lihat"
          onClick={() => setSelected(r)}
        />
      ),
    },
  ];

  const pendingValue = pending ? (pending.more ? "99+" : pending.count) : "-";

  return (
    <div className="flex min-h-full w-full flex-col gap-2 bg-surface">
      <div className="grid grid-cols-[1fr_auto] items-stretch gap-2">
        <MetricCard primary name="Menunggu Ditanggapi" value={pendingValue} />
        <div className="flex items-center">
          <Button
            type="button"
            secondary
            label="Pengaturan Form"
            onClick={() => setSettingsOpen(true)}
          />
        </div>
      </div>

      <TableSection
        filters={[
          {
            type: "select",
            name: "status",
            value: status,
            onChange: (v) => setStatus(v || "PENDING"),
            placeholder: "Menunggu",
            options: STATUS_OPTIONS,
          },
        ]}
        search={{
          value: search,
          onChange: setSearch,
          placeholder: "cari nama, WhatsApp, atau paket ....",
        }}
        page={1}
        totalPages={1}
        onPageChange={() => {}}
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
            <p className="text-secondary/70">Kotak masuk tidak bisa dimuat.</p>
            <div className="w-full max-w-xs">
              <Button
                type="button"
                label="Coba Lagi"
                disabled={isFetching}
                onClick={() => refetch()}
              />
            </div>
          </div>
        ) : rows.length === 0 ? (
          <p className="py-10 text-center text-secondary/70">
            {search
              ? "Tidak ada permintaan yang cocok."
              : status === "PENDING"
                ? "Belum ada permintaan yang menunggu."
                : "Belum ada permintaan di status ini."}
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            <div
              className={`transition-opacity ${isFetching && !isFetchingNextPage ? "opacity-60" : ""}`}
            >
              <DataTable
                accentHeader
                columns={columns}
                data={rows}
                rowKey={(r) => r.id}
              />
            </div>
            {hasNextPage && (
              <div className="flex justify-center pb-2">
                <div className="w-full max-w-xs">
                  <Button
                    type="button"
                    secondary
                    label={
                      isFetchingNextPage ? "Memuat..." : "Muat lebih banyak"
                    }
                    disabled={isFetchingNextPage}
                    onClick={() => fetchNextPage()}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </TableSection>

      <BookingRequestModal
        open={Boolean(selected)}
        request={selected}
        onClose={() => setSelected(null)}
      />
      <BookingFormSettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}
