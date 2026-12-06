"use client";

import { useState } from "react";
import { twMerge } from "tailwind-merge";
import Button from "./button.jsx";

export const INPUT_CLASS =
  "min-w-0 w-full rounded-lg border border-secondary/15 bg-primary px-3 py-2 text-sm text-secondary outline-none focus:border-secondary/40 disabled:opacity-60";

/*
  Satu field pada tampilan detail. Tiga perilaku:

  1. Terisi          -> tampil sebagai teks.
  2. Kosong          -> langsung tampil input + tombol Simpan sendiri (isi cepat).
  3. editing = true  -> selalu input, TANPA tombol Simpan per-field. Simpan
                        ditangani satu tombol di induknya (simpan semua).

  Tambahan: optional = true membuat field kosong tampil sebagai tautan
  "+ Tambah ..." dulu, supaya field yang tidak penting tidak memenuhi layar.

  Props:
    label, value (isi draft), originalValue (isi tersimpan)
    editing, multiline, optional, saving
    type         tipe <input>, mis. "email" / "tel" (default "text")
    placeholder  default: "Isi {label}..."
    format       (value) => node, untuk tampilan teks, mis. awalan "@"
    className    class tambahan untuk pembungkus
    onChange(value), onSave()
*/
export default function EditableField({
  label,
  value,
  originalValue,
  editing = false,
  multiline = false,
  optional = false,
  saving = false,
  type = "text",
  placeholder,
  format,
  className = "",
  onChange,
  onSave,
}) {
  const [adding, setAdding] = useState(false);

  // "Kosong" ditentukan dari nilai asli, bukan draft. Kalau dari draft,
  // input hilang begitu user mengetik 1 huruf.
  const wasEmpty = originalValue === "" || originalValue == null;
  const dirty = (value ?? "") !== (originalValue ?? "");

  const collapsed = optional && wasEmpty && !editing && !adding;
  const showInput = !collapsed && (editing || wasEmpty);

  const wrapperClass = twMerge(
    "flex min-w-0 flex-col gap-1",
    multiline && "sm:col-span-2",
    className,
  );

  if (collapsed) {
    return (
      <div className={wrapperClass}>
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="w-fit cursor-pointer text-sm text-secondary/60 transition-colors hover:text-accent"
        >
          + Tambah {label.toLowerCase()}
        </button>
      </div>
    );
  }

  const hint = placeholder ?? `Isi ${label.toLowerCase()}...`;

  return (
    <div className={wrapperClass}>
      <span className="text-xs text-secondary/60">{label}</span>

      {showInput ? (
        <div className="flex min-w-0 items-start gap-2">
          {multiline ? (
            <textarea
              rows={2}
              autoFocus={adding}
              disabled={saving}
              value={value ?? ""}
              onChange={(e) => onChange?.(e.target.value)}
              onBlur={() => {
                if (adding && !dirty) setAdding(false);
              }}
              placeholder={hint}
              className={`${INPUT_CLASS} resize-y`}
            />
          ) : (
            <input
              type={type}
              autoFocus={adding}
              disabled={saving}
              value={value ?? ""}
              onChange={(e) => onChange?.(e.target.value)}
              onKeyDown={(e) => {
                // Enter menyimpan, hanya untuk isi cepat di luar mode edit
                if (e.key === "Enter" && !editing && dirty && !saving) {
                  e.preventDefault();
                  onSave?.();
                }
              }}
              onBlur={() => {
                if (adding && !dirty) setAdding(false);
              }}
              placeholder={hint}
              className={INPUT_CLASS}
            />
          )}

          {!editing && (
            <Button
              type="button"
              label={saving ? "..." : "Simpan"}
              disabled={!dirty || saving}
              onClick={() => onSave?.()}
            />
          )}
        </div>
      ) : (
        <span className="whitespace-pre-wrap break-words">
          {format ? format(value) : value}
        </span>
      )}
    </div>
  );
}
