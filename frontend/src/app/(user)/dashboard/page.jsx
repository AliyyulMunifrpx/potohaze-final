"use client";

import { useEffect, useMemo } from "react";
import MetricCard from "../../../components/metric-card.jsx";
import Button from "../../../components/button.jsx";
import Panel from "../../../components/panel.jsx";
import IncomeChart from "../../../components/user/dashboard/income-chart.jsx";
import TasksToday from "../../../components/user/dashboard/tasks-today.jsx";
import FollowUps from "../../../components/user/dashboard/follow-ups.jsx";
import PaymentReminderButton from "../../../components/user/dashboard/payment-reminder-button.jsx";
import DataTable from "../../../components/data-table.jsx";
import notify from "../../../lib/notify.js";
import { normalizeApiError } from "../../../lib/api/errors.js";
import { toMetricList } from "../../../lib/metricts/dashboard.js";
import { formatRupiah } from "../../../lib/format";
import { useDashboard } from "../../../features/user/dashboard/hooks.js";
import { useChatTemplates } from "../../../features/user/chat-template/hooks.js";

const METRICS_GRID =
  "grid grid-cols-1 grid-rows-6 gap-2 md:grid-cols-2 md:grid-rows-3 lg:flex";

const PANELS_GRID =
  "grid flex-1 grid-cols-1 grid-rows-4 gap-2 lg:grid-cols-2 lg:grid-rows-2";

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

export default function DashboardPage() {
  const { data, isLoading, error, refetch, isRefetching } = useDashboard();
  const { data: templates } = useChatTemplates();

  const paymentTemplateId = templates?.find(
    (t) => t.kind === "PAYMENT_REMINDER" && t.is_active,
  )?.id;

  // Semua hook harus di atas early return
  const unpaidColumns = useMemo(
    () => [
      { header: "No", render: (_, i) => i + 1, className: "w-12" },
      { header: "Nama", key: "name", align: "left" },
      { header: "Piutang", render: (row) => formatRupiah(row.receivable) },
      {
        header: "Aksi",
        render: (row) => (
          <PaymentReminderButton row={row} templateId={paymentTemplateId} />
        ),
      },
    ],
    [paymentTemplateId],
  );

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

  const { timezone, income, tasks_today, follow_ups, unpaid_clients } = data;
  const metrics = toMetricList(data.metrics);

  return (
    <div className="flex min-h-dvh w-full flex-col gap-2">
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
        <Panel
          title={"Pembayaran masuk bulan ini"}
          href={"/report"}
          linkLabel="Lihat detail"
        >
          <IncomeChart income={income} />
        </Panel>
        <Panel
          title={"Tugas hari ini"}
          href={"/calendar"}
          linkLabel="Lihat semua"
          total={tasks_today.total}
        >
          <TasksToday tasks={tasks_today} timeZone={timezone} />
        </Panel>
        <Panel
          title={"Follow up hari ini"}
          linkLabel="Lihat semua"
          total={follow_ups.total}
        >
          <FollowUps followUps={follow_ups} timeZone={timezone} />
        </Panel>

        <Panel
          title="Klien belum lunas"
          total={unpaid_clients.total}
          href="/client"
          linkLabel="Lihat semua"
        >
          <DataTable
            columns={unpaidColumns}
            data={unpaid_clients.items}
            rowKey={(row) => row.customer_id}
          />
        </Panel>
      </div>
    </div>
  );
}
