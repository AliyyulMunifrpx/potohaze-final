"use client";

import { useId } from "react";
import { INPUT_CLASS } from "./editable-field.jsx";

/*
  Input tanggal + jam. value / onChange memakai format "YYYY-MM-DDTHH:mm"
  (jam dinding di zona user, tanpa offset). Ubah ke ISO UTC sebelum dikirim
  ke server dengan zonedLocalToIso() dari lib/datetime.js.

  optional -> muncul tombol "Kosongkan" kalau sudah terisi
*/
export default function DateTimeField({
  label,
  value,
  onChange,
  disabled = false,
  optional = false,
  hint,
  min,
  className = "",
}) {
  const id = useId();

  return (
    <div className={`flex min-w-0 flex-col gap-1 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs text-secondary/60">
          {label}
        </label>

        {optional && value && !disabled && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="cursor-pointer text-xs text-secondary/60 transition-colors hover:text-accent"
          >
            Kosongkan
          </button>
        )}
      </div>

      <input
        id={id}
        type="datetime-local"
        step={60}
        value={value ?? ""}
        min={min}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className={INPUT_CLASS}
      />

      {hint && <p className="text-xs text-secondary/50">{hint}</p>}
    </div>
  );
}
