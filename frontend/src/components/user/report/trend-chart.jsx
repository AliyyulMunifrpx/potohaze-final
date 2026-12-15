"use client";

import { useState } from "react";
import { formatCompact, formatRupiah } from "../../../lib/format.js";
import {
  TREND_SERIES,
  axisScale,
  barGeometry,
  scaleY,
  seriesTotal,
  tooltipText,
  xLabels,
} from "../../../features/user/report/chart.js";

// Grafik batang SVG tanpa dependensi. Hanya token tema: aksen untuk nilai positif,
// destructive untuk negatif (keuntungan rugi), secondary berpudar untuk garis dan label.
const WIDTH = 640;
const HEIGHT = 240;
const LEFT = 56;
const RIGHT = 8;
const TOP = 8;
const BOTTOM = 24;
const PLOT_WIDTH = WIDTH - LEFT - RIGHT;
const PLOT_HEIGHT = HEIGHT - TOP - BOTTOM;

export default function TrendChart({ points, granularity }) {
  const [seriesKey, setSeriesKey] = useState("revenue");

  if (!points?.length) {
    return (
      <p className="py-6 text-center text-sm text-secondary/60">
        Belum ada data.
      </p>
    );
  }

  const series =
    TREND_SERIES.find((item) => item.key === seriesKey) ?? TREND_SERIES[0];
  const values = points.map((point) => point[series.key] ?? 0);

  const scale = axisScale(values);
  const bars = barGeometry(values, scale, {
    width: PLOT_WIDTH,
    height: PLOT_HEIGHT,
  });
  const yOf = scaleY(scale, PLOT_HEIGHT);
  const labels = xLabels(points, granularity);
  const slot = PLOT_WIDTH / points.length;
  const total = seriesTotal(points, series.key);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="group"
          aria-label="Pilih data grafik"
          className="flex flex-wrap gap-1.5"
        >
          {TREND_SERIES.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-pressed={item.key === series.key}
              onClick={() => setSeriesKey(item.key)}
              className={`cursor-pointer rounded-full px-3 py-1 text-xs transition-colors ${
                item.key === series.key
                  ? "bg-accent text-primary"
                  : "bg-surface text-secondary/70 hover:text-secondary"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <p className="text-sm text-secondary/70">
          Total {series.label.toLowerCase()}:{" "}
          <span className="font-semibold text-secondary">
            {formatRupiah(total)}
          </span>
        </p>
      </div>

      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={`Grafik ${series.label.toLowerCase()} per ${
          granularity === "month" ? "bulan" : "hari"
        }, total ${formatRupiah(total)}`}
        className="h-auto w-full"
      >
        {scale.marks.map((mark) => (
          <g key={mark}>
            <line
              x1={LEFT}
              x2={WIDTH - RIGHT}
              y1={TOP + yOf(mark)}
              y2={TOP + yOf(mark)}
              className={
                mark === 0 ? "stroke-secondary/40" : "stroke-secondary/15"
              }
            />
            <text
              x={LEFT - 6}
              y={TOP + yOf(mark) + 3}
              textAnchor="end"
              className="fill-secondary/60 text-[10px]"
            >
              {formatCompact(mark)}
            </text>
          </g>
        ))}

        {bars.map((bar) => (
          <rect
            key={bar.index}
            x={LEFT + bar.x}
            y={TOP + bar.y}
            width={bar.width}
            height={bar.height}
            rx={2}
            className={bar.negative ? "fill-destructive" : "fill-accent"}
          >
            <title>
              {tooltipText(points[bar.index], series.key, granularity)}
            </title>
          </rect>
        ))}

        {labels.map((label) => (
          <text
            key={label.index}
            x={LEFT + label.index * slot + slot / 2}
            y={HEIGHT - 6}
            textAnchor="middle"
            className="fill-secondary/60 text-[10px]"
          >
            {label.text}
          </text>
        ))}
      </svg>
    </div>
  );
}
