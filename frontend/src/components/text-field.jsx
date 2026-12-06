"use client";

import { useId } from "react";
import { INPUT_CLASS } from "./editable-field.jsx";

/*
  Input teks dengan label, petunjuk, dan pesan error. multiline = textarea.
  Untuk tanggal-jam pakai DateTimeField, untuk tampilan detail pakai EditableField.
*/
export default function TextField({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  hint,
  error,
  disabled = false,
  multiline = false,
  rows = 3,
  maxLength,
  autoComplete,
  inputMode,
  className = "",
}) {
  const id = useId();
  const noteId = `${id}-note`;
  const describedBy = error || hint ? noteId : undefined;

  const shared = {
    id,
    value: value ?? "",
    disabled,
    maxLength,
    placeholder,
    autoComplete,
    "aria-describedby": describedBy,
    "aria-invalid": error ? true : undefined,
    onChange: (e) => onChange(e.target.value),
  };

  return (
    <div className={`flex min-w-0 flex-col gap-1 ${className}`}>
      <label htmlFor={id} className="text-xs text-secondary/60">
        {label}
      </label>

      {multiline ? (
        <textarea
          {...shared}
          rows={rows}
          className={`${INPUT_CLASS} resize-y`}
        />
      ) : (
        <input
          {...shared}
          type={type}
          inputMode={inputMode}
          className={INPUT_CLASS}
        />
      )}

      {error ? (
        <p id={noteId} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={noteId} className="text-xs text-secondary/50">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
