"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatRupiah } from "../../../lib/format.js";

// Sumbu Y ringkas: 500 rb, 1 jt
const compact = new Intl.NumberFormat("id-ID", {
  notation: "compact",
  maximumFractionDigits: 1,
});

const dayLabel = (date) => String(Number(date.slice(8, 10))); // "2026-11-05" -> "5"

const fullDate = (date) =>
  new Date(`${date}T00:00:00`).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
  });

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-lg border border-secondary/10 bg-primary px-3 py-2 text-xs shadow-lg">
      <p className="text-secondary/60">{fullDate(label)}</p>
      <p className="mt-0.5 font-semibold text-secondary">
        {formatRupiah(payload[0].value)}
      </p>
    </div>
  );
}

export default function IncomeChart({ income }) {
  const data = income?.daily ?? [];

  return (
    <div className="flex h-full w-full flex-col gap-2">
      <p className="text-sm text-secondary/60">
        Total{" "}
        <span className="font-semibold text-secondary">
          {formatRupiah(income?.total ?? 0)}
        </span>
      </p>

      <div className="min-h-0 flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{ top: 8, right: 16, left: 0, bottom: 0 }}
          >
            <defs>
              <linearGradient id="incomeFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.3} />
                <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
              </linearGradient>
            </defs>

            <CartesianGrid
              vertical={false}
              stroke="var(--border)"
              strokeDasharray="3 3"
            />
            <XAxis
              dataKey="date"
              tickFormatter={dayLabel}
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
              minTickGap={16}
              padding={{ left: 12, right: 12 }}
              tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
            />
            <YAxis
              tickFormatter={(v) => compact.format(v)}
              tickLine={false}
              axisLine={false}
              width={48}
              tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
            />
            <Tooltip
              content={<ChartTooltip />}
              cursor={{ stroke: "var(--border)" }}
            />
            <Area
              type="monotone"
              dataKey="amount"
              stroke="var(--accent)"
              strokeWidth={2}
              fill="url(#incomeFill)"
              dot={false}
              activeDot={{ r: 4 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
