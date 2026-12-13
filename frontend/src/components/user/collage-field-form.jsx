"use client";

// Taruh di components/collage/collage-field-form.jsx
// Form "kustomisasi" untuk user, dibuat dari `template.fields`. Tipe yang dipakai kolase:
// text, textarea, color, select, boolean, number. Nilai disimpan di `values[field.key]`
// (itulah yang dibaca renderer lewat { bind }); `label` hanya tulisan di form.
//
// Catatan: dokumen menyebut form generik dari compro. Kalau proyekmu sudah punya komponennya,
// bisa dipakai menggantikan file ini.

import Input from "../input-field.jsx";

const controlClass =
  "w-full rounded-xl border border-secondary/50 bg-transparent p-2 text-secondary outline-none focus:border-2 focus:border-secondary disabled:opacity-50";

function Help({ text }) {
  return text ? <p className="text-sm text-secondary/60">{text}</p> : null;
}

function FieldControl({ field, value, onChange }) {
  const name = `field-${field.key}`;

  switch (field.type) {
    case "textarea":
      return (
        <label className="flex flex-col gap-1 text-secondary">
          {field.label}
          <textarea
            value={value ?? ""}
            rows={3}
            onChange={(e) => onChange(e.target.value)}
            className={controlClass}
          />
          <Help text={field.help} />
        </label>
      );

    case "color":
      return (
        <label className="flex flex-col gap-1 text-secondary">
          {field.label}
          <input
            type="color"
            value={value || "#000000"}
            onChange={(e) => onChange(e.target.value)}
            className="h-10 w-16 cursor-pointer rounded-xl border border-secondary/50 bg-transparent p-1"
          />
          <Help text={field.help} />
        </label>
      );

    case "select": {
      // options: [{ value, label }] (format select dari compro)
      const options = (field.options ?? []).map((o) =>
        typeof o === "object" ? o : { value: o, label: o },
      );
      return (
        <label className="flex flex-col gap-1 text-secondary">
          {field.label}
          <select
            value={value ?? ""}
            onChange={(e) => onChange(e.target.value)}
            className={controlClass}
          >
            {options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label ?? o.value}
              </option>
            ))}
          </select>
          <Help text={field.help} />
        </label>
      );
    }

    case "boolean":
      return (
        <div className="flex flex-col gap-1">
          <label className="flex cursor-pointer items-center gap-2 text-secondary">
            <input
              type="checkbox"
              checked={!!value}
              onChange={(e) => onChange(e.target.checked)}
              className="h-4 w-4 cursor-pointer accent-accent"
            />
            {field.label}
          </label>
          <Help text={field.help} />
        </div>
      );

    case "number":
      return (
        <div className="flex flex-col gap-1">
          <Input
            type="number"
            name={name}
            label={field.label}
            value={value ?? ""}
            min={field.min}
            max={field.max}
            step={field.step}
            onChange={(e) =>
              onChange(e.target.value === "" ? "" : Number(e.target.value))
            }
          />
          <Help text={field.help} />
        </div>
      );

    default: // text
      return (
        <div className="flex flex-col gap-1">
          <Input
            name={name}
            label={field.label}
            value={value ?? ""}
            onChange={(e) => onChange(e.target.value)}
          />
          <Help text={field.help} />
        </div>
      );
  }
}

export default function CollageFieldForm({ fields = [], values, onChange }) {
  if (fields.length === 0) return null;

  return (
    <div className="flex flex-col gap-4">
      {fields.map((field) => (
        <FieldControl
          key={field.key}
          field={field}
          value={values[field.key]}
          onChange={(v) => onChange(field.key, v)}
        />
      ))}
    </div>
  );
}
