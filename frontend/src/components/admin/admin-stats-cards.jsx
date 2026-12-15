"use client";

// Taruh sebagai components/admin/admin-stats-cards.jsx
// Kartu ringkasan jumlah user untuk super admin. Dipakai di halaman user, dan bisa dipasang juga
// di dashboard super admin: <AdminStatsCards />. Data dimuat ulang otomatis setelah suspend / aktifkan
// (hook useUpdateUserStatus meng-invalidate key "admin-stats").

import { useEffect } from "react";
import MetricCard from "../metric-card.jsx";
import Button from "../button.jsx";
import notify from "../../lib/notify.js";
import { normalizeApiError } from "../../lib/api/errors.js";
import { toAdminStatsMetricList } from "../../lib/metricts/admin-stats.js";
import { useAdminStats } from "../../features/admin/users/hooks.js";

const GRID = "grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-5";

export default function AdminStatsCards() {
  const { data, isLoading, isFetching, error, refetch } = useAdminStats();

  useEffect(() => {
    if (!error) return;
    notify.error(normalizeApiError(error).message);
  }, [error]);

  const metrics = toAdminStatsMetricList(data?.data);

  if (isLoading) {
    return (
      <div className={GRID} aria-busy="true">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-24 animate-pulse bg-secondary/10" />
        ))}
      </div>
    );
  }

  if (metrics.length === 0) {
    return (
      <div className="flex flex-wrap items-center gap-3 rounded-xl bg-primary p-4">
        <p className="text-secondary/70">Statistik tidak bisa dimuat.</p>
        <div className="w-32">
          <Button
            type="button"
            secondary
            label="Coba Lagi"
            disabled={isFetching}
            onClick={() => refetch()}
          />
        </div>
      </div>
    );
  }

  return (
    <div className={GRID}>
      {metrics.map((item, i) => (
        <MetricCard
          primary={i === 0}
          key={item.name}
          name={item.name}
          value={item.value}
        />
      ))}
    </div>
  );
}
