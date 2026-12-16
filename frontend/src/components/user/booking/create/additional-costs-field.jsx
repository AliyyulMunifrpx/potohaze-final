"use client";

import { IoAddOutline, IoTrashOutline } from "react-icons/io5";
import Input from "../../../input-field.jsx"; // sesuaikan path
import { formatRupiahInput } from "../../../../lib/format.js";

const MAX_ROWS = 50;

const SELECT =
  "w-full rounded-xl border border-secondary/20 bg-primary px-3 py-3 text-secondary outline-none transition-colors focus:border-accent disabled:opacity-50";
const ICON_BUTTON =
  "rounded-full bg-surface p-2 enabled:cursor-pointer disabled:cursor-not-allowed disabled:opacity-40";
const ADD_BUTTON =
  "flex items-center gap-1 self-start rounded-full bg-surface px-4 py-2 text-sm text-secondary enabled:cursor-pointer enabled:hover:bg-secondary/10 disabled:cursor-not-allowed disabled:opacity-40";

let rowCounter = 0;
const newKey = () => `cost-${++rowCounter}`;

/*
  Dipakai lewat `render` di field Form:
  render: ({ value, onChange }) => (
    <AdditionalCostsField value={value} onChange={onChange} options={[{ id, name }]} />
  )

  value: [{ key, additional_cost_id, price (teks ber-mask), note }]
*/
export default function AdditionalCostsField({
  value,
  onChange,
  options = [],
  loading = false,
}) {
  const rows = Array.isArray(value) ? value : [];
  const usedIds = new Set(
    rows.map((r) => r.additional_cost_id).filter(Boolean),
  );
  const hasFreeOption = options.some((o) => !usedIds.has(o.id));

  const update = (key, patch) =>
    onChange(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const remove = (key) => onChange(rows.filter((r) => r.key !== key));
  const add = () =>
    onChange([
      ...rows,
      { key: newKey(), additional_cost_id: "", price: "", note: "" },
    ]);

  return (
    <div className="flex flex-col gap-2">
      {rows.map((row) => (
        <div
          key={row.key}
          className="flex flex-col gap-2 rounded-xl border border-secondary/15 p-3"
        >
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <select
              aria-label="Jenis biaya"
              value={row.additional_cost_id}
              onChange={(e) =>
                update(row.key, { additional_cost_id: e.target.value })
              }
              className={SELECT}
            >
              <option value="">{loading ? "Memuat..." : "Pilih biaya"}</option>
              {/* jenis yang sudah dipilih di baris lain tidak muncul lagi */}
              {options
                .filter(
                  (o) => o.id === row.additional_cost_id || !usedIds.has(o.id),
                )
                .map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
            </select>

            <Input
              type="text"
              inputMode="numeric"
              placeholder="Rp 50.000"
              value={row.price}
              onChange={(e) =>
                update(row.key, { price: formatRupiahInput(e.target.value) })
              }
            />
          </div>

          <div className="flex items-center gap-2">
            <div className="flex-1">
              <Input
                type="text"
                placeholder="Catatan (opsional)"
                value={row.note}
                onChange={(e) => update(row.key, { note: e.target.value })}
              />
            </div>
            <button
              type="button"
              aria-label="Hapus biaya"
              onClick={() => remove(row.key)}
              className={ICON_BUTTON}
            >
              <IoTrashOutline className="text-xl text-destructive" />
            </button>
          </div>
        </div>
      ))}

      {!loading && options.length === 0 && (
        <p className="text-sm text-secondary/60">
          Belum ada jenis biaya tambahan. Tambahkan dulu di halaman Biaya
          Tambahan.
        </p>
      )}

      <button
        type="button"
        onClick={add}
        disabled={rows.length >= MAX_ROWS || !hasFreeOption}
        className={ADD_BUTTON}
      >
        <IoAddOutline className="text-lg" />
        Tambah biaya
      </button>
    </div>
  );
}
