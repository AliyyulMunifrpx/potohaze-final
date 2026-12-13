"use client";

import { useEffect } from "react";
import MetricCard from "../../../components/metric-card.jsx";
import Button from "../../../components/button.jsx";
import Panel from "../../../components/panel.jsx";
import DataTable from "../../../components/data-table.jsx";
import notify from "../../../lib/notify.js";
import { normalizeApiError } from "../../../lib/api/errors.js";
import { formatRupiah } from "../../../lib/format";
import { useAdminDashboard } from "../../../features/admin/dashboard/hooks.js"; // sesuaikan path

const METRICS_GRID =
  "grid grid-cols-1 grid-rows-6 gap-2 md:grid-cols-2 md:grid-rows-3 lg:flex";

const PANELS_GRID =
  "grid flex-1 grid-cols-1 grid-rows-4 gap-2 lg:grid-cols-2 lg:grid-rows-2";

const STATUS_LABEL = {
  NONE: "Belum pilih",
  TRIAL: "Trial",
  ACTIVE: "Pro",
  EXPIRED: "Habis",
};

function formatDate(iso, timeZone) {
  if (!iso) return "-";
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone,
  });
}

function monthLabel(month) {
  // "2026-07" -> "Jul"
  return new Date(`${month}-01T00:00:00Z`).toLocaleDateString("id-ID", {
    month: "short",
    timeZone: "UTC",
  });
}

