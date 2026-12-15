"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import Link from "next/link.js";
import MetricCard from "../../../components/metric-card.jsx";
import DataTable from "../../../components/data-table.jsx";
import ClickableRows from "../../../components/clickable-rows.jsx";
import TableSection from "../../../components/table-section.jsx";
import UniversalTag from "../../../components/tag.jsx";
import Button from "../../../components/button.jsx";
import notify from "../../../lib/notify.js";
import { normalizeApiError } from "../../../lib/api/errors.js";
import { toBookingMetricList } from "../../../lib/metricts/bookings.js";
import {
  BOOKING_STATUS_OPTIONS,
  dayEndIso,
  dayStartIso,
  formatBookingStatus,
  formatDate,
  formatPaymentStatus,
  formatRupiah,
  formatTimeRange,
} from "../../../lib/format.js";
import { useBookings } from "../../../features/user/booking/hooks.js";
import { useMe } from "../../../features/auth/hooks.js";
import BookingStatusTag from "../../../components/booking-status-tag.jsx";
import BookingDetailModal from "../../../components/user/booking-detail-modal.jsx";

const LIMIT = 20;

function BookingPageContent() {
  const { data: user } = useMe();
  const timeZone = user?.timezone ?? "Asia/Jakarta";
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Modal terbuka kalau ada ?booking=<id> di URL
  const selectedBookingId = searchParams.get("booking");

  const openBookingDetail = (id) =>
    router.push(`${pathname}?booking=${encodeURIComponent(id)}`, {
      scroll: false,
    });
  const closeBookingDetail = () => router.replace(pathname, { scroll: false });
  const [filters, setFilters] = useState({
    status: "",
    from: "",
    to: "",
    search: "",
    page: 1,
  });

  // Ganti filter apa pun -> kembali ke halaman 1
  const setFilter = (name) => (value) =>
    setFilters((prev) => ({ ...prev, [name]: value, page: 1 }));
  const setPage = (page) => setFilters((prev) => ({ ...prev, page }));

  const { data, isLoading, isFetching, error, refetch } = useBookings({
    page: filters.page,
    limit: LIMIT,
    ...(filters.search && { search: filters.search }),
    ...(filters.status && { status: filters.status }),
    ...(filters.from && { from: dayStartIso(filters.from, timeZone) }),
    ...(filters.to && { to: dayEndIso(filters.to, timeZone) }),
  });

  useEffect(() => {
    if (!error) return;
    const apiError = normalizeApiError(error);
    notify.error(apiError.message);
  }, [error]);

  const rows = data?.data ?? [];
  const paging = data?.paging;
  const metrics = data ? toBookingMetricList(data.metrics) : [];
  // Warna tag per status booking. INQUIRY memakai warna bawaan.
  const STATUS_TONE = {
    INQUIRY: {},
    PENDING_DP: { warning: true },
    CONFIRMED: { info: true },
    COMPLETED: { success: true },
    CANCELLED: { danger: true },
  };
  const columns = [
    {
      header: "No",
      render: (_, i) => (filters.page - 1) * LIMIT + i + 1,
      className: "w-12",
      hideOnMobile: true,
    },
    {
      header: "Nama",
      align: "left",
      primary: true,
      render: (row) => (
        <Link href={`/client/${row.customer_id}`} className="hover:underline">
          {row.name}
        </Link>
      ),
    },
    {
      header: "Jadwal",
      align: "left",
      render: (row) => (
        <div className="flex flex-col">
          <span>{formatDate(row.start_at, timeZone)}</span>
          <span className="text-xs text-secondary/60">
            {formatTimeRange(row.start_at, row.end_at, timeZone)}
          </span>
        </div>
      ),
    },
    { header: "Lokasi", key: "location", align: "left" },
    {
      header: "Status",
      render: (row) => <BookingStatusTag status={row.status} />,
    },
    { header: "Total", render: (row) => formatRupiah(row.total_price) },
    {
      header: "Pembayaran",
      render: (row) => (
        <UniversalTag
          danger={row.payment_status === "UNPAID"}
          success={row.payment_status === "PAID"}
        >
          {formatPaymentStatus(row.payment_status)}
        </UniversalTag>
      ),
    },
    {
      header: "Aksi",
      actions: true,
      render: (row) => (
        <Button
          secondary
          label="Detail"
          onClick={() => openBookingDetail(row.id)}
        />
      ),
    },
  ];

  return (
    <div className="flex min-h-full w-full flex-col gap-2 bg-surface">
      <div className="grid grid-cols-2 md:grid-rows-2 lg:grid-cols-4 gap-2 lg:grid-rows-1">
        {data
          ? metrics.map((item, i) => (
              <MetricCard
                primary={i === 0}
                key={item.name}
                name={item.name}
                value={item.value}
              />
            ))
          : Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-24 flex-1 animate-pulse bg-secondary/10"
              />
            ))}
      </div>

      <TableSection
        filters={[
          {
            type: "select",
            name: "status",
            value: filters.status,
            onChange: setFilter("status"),
            placeholder: "Semua Status",
            options: BOOKING_STATUS_OPTIONS,
          },
          {
            type: "date",
            name: "from",
            label: "Dari tanggal",
            value: filters.from,
            onChange: setFilter("from"),
            max: filters.to,
          },
          {
            type: "date",
            name: "to",
            label: "Sampai tanggal",
            value: filters.to,
            onChange: setFilter("to"),
            min: filters.from,
          },
        ]}
        search={{
          value: filters.search,
          onChange: setFilter("search"),
          placeholder: "cari nama atau lokasi ....",
        }}
        page={filters.page}
        totalPages={paging?.total_pages ?? 1}
        onPageChange={setPage}
      >
        {isLoading ? (
          <div className="flex flex-col gap-2" aria-busy="true">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-10 animate-pulse bg-secondary/10" />
            ))}
          </div>
        ) : !data ? (
          <div className="flex flex-col items-center gap-4 py-10">
            <p className="text-secondary/70">Data booking tidak bisa dimuat.</p>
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
            Tidak ada booking yang cocok.
          </p>
        ) : (
          <DataTable
            accentHeader
            columns={columns}
            data={rows}
            rowKey={(row) => row.id}
          />
        )}
      </TableSection>
      <BookingDetailModal
        open={Boolean(selectedBookingId)}
        onClose={closeBookingDetail}
        bookingId={selectedBookingId}
      />
    </div>
  );
}
export default function BookingPage() {
  return (
    <Suspense fallback={null}>
      <BookingPageContent />
    </Suspense>
  );
}
