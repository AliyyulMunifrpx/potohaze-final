"use client";
import { FaCheckCircle, FaRegCircle } from "react-icons/fa";
import { useEffect, useId, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  Tooltip,
  ReferenceDot,
} from "recharts";
import { useAnimation } from "./animation-providers.jsx";

const ANIMASI = `
  @keyframes shake {
    0%, 100% { transform: translateX(0); }
    20% { transform: translateX(-5px); }
    40% { transform: translateX(5px); }
    60% { transform: translateX(-3px); }
    80% { transform: translateX(3px); }
  }
  @keyframes pop {
    0% { transform: scale(0); }
    70% { transform: scale(1.5); }
    100% { transform: scale(1); }
  }
  .baris-shake { animation: shake .45s ease-in-out; }
  .ceklis-pop { animation: pop .4s ease-out; }
  .chart-tumbuh .recharts-area {
    clip-path: inset(-20% var(--sisa) -20% -5%);
    transition: clip-path .6s ease;
  }
  @media (prefers-reduced-motion: reduce) {
    .baris-shake, .ceklis-pop { animation: none; }
  }
`;

// hitung 0, 1, 2, ... (jumlah - 1) lalu ulang lagi
function useLoop(jumlah, jeda, pause) {
  const { enabled } = useAnimation();
  const [langkah, setLangkah] = useState(0);

  useEffect(() => {
    if (!enabled || pause) return;
    const timer = setInterval(() => setLangkah((n) => (n + 1) % jumlah), jeda);
    return () => clearInterval(timer);
  }, [jumlah, jeda, pause, enabled]);

  return enabled ? langkah : jumlah - 1;
}

// kerangka kartu yang dipakai bareng
export function DashboardCard({ title, children }) {
  return (
    <div className="h-35 w-60 bg-surface rounded-xl flex flex-col p-3 gap-2">
      <p className="text-sm text-secondary font-bold">{title}</p>
      <div className="w-full flex-1 min-h-0 bg-primary rounded-xl overflow-hidden">
        {children}
      </div>
    </div>
  );
}
// data dummy
const PROGRES = [
  {
    tahap: "Pilih Foto",
    tanggal: "28 Nov 2026",
    detail: "Klien sudah pilih 40 foto",
  },
  {
    tahap: "Editing",
    tanggal: "29 Nov 2026",
    detail: "40 foto selesai diedit",
  },
  { tahap: "Review", tanggal: "1 Okt 2026", detail: "Disetujui klien" },
];

export function ProgressCard() {
  const [pause, setPause] = useState(false);
  // +3 langkah buat nahan sebentar pas semua udah kecentang
  const langkah = useLoop(PROGRES.length + 3, 900, pause);
  const selesai = Math.min(langkah, PROGRES.length);

  return (
    <DashboardCard title="Lacak Progres">
      <style>{ANIMASI}</style>
      <table
        onMouseEnter={() => setPause(true)}
        onMouseLeave={() => setPause(false)}
        className="w-full text-xs text-secondary"
      >
        <tbody>
          {PROGRES.map((item, i) => (
            <tr
              key={item.tahap}
              tabIndex={0}
              className={`group cursor-pointer even:bg-accent/10 hover:bg-accent/20 focus:bg-accent/20 transition-colors outline-none ${
                i === selesai - 1 ? "baris-shake" : ""
              }`}
            >
              <td className="relative px-2 py-1.5">
                {item.tahap}
                <span
                  role="tooltip"
                  className={`pointer-events-none absolute left-2 z-10 whitespace-nowrap rounded-md bg-surface px-2 py-1 text-[10px] shadow-md opacity-0 transition-opacity group-hover:opacity-100 group-focus:opacity-100 ${
                    i === 0 ? "top-full" : "bottom-full"
                  }`}
                >
                  {i < selesai ? item.detail : "Belum selesai"}
                </span>
              </td>
              <td className="px-2 py-1.5">
                {i < selesai ? (
                  <FaCheckCircle
                    className="ceklis-pop mx-auto text-accent"
                    aria-label="Selesai"
                  />
                ) : (
                  <FaRegCircle
                    className="mx-auto text-secondary/40"
                    aria-label="Belum selesai"
                  />
                )}
              </td>
              <td className="px-2 py-1.5 text-right whitespace-nowrap">
                {item.tanggal}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </DashboardCard>
  );
}

// data dummy, dalam juta rupiah
const PEMASUKAN = [
  { bulan: "Mei", total: 2 },
  { bulan: "Jun", total: 3.5 },
  { bulan: "Jul", total: 2.8 },
  { bulan: "Agu", total: 5 },
  { bulan: "Sep", total: 4.2 },
  { bulan: "Okt", total: 6.8 },
  { bulan: "Nov", total: 8 },
];

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md bg-surface text-secondary text-[10px] px-2 py-1 shadow-md whitespace-nowrap">
      {label}: <b>Rp {payload[0].value} jt</b>
    </div>
  );
}

export function FinanceCard() {
  const gradientId = useId();
  const [pause, setPause] = useState(false);
  // mulai dari bulan ke-2, +2 langkah buat nahan di akhir
  const langkah = useLoop(PEMASUKAN.length + 1, 900, pause);
  const index = Math.min(langkah + 1, PEMASUKAN.length - 1);

  const [sebelumnya, sekarang] = PEMASUKAN.slice(index - 1, index + 1);
  const persen = Math.round(
    ((sekarang.total - sebelumnya.total) / sebelumnya.total) * 100,
  );
  const sisa = `${(1 - index / (PEMASUKAN.length - 1)) * 100}%`;

  return (
    <DashboardCard title="Keuangan">
      <style>{ANIMASI}</style>
      <div
        className="w-full h-full flex flex-col pt-1.5 pb-1"
        onMouseEnter={() => setPause(true)}
        onMouseLeave={() => setPause(false)}
      >
        <div className="flex items-baseline justify-between px-2">
          <p className="text-xs font-bold text-secondary">
            Rp {sekarang.total} jt
          </p>
          <p className="text-[10px] font-semibold text-accent">
            {persen >= 0 ? "▲" : "▼"} {Math.abs(persen)}%
          </p>
        </div>

        <div
          className="chart-tumbuh flex-1 min-h-0 text-accent"
          style={{ "--sisa": sisa }}
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={PEMASUKAN}
              margin={{ top: 6, right: 12, bottom: 0, left: 12 }}
            >
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor="currentColor"
                    stopOpacity={0.45}
                  />
                  <stop
                    offset="100%"
                    stopColor="currentColor"
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid
                vertical={false}
                stroke="currentColor"
                strokeOpacity={0.2}
                strokeDasharray="4 4"
              />
              <XAxis
                dataKey="bulan"
                className="px-2"
                tick={{ fontSize: 9, fill: "#ffffff" }}
                tickLine={false}
                axisLine={false}
                interval={0}
                height={16}
              />
              <Tooltip
                content={<ChartTooltip />}
                cursor={{ stroke: "currentColor", strokeDasharray: "3 3" }}
              />
              <Area
                type="monotone"
                dataKey="total"
                stroke="currentColor"
                strokeWidth={2}
                fill={`url(#${gradientId})`}
                activeDot={{ r: 4, fill: "currentColor" }}
                isAnimationActive={false}
              />
              <ReferenceDot
                x={sekarang.bulan}
                y={sekarang.total}
                r={3.5}
                fill="currentColor"
                stroke="none"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </DashboardCard>
  );
}
