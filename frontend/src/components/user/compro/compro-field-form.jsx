"use client";

// Taruh di components/user/compro-field-form.jsx
// Form editor compro yang dibuat dari `template.schema` (satu komponen untuk semua template):
// theme -> kartu "Tampilan", tiap section -> satu kartu, tiap field -> input sesuai `type`.
// Nilai disimpan di content (lihat compro-content-model.js). Tidak memakai <form>, jadi Enter tidak mengirim apa pun.
//
// props:
//  - schema, content
//  - onChange(path: (string|number)[], value): path dari akar content, mis. ["sections","hero","title"]
//  - errors: Map(path "sections.hero.title" -> teks) dari parseContentErrors
//  - disabled

import { IoChevronDown, IoChevronUp, IoClose } from "react-icons/io5";
import Button from "../../button.jsx";
import Input from "../../input-field.jsx";
import ComproImageField from "./compro-image-field.jsx";
import {
  newListItem,
  sectionList,
  themeFields,
} from "./compro-content-model.js";

const controlClass =
  "w-full rounded-xl border border-secondary/50 bg-transparent p-2 text-secondary outline-none focus:border-2 focus:border-secondary disabled:opacity-50";

const INPUT_TYPE = { email: "email", phone: "tel", url: "url" };
const DEFAULT_LIST_MAX = 20; // default backend kalau schema tidak menyebut `max`

function Note({ help, error }) {
  return (
    <>
      {help && <p className="text-sm text-secondary/60">{help}</p>}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </>
  );
}

function ListField({
  field,
  value,
  path,
  onChange,
  errors,
  disabled,
  error,
  label,
}) {
  const items = Array.isArray(value) ? value : [];
  const max = field.max ?? DEFAULT_LIST_MAX;
  const children = field.fields ?? [];

  const set = (next) => onChange(path, next);
  const move = (i, dir) => {
    const next = [...items];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    set(next);
  };

  return (
    <div className="flex flex-col gap-2">
      <p className="text-secondary">
        {label}{" "}
        <span className="text-sm text-secondary/50">
          ({items.length}/{max})
        </span>
      </p>

      {items.map((item, i) => (
        <div key={i} className="flex flex-col gap-3 rounded-xl bg-surface p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium text-secondary">Item {i + 1}</p>
            <div className="flex gap-1">
              <button
                type="button"
                aria-label="Naikkan"
                disabled={disabled || i === 0}
                onClick={() => move(i, -1)}
                className="rounded-full p-1 text-secondary disabled:opacity-30"
              >
                <IoChevronUp />
              </button>
              <button
                type="button"
                aria-label="Turunkan"
                disabled={disabled || i === items.length - 1}
                onClick={() => move(i, 1)}
                className="rounded-full p-1 text-secondary disabled:opacity-30"
              >
                <IoChevronDown />
              </button>
              <button
                type="button"
                aria-label="Hapus item"
                disabled={disabled}
                onClick={() => set(items.filter((_, idx) => idx !== i))}
                className="rounded-full p-1 text-destructive disabled:opacity-30"
              >
                <IoClose />
              </button>
            </div>
          </div>
          <FieldGroup
            fields={children}
            values={item}
            path={[...path, i]}
            onChange={onChange}
            errors={errors}
            disabled={disabled}
          />
        </div>
      ))}

      <div className="max-w-[200px]">
        <Button
          type="button"
          secondary
          label="Tambah item"
          disabled={disabled || items.length >= max}
          onClick={() => set([...items, newListItem(children)])}
        />
      </div>
      <Note help={field.help} error={error} />
    </div>
  );
}

