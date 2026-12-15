"use client";

import { useEffect, useState } from "react";
import TableSection from "../../../components/table-section.jsx";
import MetricCard from "../../../components/metric-card.jsx";
import Panel from "../../../components/panel.jsx";
import DataTable from "../../../components/data-table.jsx";
import QueryState from "../../../components/query-state.jsx";
import UniversalTag from "../../../components/tag.jsx";
import BookingStatusTag from "../../../components/booking-status-tag.jsx";
import TrendChart from "../../../components/user/report/trend-chart.jsx";
import notify from "../../../lib/notify.js";
import { normalizeApiError } from "../../../lib/api/errors.js";
import { formatRupiah, todayKey } from "../../../lib/format.js";
import { useMe } from "../../../features/auth/hooks.js";
import { useReport } from "../../../features/user/report/hooks.js";
import {
  PRESET_OPTIONS,
  presetRange,
  validateRange,
  periodLabel,
  formatDateKey,
  formatPercent,
  comparisonRows,
  salesRows,
  cashRows,
  statusRows,
  breakdownRows,
  isEmptyReport,
} from "../../../features/user/report/utils.js";

// Kolom tabel rincian. Penjualan dan keuntungan per kelompok; biaya tambahan dan modal
// hanya punya satu angka.
const SALES_COLUMNS = [
  { header: "Nama", key: "name", align: "left", primary: true },
  { header: "Penjualan", render: (row) => formatRupiah(row.revenue) },
  { header: "Booking", key: "bookings" },
  { header: "Keuntungan", render: (row) => formatRupiah(row.profit) },
];

const COST_COLUMNS = [
  { header: "Nama", key: "name", align: "left", primary: true },
  { header: "Total", render: (row) => formatRupiah(row.total) },
  { header: "Booking", key: "bookings" },
];

const MODAL_COLUMNS = [
  { header: "Nama", key: "name", align: "left", primary: true },
  { header: "Jumlah", render: (row) => formatRupiah(row.amount) },
  { header: "Booking", key: "bookings" },
];

const COMPARISON_COLUMNS = [
  { header: "Metrik", key: "label", align: "left", primary: true },
  { header: "Sekarang", key: "current" },
  { header: "Sebelumnya", key: "previous" },
  {
    header: "Perubahan",
    render: (row) => (
      <UniversalTag {...row.change.tone}>{row.change.label}</UniversalTag>
    ),
  },
];

const CASH_COLUMNS = [
  { header: "Jenis", key: "label", align: "left", primary: true },
  { header: "Pembayaran", key: "count" },
  { header: "Nominal", key: "amount" },
];

const STATUS_COLUMNS = [
  {
    header: "Status",
    render: (row) => <BookingStatusTag status={row.status} />,
  },
  { header: "Jumlah", key: "count" },
  { header: "Nilai", key: "value" },
];

function ReportSkeleton() {
  return (
    <div className="flex flex-col gap-2" aria-busy="true">
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-24 animate-pulse bg-secondary/10" />
        ))}
      </div>
      <div className="h-72 animate-pulse bg-secondary/10" />
      <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-56 animate-pulse bg-secondary/10" />
        ))}
      </div>
    </div>
  );
}

