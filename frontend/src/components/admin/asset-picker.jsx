"use client";

// Taruh di components/collage/asset-picker.jsx (satu folder dengan collage-inspector.jsx)

import { useState } from "react";

/**
 * props:
 *  - label: judul kolom
 *  - assets: [{ id, name, url }]
 *  - value: id aset terpilih ("" / null = belum ada)
 *  - onChange(id): id aset yang dipilih, "" kalau dikosongkan
 */
export default function AssetPicker({
  label,
  assets = [],
  value,
  onChange,
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const selected = assets.find((a) => a.id === value);
  const q = query.trim().toLowerCase();
  const filtered = q
    ? assets.filter((a) => (a.name ?? "").toLowerCase().includes(q))
    : assets;

  const pick = (id) => {
    onChange(id);
    setOpen(false);
    setQuery("");
  };

  return (
    <div className="flex flex-col gap-1 text-sm text-secondary">
      {label && <span>{label}</span>}

      <button
        type="button"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-3 rounded-xl border border-secondary/30 p-2 text-left disabled:opacity-50"
      >
        {selected ? (
          <img
            src={selected.url}
            alt=""
            crossOrigin="anonymous"
            className="h-12 w-12 shrink-0 rounded-lg bg-secondary/10 object-contain"
          />
        ) : (
          <span className="h-12 w-12 shrink-0 rounded-lg border border-dashed border-secondary/40" />
        )}
        <span className="min-w-0 flex-1 truncate">
          {selected?.name ?? "Belum ada gambar"}
        </span>
        <span className="shrink-0 text-xs text-secondary/60">
          {open ? "Tutup" : "Pilih"}
        </span>
      </button>

      {open && !disabled && (
        <div className="flex flex-col gap-2 rounded-xl border border-secondary/20 p-2">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama gambar"
            aria-label="Cari nama gambar"
            className="rounded-lg border border-secondary/30 bg-surface px-2 py-1"
          />

          {filtered.length === 0 ? (
            <p className="py-4 text-center text-secondary/60">
              {assets.length === 0
                ? "Belum ada gambar tersimpan. Unggah dulu."
                : "Tidak ada nama yang cocok."}
            </p>
          ) : (
            <div className="grid max-h-64 grid-cols-3 gap-2 overflow-y-auto p-0.5">
              {filtered.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  title={a.name}
                  aria-pressed={a.id === value}
                  onClick={() => pick(a.id)}
                  className={`flex min-w-0 flex-col gap-1 rounded-lg border p-1 ${
                    a.id === value
                      ? "border-secondary ring-2 ring-secondary"
                      : "border-secondary/20 hover:border-secondary/60"
                  }`}
                >
                  <img
                    src={a.url}
                    alt=""
                    loading="lazy"
                    crossOrigin="anonymous"
                    className="aspect-square w-full rounded bg-secondary/10 object-contain"
                  />
                  <span className="truncate text-xs">{a.name}</span>
                </button>
              ))}
            </div>
          )}

          {value && (
            <button
              type="button"
              onClick={() => pick("")}
              className="self-start text-xs underline"
            >
              Kosongkan pilihan
            </button>
          )}
        </div>
      )}
    </div>
  );
}
