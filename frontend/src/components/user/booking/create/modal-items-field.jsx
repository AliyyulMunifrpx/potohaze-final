"use client";

import { IoAddOutline, IoTrashOutline } from "react-icons/io5";
import Input from "../../../input-field.jsx"; // sesuaikan path
import { formatRupiahInput } from "../../../../lib/format.js";

const MAX_ROWS = 100;

const ICON_BUTTON =
  "rounded-full bg-surface p-2 enabled:cursor-pointer disabled:cursor-not-allowed disabled:opacity-40";
const PILL_BUTTON =
  "flex items-center gap-1 rounded-full bg-surface px-4 py-2 text-sm text-secondary enabled:cursor-pointer enabled:hover:bg-secondary/10 disabled:cursor-not-allowed disabled:opacity-40";

let rowCounter = 0;
const newKey = () => `modal-${++rowCounter}`;

const fromTemplate = (item) => ({
  key: item.id,
  name: item.name,
  amount: formatRupiahInput(item.amount),
  fromTemplate: true,
});

/*
  Dipakai lewat `render` di field Form:
  render: ({ value, onChange }) => (
    <ModalItemsField value={value} onChange={onChange} template={[{ id, name, amount }]} />
  )

  value:
    ""       = belum disentuh. Baris diambil dari template, dan field
               modal_items TIDAK dikirim (server menyalin template).
    [ ... ]  = daftar eksplisit [{ key, name, amount (teks ber-mask), fromTemplate }],
               dikirim sebagai modal_items (termasuk [] = booking tanpa modal).
*/
export default function ModalItemsField({
  value,
  onChange,
  template = [],
  loading = false,
  canAddCustom = true,
}) {
  const touched = Array.isArray(value);
  const rows = touched ? value : template.map(fromTemplate);

  // Mengubah apa pun mengubah status jadi "disentuh": daftar template
  // disalin jadi daftar eksplisit lalu dimodifikasi.
  const update = (key, patch) =>
    onChange(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const remove = (key) => onChange(rows.filter((r) => r.key !== key));
  const add = () =>
    onChange([
      ...rows,
      { key: newKey(), name: "", amount: "", fromTemplate: false },
    ]);

  return (
    <div className="flex flex-col gap-2">
      {rows.map((row) => (
        <div
          key={row.key}
          className="flex flex-col gap-2 rounded-xl border border-secondary/15 p-3 sm:flex-row sm:items-center"
        >
          <div className="flex-1">
            <Input
              type="text"
              placeholder="Nama modal, mis. Sewa kostum"
              value={row.name}
              // nama item dari template terkunci; item custom bebas diisi
              disabled={row.fromTemplate}
              onChange={(e) => update(row.key, { name: e.target.value })}
            />
          </div>
          <div className="sm:w-44">
            <Input
              type="text"
              inputMode="numeric"
              placeholder="Rp 50.000"
              value={row.amount}
              onChange={(e) =>
                update(row.key, { amount: formatRupiahInput(e.target.value) })
              }
            />
          </div>
          <button
            type="button"
            aria-label={`Hapus ${row.name || "item modal"}`}
            onClick={() => remove(row.key)}
            className={ICON_BUTTON}
          >
            <IoTrashOutline className="text-xl text-destructive" />
          </button>
        </div>
      ))}

      {rows.length === 0 && (
        <p className="text-sm text-secondary/60">
          {touched
            ? "Booking ini tanpa modal."
            : loading
              ? "Memuat template modal..."
              : "Belum ada template modal."}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {canAddCustom && (
          <button
            type="button"
            onClick={add}
            disabled={rows.length >= MAX_ROWS}
            className={PILL_BUTTON}
          >
            <IoAddOutline className="text-lg" />
            Tambah item
          </button>
        )}
        {touched && (
          <button
            type="button"
            onClick={() => onChange("")}
            className={PILL_BUTTON}
          >
            Kembalikan ke template
          </button>
        )}
      </div>
    </div>
  );
}