function Badge({ children, className = "bg-secondary/10 text-secondary" }) {
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs font-semibold leading-none ${className}`}
    >
      {children}
    </span>
  );
}

function DashboardSkeleton() {
  return (
    <div className="flex min-h-dvh w-full flex-col gap-2" aria-busy="true">
      <div className={METRICS_GRID}>
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-24 animate-pulse bg-secondary/10" />
        ))}
      </div>

      <div className={PANELS_GRID}>
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="min-h-64 animate-pulse bg-secondary/10" />
        ))}
      </div>
    </div>
  );
}

// Banner mencolok untuk order yang perlu dicek manual
function OrderAlert({ orders }) {
  const { needs_review, pending } = orders;
  if (!needs_review.count && !pending) return null;

  return (
    <div className="flex flex-col gap-2 md:flex-row">
      {needs_review.count > 0 && (
        <div
          role="alert"
          className="flex-1 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <p className="font-semibold">
            {needs_review.count} order perlu dicek manual
          </p>
          <p className="text-destructive/80">
            Total {formatRupiah(needs_review.amount)}. Pendapatan masih
            terhitung sampai order ini diselesaikan.
          </p>
        </div>
      )}
      {pending > 0 && (
        <div className="flex-1 rounded-xl border border-secondary/15 bg-surface px-4 py-3 text-sm text-secondary/80">
          <p className="font-semibold text-secondary">
            {pending} order menunggu pembayaran
          </p>
          <p className="text-secondary/60">Dibuat dalam 24 jam terakhir.</p>
        </div>
      )}
    </div>
  );
}

// Grafik batang sederhana (tanpa library): pendapatan per bulan
function RevenueChart({ monthly }) {
  const max = Math.max(1, ...monthly.map((m) => m.revenue));

  return (
    <div className="flex h-full min-h-48 items-end gap-3 pt-2">
      {monthly.map((m, i) => {
        const last = i === monthly.length - 1;
        const pct = Math.round((m.revenue / max) * 100);

        return (
          <div
            key={m.month}
            className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"
            title={`${m.month}: ${formatRupiah(m.revenue)} · ${m.paid_orders} order · ${m.new_users} user baru`}
          >
            <span className="truncate text-[11px] text-secondary/60">
              {formatRupiah(m.revenue)}
            </span>
            <div className="flex w-full flex-1 items-end">
              <div
                className={`w-full rounded-t-md ${
                  last ? "bg-accent" : "bg-secondary/25"
                }`}
                style={{ height: `${Math.max(pct, 2)}%` }}
              />
            </div>
            <span className="text-xs font-medium text-secondary/70">
              {monthLabel(m.month)}
            </span>
            <span className="text-[11px] text-secondary/50">
              +{m.new_users} user
            </span>
          </div>
        );
      })}
    </div>
  );
}

function PlanSummary({ plans }) {
  const items = [
    ["Belum pilih", plans.none],
    ["Trial", plans.trial],
    ["Pro", plans.pro],
    ["Pro permanen", plans.pro_permanent],
    ["Trial habis", plans.expired_trial],
    ["Pro habis", plans.expired_pro],
  ];

  return (
    <dl className="grid grid-cols-3 gap-2 border-t border-secondary/15 pt-3">
      {items.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="truncate text-[11px] text-secondary/60">{label}</dt>
          <dd className="text-sm font-semibold text-secondary">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function AdminDashboardPage() {
  const { data, isLoading, error, refetch, isRefetching } = useAdminDashboard();

  useEffect(() => {
    if (!error) return;
    const apiError = normalizeApiError(error);
    notify.error(apiError.message);
  }, [error]);

  if (isLoading) return <DashboardSkeleton />;

  if (!data) {
    return (
      <div className="flex min-h-dvh w-full flex-col items-center justify-center gap-4">
        <p className="text-secondary/70">Data dashboard tidak bisa dimuat.</p>
        <div className="w-full max-w-xs">
          <Button
            type="button"
            label={isRefetching ? "Memuat..." : "Coba Lagi"}
            disabled={isRefetching}
            onClick={() => refetch()}
          />
        </div>
      </div>
    );
  }

  const {
    timezone,
    users,
    plans,
    revenue,
    orders,
    monthly,
    expiring_soon,
    recent,
  } = data;

  // Urutan: kartu pertama = primary, kartu keenam = uang (sama seperti dashboard user)
  const metrics = [
    { key: "users_total", name: "Total user", value: users.total },
    {
      key: "users_new",
      name: "User baru bulan ini",
      value: users.new_this_month,
    },
    {
      key: "users_active",
      name: "Aktif 30 hari",
      value: users.active_last_30_days,
    },
    { key: "plans_pro", name: "Pro aktif", value: plans.pro },
    {
      key: "paying",
      name: "Pelanggan berbayar",
      value: revenue.paying_customers,
    },
    {
      key: "revenue_month",
      name: "Pendapatan bulan ini",
      value: revenue.this_month,
    },
  ];

  const expiringColumns = [
    { header: "No", render: (_, i) => i + 1, className: "w-12" },
    {
      header: "Nama",
      align: "left",
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{row.name}</p>
          <p className="truncate text-xs text-secondary/60">
            {row.business_name || row.email}
          </p>
        </div>
      ),
    },
    {
      header: "Plan",
      render: (row) => <Badge>{row.plan}</Badge>,
    },
    {
      header: "Sisa",
      render: (row) => (
        <span
          className={row.days_left <= 1 ? "font-semibold text-destructive" : ""}
        >
          {row.days_left} hari
        </span>
      ),
    },
  ];

  const signupColumns = [
    { header: "No", render: (_, i) => i + 1, className: "w-12" },
    {
      header: "Nama",
      align: "left",
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{row.name}</p>
          <p className="truncate text-xs text-secondary/60">{row.email}</p>
        </div>
      ),
    },
    {
      header: "Status",
      render: (row) => <Badge>{STATUS_LABEL[row.status] ?? row.status}</Badge>,
    },
    {
      header: "Daftar",
      render: (row) => formatDate(row.created_at, timezone),
    },
  ];

  const paymentColumns = [
    { header: "No", render: (_, i) => i + 1, className: "w-12" },
    {
      header: "User",
      align: "left",
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{row.user.name}</p>
          <p className="truncate text-xs text-secondary/60">{row.user.email}</p>
        </div>
      ),
    },
    {
      header: "Plan",
      render: (row) => `${row.plan_code} · ${row.days} hari`,
    },
    { header: "Nominal", render: (row) => formatRupiah(row.amount) },
    {
      header: "Dibayar",
      render: (row) => formatDate(row.paid_at, timezone),
    },
  ];

  return (
    <div className="flex min-h-dvh w-full flex-col gap-2">
      <OrderAlert orders={orders} />

      <div className={METRICS_GRID}>
        {metrics.map((item, i) => (
          <MetricCard
            primary={i === 0}
            money={i === 5}
            key={item.key}
            name={item.name}
            value={item.value}
          />
        ))}
      </div>

      <div className={PANELS_GRID}>
        <Panel title="Pendapatan 6 bulan terakhir">
          <div className="flex h-full flex-col gap-3">
            <RevenueChart monthly={monthly} />
            <PlanSummary plans={plans} />
          </div>
        </Panel>

        <Panel
          title={`Akan berakhir ${expiring_soon.window_days} hari ke depan`}
          href="/user"
          linkLabel="Lihat semua"
          total={expiring_soon.count}
        >
          <DataTable
            columns={expiringColumns}
            data={expiring_soon.users}
            rowKey={(row) => row.id}
          />
        </Panel>

        <Panel
          title="Pendaftar terbaru"
          href="/user"
          linkLabel="Lihat semua"
          total={users.new_this_month}
        >
          <DataTable
            columns={signupColumns}
            data={recent.signups}
            rowKey={(row) => row.id}
          />
        </Panel>

        <Panel
          title="Pembayaran terbaru"
          href="/stats"
          linkLabel="Lihat detail"
          total={revenue.paid_orders_this_month}
        >
          <DataTable
            columns={paymentColumns}
            data={recent.payments}
            rowKey={(row) => row.order_id}
          />
        </Panel>
      </div>
    </div>
  );
}