function DefinitionList({ rows }) {
  return (
    <dl className="flex flex-col gap-2 text-sm">
      {rows.map((row) => (
        <div
          key={row.key}
          className="flex items-center justify-between gap-3 border-b border-secondary/10 pb-2 last:border-0 last:pb-0"
        >
          <dt className="text-secondary/70">{row.label}</dt>
          <dd className={row.strong ? "font-semibold" : "font-medium"}>
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function BreakdownPanel({ title, group, noun, columns }) {
  const rows = breakdownRows(group, noun);

  return (
    <Panel title={title}>
      {rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-secondary/60">
          Belum ada data.
        </p>
      ) : (
        <DataTable columns={columns} data={rows} rowKey={(row) => row.key} />
      )}
    </Panel>
  );
}

function ReportBody({ report }) {
  const {
    period,
    cash,
    sales,
    bookings,
    comparison,
    clients,
    breakdown,
    trend,
  } = report;

  return (
    <>
      <p className="px-1 text-sm text-secondary/70">{periodLabel(period)}</p>

      {isEmptyReport(report) && (
        <p className="rounded-lg border border-secondary/15 bg-primary p-3 text-sm text-secondary/70">
          Belum ada pembayaran atau booking pada periode ini.
        </p>
      )}

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-3">
        <MetricCard
          primary
          name="Uang masuk"
          value={formatRupiah(cash.total)}
        />
        <MetricCard name="Penjualan" value={formatRupiah(sales.revenue)} />
        <MetricCard name="Keuntungan" value={formatRupiah(sales.profit)} />
        <MetricCard name="Booking" value={sales.bookings} />
        <MetricCard name="Margin" value={formatPercent(sales.margin_percent)} />
        <MetricCard
          name="Belum terbayar"
          value={formatRupiah(sales.outstanding)}
        />
      </div>

      <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
        <div className="lg:col-span-2">
          <Panel
            title={`Tren ${period.granularity === "month" ? "bulanan" : "harian"}`}
          >
            <TrendChart points={trend} granularity={period.granularity} />
          </Panel>
        </div>

        <Panel
          title="Dibanding periode sebelumnya"
          description={`   Periode sebelumnya: ${formatDateKey(comparison.previous_period.from)}{" "}
            sampai ${formatDateKey(comparison.previous_period.to)}, jumlah
            harinya sama.`}
        >
          <DataTable
            columns={COMPARISON_COLUMNS}
            data={comparisonRows(comparison)}
            rowKey={(row) => row.key}
          />
        </Panel>

        <Panel title="Rincian penjualan">
          <DefinitionList rows={salesRows(sales)} />
        </Panel>

        <Panel
          title="Uang masuk"
          description={
            cash.on_cancelled > 0 &&
            ` ${formatRupiah(cash.on_cancelled)} di antaranya masuk di booking
              yang dibatalkan (sudah termasuk di total).`
          }
          sc
        >
          <DataTable
            columns={CASH_COLUMNS}
            data={cashRows(cash)}
            rowKey={(row) => row.key}
          />
        </Panel>

        <Panel
          title="Status booking"
          description={
            "Penjualan = Menunggu DP + Terkonfirmasi + Selesai. Inquiry dan Dibatalkan tidak dihitung."
          }
        >
          <DataTable
            columns={STATUS_COLUMNS}
            data={statusRows(bookings)}
            rowKey={(row) => row.key}
          />
        </Panel>

        <Panel
          title="Klien"
          description={"Klien repeat sudah pernah booking sebelum periode ini."}
        >
          <DefinitionList
            rows={[
              { key: "active", label: "Klien aktif", value: clients.active },
              {
                key: "returning",
                label: "Klien repeat",
                value: clients.returning,
              },
            ]}
          />
        </Panel>

        <BreakdownPanel
          title="Paket"
          group={breakdown.by_package}
          noun="paket"
          columns={SALES_COLUMNS}
        />
        <BreakdownPanel
          title="Jenis sesi"
          group={breakdown.by_session_type}
          noun="jenis"
          columns={SALES_COLUMNS}
        />
        <BreakdownPanel
          title="Asal klien"
          group={breakdown.by_client_source}
          noun="asal"
          columns={SALES_COLUMNS}
        />
        <BreakdownPanel
          title="Klien teratas"
          group={breakdown.top_clients}
          noun="klien"
          columns={SALES_COLUMNS}
        />
        <BreakdownPanel
          title="Biaya tambahan"
          group={breakdown.additional_costs}
          noun="jenis"
          columns={COST_COLUMNS}
        />
        <BreakdownPanel
          title="Modal"
          group={breakdown.modal_items}
          noun="item"
          columns={MODAL_COLUMNS}
        />
      </div>
    </>
  );
}

export default function ReportPage() {
  const { data: user } = useMe();
  const timezone = user?.timezone ?? "Asia/Jakarta";
  const today = todayKey(timezone);

  // preset "" = bulan ini (placeholder select di TableSection)
  const [filters, setFilters] = useState({ preset: "", from: "", to: "" });
  const setFilter = (name) => (value) =>
    setFilters((prev) => ({ ...prev, [name]: value }));

  // Pindah ke "Pilih tanggal": isi awal dengan bulan ini supaya tidak mulai dari kosong
  const setPreset = (value) =>
    setFilters((prev) => {
      if (value === "custom" && (!prev.from || !prev.to)) {
        const range = presetRange("this_month", today);
        return { preset: value, from: range.from, to: range.to };
      }
      return { ...prev, preset: value };
    });

  const isCustom = filters.preset === "custom";
  const range = isCustom
    ? { from: filters.from, to: filters.to }
    : presetRange(filters.preset || "this_month", today);
  const rangeError = isCustom ? validateRange(filters.from, filters.to) : "";

  const { data, isLoading, isFetching, error, refetch } = useReport(range, {
    enabled: !rangeError,
  });

  useEffect(() => {
    if (!error) return;
    notify.error(normalizeApiError(error).message);
  }, [error]);

  const filterList = [
    {
      type: "select",
      name: "preset",
      value: filters.preset,
      onChange: setPreset,
      placeholder: "Bulan ini",
      options: PRESET_OPTIONS,
    },
    ...(isCustom
      ? [
          {
            type: "date",
            name: "from",
            label: "Dari",
            value: filters.from,
            onChange: setFilter("from"),
            max: filters.to,
          },
          {
            type: "date",
            name: "to",
            label: "Sampai",
            value: filters.to,
            onChange: setFilter("to"),
            min: filters.from,
          },
        ]
      : []),
  ];

  return (
    <div className="flex min-h-full w-full flex-col gap-2 bg-surface">
      <TableSection filters={filterList} />

      {rangeError && (
        <p role="alert" className="px-1 text-xs text-destructive">
          {rangeError}
        </p>
      )}

      <p className="px-1 text-xs text-secondary/60">
        Uang masuk dihitung dari tanggal pembayaran. Penjualan, keuntungan, dan
        rincian dihitung dari jadwal sesi booking, jadi kedua angka itu tidak
        harus sama (mis. DP dibayar bulan lalu untuk sesi bulan ini).
      </p>

      {(!rangeError || data) && (
        <QueryState
          isLoading={isLoading}
          data={data}
          onRetry={refetch}
          retrying={isFetching}
          message="Laporan tidak bisa dimuat."
          skeleton={<ReportSkeleton />}
        >
          {(report) => (
            <div
              className={
                "flex flex-col gap-2 " +
                (isFetching ? "opacity-60 transition-opacity" : "")
              }
            >
              <ReportBody report={report} />
            </div>
          )}
        </QueryState>
      )}
    </div>
  );
}
