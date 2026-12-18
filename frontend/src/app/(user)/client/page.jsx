"use client";

import { useEffect, useState } from "react";
import Link from "next/link.js";
import { useRouter } from "next/navigation";
import MetricCard from "../../../components/metric-card.jsx";
import DataTable from "../../../components/data-table.jsx";
import ClickableRows from "../../../components/clickable-rows.jsx";
import TableSection from "../../../components/table-section.jsx";
import Button from "../../../components/button.jsx";
import notify from "../../../lib/notify.js";
import { normalizeApiError } from "../../../lib/api/errors.js";
import { toCustomerMetricList } from "../../../lib/metricts/customers.js";
import { formatDate, formatInstagram } from "../../../lib/format.js";
import {
  useCustomers,
  useCustomerSources,
} from "../../../features/user/customer/hooks.js";
import { useMe } from "../../../features/auth/hooks.js";
import CustomerDetailModal from "../../../components/user/customer-detail-modal.jsx";
import QueryState from "../../../components/query-state.jsx";
import { useChatTemplates } from "../../../features/user/chat-template/hooks.js";
const LIMIT = 20;

// Satu dropdown urutan -> dipecah jadi query `sort` dan `order`.
// Kosong = bawaan API (terbaru dulu: created_at desc).
const SORT_OPTIONS = [
  { value: "created_at:asc", label: "Terlama" },
  { value: "name:asc", label: "Nama A-Z" },
  { value: "name:desc", label: "Nama Z-A" },
];

const HAS_BOOKING_OPTIONS = [
  { value: "true", label: "Pernah booking" },
  { value: "false", label: "Belum pernah booking" },
];

// /customers/sources -> [{ source: "Instagram", count: 12 }, ...]
const toSourceOptions = (data) =>
  (data ?? []).map(({ source, count }) => ({
    value: source,
    label: `${source} (${count})`,
  }));

export default function ClientPage() {
  const router = useRouter();
  const { data: user } = useMe();
  const timeZone = user?.timezone ?? "Asia/Jakarta";
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  const { data: chat } = useChatTemplates();
  const chatId = chat?.find((item) => {
    return item.kind === "PAYMENT_REMINDER" && item.is_active;
  })?.id;
  const closeCustomerDetail = () => setSelectedCustomerId(null);
  const [filters, setFilters] = useState({
    source: "",
    has_booking: "",
    sort: "",
    search: "",
    page: 1,
  });

  // Ganti filter apa pun -> kembali ke halaman 1
  const setFilter = (name) => (value) =>
    setFilters((prev) => ({ ...prev, [name]: value, page: 1 }));
  const setPage = (page) => setFilters((prev) => ({ ...prev, page }));

  const [sort, order] = (filters.sort || "created_at:desc").split(":");

  const { data, isLoading, isFetching, error, refetch } = useCustomers({
    page: filters.page,
    limit: LIMIT,
    sort,
    order,
    ...(filters.search && { search: filters.search }),
    ...(filters.source && { source: filters.source }),
    ...(filters.has_booking && { has_booking: filters.has_booking }),
  });
  const { data: sourcesData, error: sourcesError } = useCustomerSources();

  useEffect(() => {
    if (!error) return;
    const apiError = normalizeApiError(error);
    notify.error(apiError.message);
  }, [error]);

  useEffect(() => {
    if (!sourcesError) return;
    const apiError = normalizeApiError(sourcesError);
    notify.error(apiError.message);
  }, [sourcesError]);

  const rows = data?.data ?? [];
  const paging = data?.paging;
  const metrics = data ? toCustomerMetricList(data.metrics) : [];

  const columns = [
    {
      header: "No",
      render: (_, i) => (filters.page - 1) * LIMIT + i + 1,
      className: "w-12",
    },
    {
      header: "Nama",
      align: "left",
      render: (row) => <span className="font-medium">{row.name}</span>,
    },
    {
      header: "WhatsApp",
      align: "left",
      render: (row) => row.whatsapp || "-",
    },
    {
      header: "Instagram",
      align: "left",
      render: (row) => formatInstagram(row.instagram),
    },
    {
      header: "Asal Klien",
      align: "left",
      render: (row) => row.source || "-",
    },
    {
      header: "Instansi",
      align: "left",
      render: (row) => row.organization || "-",
    },
    { header: "Booking", render: (row) => row.booking_count },
    {
      header: "Booking Terakhir",
      render: (row) =>
        row.last_booking_at ? formatDate(row.last_booking_at, timeZone) : "-",
    },
    {
      header: "Aksi",
      actions: true,
      render: (row) => (
        <Button
          secondary
          label={"Detail"}
          onClick={() => setSelectedCustomerId(row.id)}
        ></Button>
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
                key={item.key}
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
            name: "source",
            value: filters.source,
            onChange: setFilter("source"),
            placeholder: "Semua Asal Klien",
            options: toSourceOptions(sourcesData),
          },
          {
            type: "select",
            name: "has_booking",
            value: filters.has_booking,
            onChange: setFilter("has_booking"),
            placeholder: "Semua Klien",
            options: HAS_BOOKING_OPTIONS,
          },
          {
            type: "select",
            name: "sort",
            value: filters.sort,
            onChange: setFilter("sort"),
            placeholder: "Terbaru",
            options: SORT_OPTIONS,
          },
        ]}
        search={{
          value: filters.search,
          onChange: setFilter("search"),
          placeholder: "cari nama, WA, Instagram ....",
        }}
        page={filters.page}
        totalPages={paging?.total_pages ?? 1}
        onPageChange={setPage}
      >
        <QueryState
          isLoading={isLoading}
          data={data}
          onRetry={refetch}
          retrying={isFetching}
          message="Data klien tidak bisa dimuat."
          skeleton={
            <div className="flex flex-col gap-2" aria-busy="true">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-10 animate-pulse bg-secondary/10" />
              ))}
            </div>
          }
        >
          {() =>
            rows.length === 0 ? (
              <p className="py-10 text-center text-secondary/70">
                Tidak ada klien yang cocok.
              </p>
            ) : (
              <ClickableRows
                rows={rows}
                onRowClick={(row) => setSelectedCustomerId(row.id)}
                className={
                  isFetching ? "opacity-60 transition-opacity" : undefined
                }
              >
                <DataTable
                  columns={columns}
                  data={rows}
                  rowKey={(row) => row.id}
                  accentHeader
                />
              </ClickableRows>
            )
          }
        </QueryState>
      </TableSection>
      <CustomerDetailModal
        chatId={chatId}
        open={Boolean(selectedCustomerId)}
        onClose={closeCustomerDetail}
        customerId={selectedCustomerId}
      />
    </div>
  );
}