function FieldControl({ field, value, path, onChange, errors, disabled }) {
  const pathStr = path.join(".");
  const name = `compro-${pathStr}`;
  const error = errors?.get(pathStr);
  const label = `${field.label}${field.required ? " *" : ""}`;
  const set = (v) => onChange(path, v);

  switch (field.type) {
    case "image":
      return (
        <ComproImageField
          field={field}
          label={label}
          value={value}
          onChange={set}
          disabled={disabled}
          error={error}
        />
      );

    case "list":
      return (
        <ListField
          field={field}
          label={label}
          value={value}
          path={path}
          onChange={onChange}
          errors={errors}
          disabled={disabled}
          error={error}
        />
      );

    case "textarea":
      return (
        <label className="flex flex-col gap-1 text-secondary">
          {label}
          <textarea
            value={value ?? ""}
            rows={4}
            disabled={disabled}
            onChange={(e) => set(e.target.value)}
            className={controlClass}
          />
          <Note help={field.help} error={error} />
        </label>
      );

    case "color":
      return (
        <label className="flex flex-col gap-1 text-secondary">
          {label}
          <input
            type="color"
            value={value || "#000000"}
            disabled={disabled}
            onChange={(e) => set(e.target.value)}
            className="h-10 w-16 cursor-pointer rounded-xl border border-secondary/50 bg-transparent p-1"
          />
          <Note help={field.help} error={error} />
        </label>
      );

    case "select":
      return (
        <label className="flex flex-col gap-1 text-secondary">
          {label}
          <select
            value={value ?? ""}
            disabled={disabled}
            onChange={(e) => set(e.target.value)}
            className={controlClass}
          >
            <option value="">— pilih —</option>
            {(field.options ?? []).map((o) => (
              <option key={o.value} value={o.value}>
                {o.label ?? o.value}
              </option>
            ))}
          </select>
          <Note help={field.help} error={error} />
        </label>
      );

    case "boolean":
      return (
        <div className="flex flex-col gap-1">
          <label className="flex cursor-pointer items-center gap-2 text-secondary">
            <input
              type="checkbox"
              checked={value === true}
              disabled={disabled}
              onChange={(e) => set(e.target.checked)}
              className="h-4 w-4 cursor-pointer accent-accent"
            />
            {label}
          </label>
          <Note help={field.help} error={error} />
        </div>
      );

    case "number":
      return (
        <div className="flex flex-col gap-1">
          <Input
            type="number"
            name={name}
            label={label}
            value={value ?? ""}
            min={field.min}
            max={field.max}
            step={field.integer ? 1 : "any"}
            disabled={disabled}
            onChange={(e) =>
              set(e.target.value === "" ? "" : Number(e.target.value))
            }
          />
          <Note help={field.help} error={error} />
        </div>
      );

    default: // text, url, email, phone
      return (
        <div className="flex flex-col gap-1">
          <Input
            type={INPUT_TYPE[field.type] ?? "text"}
            name={name}
            label={label}
            value={value ?? ""}
            disabled={disabled}
            onChange={(e) => set(e.target.value)}
          />
          <Note help={field.help} error={error} />
        </div>
      );
  }
}

export function FieldGroup({
  fields = [],
  values,
  path,
  onChange,
  errors,
  disabled,
}) {
  return (
    <div className="flex flex-col gap-4">
      {fields.map((f) => (
        <FieldControl
          key={f.key}
          field={f}
          value={values?.[f.key]}
          path={[...path, f.key]}
          onChange={onChange}
          errors={errors}
          disabled={disabled}
        />
      ))}
    </div>
  );
}

function Card({ title, help, children }) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl bg-primary p-4">
      <div>
        <p className="text-xl font-semibold text-secondary">{title}</p>
        {help && <p className="text-sm text-secondary/60">{help}</p>}
      </div>
      {children}
    </section>
  );
}

export default function ComproFieldForm({
  schema,
  content,
  onChange,
  errors,
  disabled,
}) {
  const theme = themeFields(schema);

  return (
    <div className="flex flex-col gap-4">
      {theme.length > 0 && (
        <Card title="Tampilan">
          <FieldGroup
            fields={theme}
            values={content?.theme}
            path={["theme"]}
            onChange={onChange}
            errors={errors}
            disabled={disabled}
          />
        </Card>
      )}
      {sectionList(schema).map((s) => (
        <Card key={s.key} title={s.label} help={s.help}>
          <FieldGroup
            fields={s.fields ?? []}
            values={content?.sections?.[s.key]}
            path={["sections", s.key]}
            onChange={onChange}
            errors={errors}
            disabled={disabled}
          />
        </Card>
      ))}
    </div>
  );
}
