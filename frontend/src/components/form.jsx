"use client";

import { useRef, useState } from "react";
import { twMerge } from "tailwind-merge";
import Button from "./button.jsx"; // sesuaikan path
import Input from "./input-field.jsx"; // sesuaikan path

const COLS = { 1: "", 2: "md:grid-cols-2", 3: "md:grid-cols-3" };
const SPAN = { 1: "", 2: "md:col-span-2", 3: "md:col-span-3" };

const NATIVE =
  "w-full rounded-xl border border-secondary/20 bg-primary px-3 py-3 text-secondary outline-none transition-colors focus:border-accent disabled:opacity-50";

const isEmpty = (v) =>
  v === undefined || v === null || (typeof v === "string" && v.trim() === "");

function checkField(field, value, values) {
  if (field.required && isEmpty(value)) {
    return typeof field.required === "string" ? field.required : "Wajib diisi";
  }
  if (!isEmpty(value) && field.validate) {
    return field.validate(value, values) || "";
  }
  return "";
}

/* Satu-satunya tempat yang perlu diubah kalau props Input-mu berbeda */ function Control({
  field,
  value,
  error,
  disabled,
  onChange,
  onBlur,
}) {
  const common = {
    name: field.name,
    value,
    disabled: disabled || field.disabled,
    // field.format merapikan nilai saat diketik (mis. "200000" -> "Rp 200.000")
    onChange: (e) =>
      onChange(field.format ? field.format(e.target.value) : e.target.value),
    onBlur,
    inputMode: field.inputMode,
    "aria-invalid": error ? true : undefined,
  };

  if (field.render) {
    return field.render({ value, error, onChange, field });
  }

  if (field.type === "textarea") {
    return (
      <textarea
        {...common}
        id={field.name}
        rows={field.rows ?? 4}
        placeholder={field.placeholder}
        className={NATIVE}
      />
    );
  }

  if (field.type === "select") {
    return (
      <select {...common} id={field.name} className={NATIVE}>
        {field.placeholder && <option value="">{field.placeholder}</option>}
        {(field.options ?? []).map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    );
  }

  // Input kamu mengurus label dan pesan error sendiri
  return (
    <Input
      {...common}
      label={
        field.label ? (
          <>
            {field.label}
            {field.required && <span className="text-destructive"> *</span>}
          </>
        ) : undefined
      }
      error={error}
      type={field.type ?? "text"}
      placeholder={field.placeholder}
      autoComplete={field.autoComplete}
      className={error ? "border-destructive" : ""}
    />
  );
}

/*
  fields: [{
    name: "email",              // wajib, jadi key di values
    label: "Email",
    type: "text" | "email" | "password" | "number" | "textarea" | "select" | ...,
    placeholder, defaultValue, options (select), rows (textarea),
    required: true | "pesan khusus",
    validate: (value, values) => "pesan error" | "" ,
    format: (value) => string,  // dijalankan tiap ketikan, juga ke nilai awal
                                // (mis. formatRupiahInput untuk field uang)
    inputMode: "numeric" | "decimal" | "tel" | ...,  // jenis keyboard di HP
    span: 1 | 2 | 3,            // lebar kolom saat columns > 1
    hint: "teks bantuan",
    disabled: true,
    render: ({ value, error, onChange, field }) => <JSX />,  // kontrol custom
  }]
*/
export default function Form({
  fields,
  initialValues = {},
  onSubmit, // async (values) => {}; throw Error untuk menampilkan pesan gagal
  submitLabel = "Simpan",
  submitIcon,
  cancelLabel, // isi untuk menampilkan tombol batal
  onCancel,
  columns = 1,
  resetOnSuccess = false,
  className = "",
  actionsClassName = "",
  children, // slot tambahan di atas tombol (mis. checkbox, link lupa password)
}) {
  const initial = () =>
    Object.fromEntries(
      fields.map((f) => {
        const raw = initialValues[f.name] ?? f.defaultValue ?? "";
        return [f.name, f.format ? f.format(raw) : raw];
      }),
    );

  const formRef = useRef(null);
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const setValue = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors((e) => ({ ...e, [name]: "" }));
  };

  const validateOne = (field) =>
    setErrors((e) => ({
      ...e,
      [field.name]: checkField(field, values[field.name], values),
    }));

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;

    const found = {};
    for (const f of fields) {
      const msg = checkField(f, values[f.name], values);
      if (msg) found[f.name] = msg;
    }
    setErrors(found);
    setFormError("");

    const firstBad = Object.keys(found)[0];
    if (firstBad) {
      formRef.current?.querySelector(`[name="${firstBad}"]`)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit?.(values);
      if (resetOnSuccess) setValues(initial());
    } catch (err) {
      if (err?.fieldErrors) setErrors(err.fieldErrors); // { email: "Sudah dipakai" }
      setFormError(err?.message || "Terjadi kesalahan, coba lagi");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      className={twMerge("flex w-full flex-col gap-4", className)}
    >
      <div className={twMerge("grid grid-cols-1 gap-4", COLS[columns])}>
        {fields.map((field) => {
          const usesInput =
            !field.render &&
            field.type !== "textarea" &&
            field.type !== "select";
          const error = errors[field.name];

          return (
            <div
              key={field.name}
              className={twMerge("flex flex-col gap-1", SPAN[field.span ?? 1])}
            >
              {/* Label dan error digambar Form hanya untuk kontrol selain Input */}
              {!usesInput && field.label && (
                <label
                  htmlFor={field.name}
                  className="text-sm font-medium text-secondary"
                >
                  {field.label}
                  {field.required && (
                    <span className="text-destructive"> *</span>
                  )}
                </label>
              )}

              <Control
                field={field}
                value={values[field.name]}
                error={error}
                disabled={submitting}
                onChange={(v) => setValue(field.name, v)}
                onBlur={() => validateOne(field)}
              />

              {!usesInput && error && (
                <p className="text-xs text-destructive">{error}</p>
              )}

              {!error && field.hint && (
                <p className="text-xs text-secondary/60">{field.hint}</p>
              )}
            </div>
          );
        })}
      </div>
      {children}

      {formError && (
        <p role="alert" className="text-sm text-destructive">
          {formError}
        </p>
      )}

      <div className={twMerge("flex gap-2", actionsClassName)}>
        <Button
          type="submit"
          className="w-full"
          label={submitting ? "Memproses..." : submitLabel}
          Icon={submitIcon}
          disabled={submitting}
        />
        {cancelLabel && (
          <Button
            type="button"
            secondary
            label={cancelLabel}
            onClick={onCancel}
            disabled={submitting}
          />
        )}
      </div>
    </form>
  );
}
