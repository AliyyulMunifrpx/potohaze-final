"use client";

// Taruh di components/admin/compro-schema-editor.jsx
// Editor form untuk schema template compro: Tampilan (theme) + daftar bagian (section), tiap bagian
// berisi field. Field bertipe "list" berisi field lagi (satu tingkat, tanpa list di dalam list).
//
// Gaya: komponen Input dan Button milik proyek. PENTING: Button tidak punya type bawaan, jadi di
// dalam <form> semua tombol di sini harus type="button" (lewat SmallButton).

import { useState } from "react";
import { twMerge } from "tailwind-merge";
import Button from "../button.jsx";
import Input from "../input-field.jsx";
import {
  FIELD_TYPES,
  TYPE_LABEL,
  changeFieldType,
  newField,
  newSection,
} from "./compro-schema-model.js";

const controlClass =
  "w-full rounded-xl border border-secondary/50 bg-transparent p-2 text-secondary outline-none focus:border-2 focus:border-secondary disabled:opacity-50";

function Field({ label, children, className = "" }) {
  return (
    <label className={twMerge("flex flex-col gap-1 text-secondary", className)}>
      {label}
      {children}
    </label>
  );
}

function SelectField({ label, value, onChange, options, className }) {
  return (
    <Field label={label} className={className}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={controlClass}
      >
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </Field>
  );
}

function CheckField({ checked, onChange, children }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-secondary">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="h-4 w-4 cursor-pointer accent-accent"
      />
      {children}
    </label>
  );
}

function SmallButton({ children, className = "", ...props }) {
  return (
    <Button
      type="button"
      secondary
      label={children}
      className={twMerge("px-4 py-2 text-sm", className)}
      {...props}
    />
  );
}

function NumberInput({ name, label, value, onChange, min, max }) {
  return (
    <Input
      type="number"
      name={name}
      label={label}
      value={value}
      min={min}
      max={max}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

// Pilihan dropdown: "Nilai" yang disimpan, "Tulisan" yang dilihat user.
function OptionsEditor({ idBase, options, onChange }) {
  const update = (i, patch) =>
    onChange(options.map((o, idx) => (idx === i ? { ...o, ...patch } : o)));

  return (
    <div className="flex flex-col gap-3 rounded-xl bg-surface p-3">
      <p className="text-sm text-secondary/60">
        Pilihan dropdown (1-30). Nilai = yang disimpan di data, Tulisan = yang
        dilihat user.
      </p>
      {options.map((o, i) => (
        <div
          key={i}
          className="grid grid-cols-1 items-end gap-2 sm:grid-cols-[1fr_1fr_auto]"
        >
          <Input
            name={`${idBase}-opt-${i}-value`}
            label="Nilai"
            placeholder="serif"
            value={o.value}
            onChange={(e) => update(i, { value: e.target.value })}
          />
          <Input
            name={`${idBase}-opt-${i}-label`}
            label="Tulisan"
            placeholder="Serif"
            value={o.label}
            onChange={(e) => update(i, { label: e.target.value })}
          />
          <SmallButton
            className="text-destructive"
            onClick={() => onChange(options.filter((_, idx) => idx !== i))}
          >
            Hapus
          </SmallButton>
        </div>
      ))}
      <SmallButton
        className="self-start"
        disabled={options.length >= 30}
        onClick={() => onChange([...options, { value: "", label: "" }])}
      >
        + Tambah pilihan
      </SmallButton>
    </div>
  );
}

function FieldEditor({
  idBase,
  field,
  onChange,
  allowList,
  open,
  onToggle,
  index,
  total,
  onMove,
  onRemove,
}) {
  const set = (name) => (value) => onChange({ ...field, [name]: value });
  const n = (s) => `${idBase}-${s}`; // id unik untuk komponen Input
  const typeOptions = FIELD_TYPES.filter(([v]) => allowList || v !== "list");
  const optionValues = field.options
    .map((o) => (o.value ?? "").trim())
    .filter(Boolean);
  const hasDefault = field.type !== "image" && field.type !== "list";

  return (
    <div className="rounded-2xl bg-secondary/5">
      <div className="flex flex-wrap items-center gap-2 p-3">
        <button
          type="button"
          onClick={onToggle}
          className="flex min-w-[160px] flex-1 cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 text-left text-secondary"
        >
          <span className="rounded-full bg-accent/15 px-3 py-1 text-sm font-medium">
            {TYPE_LABEL[field.type]}
          </span>
          <span className="truncate">
            {field.label || (
              <span className="text-secondary/50">(tanpa label)</span>
            )}
          </span>
          <span className="text-sm text-secondary/50">{field.key}</span>
          {field.required && <span className="text-sm text-accent">wajib</span>}
        </button>
        <SmallButton disabled={index === 0} onClick={() => onMove(-1)}>
          ↑
        </SmallButton>
        <SmallButton disabled={index === total - 1} onClick={() => onMove(1)}>
          ↓
        </SmallButton>
        <SmallButton className="text-destructive" onClick={onRemove}>
          Hapus
        </SmallButton>
      </div>

      {open && (
        <div className="flex flex-col gap-4 px-4 pb-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              name={n("key")}
              label="Key (nama di data)"
              placeholder="title"
              value={field.key}
              onChange={(e) => set("key")(e.target.value)}
            />
            <Input
              name={n("label")}
              label="Label (tulisan di form)"
              placeholder="Judul"
              value={field.label}
              onChange={(e) => set("label")(e.target.value)}
            />
          </div>
          <Input
            name={n("help")}
            label="Petunjuk (opsional)"
            value={field.help}
            onChange={(e) => set("help")(e.target.value)}
          />
          <div className="flex flex-wrap items-end gap-4">
            <SelectField
              label="Tipe"
              value={field.type}
              onChange={(type) => onChange(changeFieldType(field, type))}
              options={typeOptions}
              className="min-w-[200px]"
            />
            <CheckField
              checked={field.required}
              onChange={(e) => set("required")(e.target.checked)}
            >
              Wajib diisi (dipaksa saat publish)
            </CheckField>
          </div>

          {(field.type === "text" || field.type === "textarea") && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <NumberInput
                name={n("min_length")}
                label="Panjang minimal"
                value={field.min_length}
                onChange={set("min_length")}
                min={0}
              />
              <NumberInput
                name={n("max_length")}
                label={`Panjang maksimal (bawaan ${field.type === "text" ? 200 : 2000})`}
                value={field.max_length}
                onChange={set("max_length")}
                min={1}
                max={field.type === "text" ? 500 : 10000}
              />
            </div>
          )}

          {field.type === "select" && (
            <OptionsEditor
              idBase={idBase}
              options={field.options}
              onChange={set("options")}
            />
          )}

          {field.type === "number" && (
            <div className="flex flex-wrap items-end gap-3">
              <div className="grid min-w-[240px] flex-1 grid-cols-2 gap-3">
                <NumberInput
                  name={n("min")}
                  label="Minimal"
                  value={field.min}
                  onChange={set("min")}
                />
                <NumberInput
                  name={n("max")}
                  label="Maksimal"
                  value={field.max}
                  onChange={set("max")}
                />
              </div>
              <CheckField
                checked={field.integer}
                onChange={(e) => set("integer")(e.target.checked)}
              >
                Hanya bilangan bulat
              </CheckField>
            </div>
          )}

          {hasDefault &&
            (field.type === "boolean" ? (
              <CheckField
                checked={field.default === true}
                onChange={(e) => set("default")(e.target.checked)}
              >
                Nilai awal: aktif
              </CheckField>
            ) : field.type === "select" ? (
              <SelectField
                label="Nilai awal (opsional)"
                value={field.default ?? ""}
                onChange={set("default")}
                options={[
                  ["", "(tanpa nilai awal)"],
                  ...optionValues.map((v) => [v, v]),
                ]}
              />
            ) : (
              <Input
                name={n("default")}
                type={field.type === "number" ? "number" : "text"}
                label="Nilai awal (opsional)"
                placeholder={field.type === "color" ? "#111111" : undefined}
                value={field.default ?? ""}
                onChange={(e) => set("default")(e.target.value)}
              />
            ))}

          {field.type === "list" && (
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <NumberInput
                  name={n("min")}
                  label="Item minimal (saat publish)"
                  value={field.min}
                  onChange={set("min")}
                  min={0}
                />
                <NumberInput
                  name={n("max")}
                  label="Item maksimal (bawaan 20, maks 50)"
                  value={field.max}
                  onChange={set("max")}
                  min={1}
                  max={50}
                />
              </div>
              <p className="text-sm text-secondary/60">
                Field di dalam tiap item (1-15, tanpa daftar di dalam daftar):
              </p>
              <FieldListEditor
                idBase={n("fields")}
                fields={field.fields}
                onChange={set("fields")}
                allowList={false}
                max={15}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function FieldListEditor({ idBase, fields, onChange, allowList, max }) {
  const [openUid, setOpenUid] = useState(null);
  const [newType, setNewType] = useState("text");
  const typeOptions = FIELD_TYPES.filter(([v]) => allowList || v !== "list");

  const update = (i, next) =>
    onChange(fields.map((f, idx) => (idx === i ? next : f)));

  const move = (i, dir) => {
    const to = i + dir;
    if (to < 0 || to >= fields.length) return;
    const next = [...fields];
    [next[i], next[to]] = [next[to], next[i]];
    onChange(next);
  };

  const add = () => {
    const field = newField(
      newType,
      fields.map((f) => f.key),
    );
    onChange([...fields, field]);
    setOpenUid(field.uid);
  };

  return (
    <div className="flex flex-col gap-3">
      {fields.length === 0 && (
        <p className="text-sm text-secondary/60">Belum ada field.</p>
      )}
      {fields.map((f, i) => (
        <FieldEditor
          key={f.uid}
          idBase={`${idBase}-${f.uid}`}
          field={f}
          onChange={(next) => update(i, next)}
          allowList={allowList}
          open={openUid === f.uid}
          onToggle={() => setOpenUid(openUid === f.uid ? null : f.uid)}
          index={i}
          total={fields.length}
          onMove={(dir) => move(i, dir)}
          onRemove={() => onChange(fields.filter((_, idx) => idx !== i))}
        />
      ))}
      <div className="flex flex-wrap items-end gap-3">
        <SelectField
          label="Tipe field baru"
          value={newType}
          onChange={setNewType}
          options={typeOptions}
          className="min-w-[200px]"
        />
        <Button
          type="button"
          label="+ Tambah field"
          className="px-4 py-2 text-sm"
          disabled={fields.length >= max}
          onClick={add}
        />
      </div>
    </div>
  );
}

function SectionEditor({
  section,
  onChange,
  open,
  onToggle,
  index,
  total,
  onMove,
  onRemove,
}) {
  const set = (name) => (value) => onChange({ ...section, [name]: value });
  const n = (s) => `section-${section.uid}-${s}`;

  return (
    <div className="rounded-2xl bg-secondary/5">
      <div className="flex flex-wrap items-center gap-2 p-3">
        <button
          type="button"
          onClick={onToggle}
          className="flex min-w-[160px] flex-1 cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 text-left text-secondary"
        >
          <span className="rounded-full bg-accent/15 px-3 py-1 text-sm font-medium">
            Bagian {index + 1}
          </span>
          <span className="truncate">
            {section.label || (
              <span className="text-secondary/50">(tanpa label)</span>
            )}
          </span>
          <span className="text-sm text-secondary/50">
            {section.key} · {section.fields.length} field
          </span>
        </button>
        <SmallButton disabled={index === 0} onClick={() => onMove(-1)}>
          ↑
        </SmallButton>
        <SmallButton disabled={index === total - 1} onClick={() => onMove(1)}>
          ↓
        </SmallButton>
        <SmallButton className="text-destructive" onClick={onRemove}>
          Hapus
        </SmallButton>
      </div>

      {open && (
        <div className="flex flex-col gap-4 px-4 pb-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              name={n("key")}
              label="Key bagian"
              placeholder="hero"
              value={section.key}
              onChange={(e) => set("key")(e.target.value)}
            />
            <Input
              name={n("label")}
              label="Label bagian"
              placeholder="Hero"
              value={section.label}
              onChange={(e) => set("label")(e.target.value)}
            />
          </div>
          <Input
            name={n("help")}
            label="Petunjuk (opsional)"
            value={section.help}
            onChange={(e) => set("help")(e.target.value)}
          />
          <p className="text-sm text-secondary/60">
            Field di bagian ini (maks 40):
          </p>
          <FieldListEditor
            idBase={n("fields")}
            fields={section.fields}
            onChange={set("fields")}
            allowList
            max={40}
          />
        </div>
      )}
    </div>
  );
}

export default function ComproSchemaEditor({ model, setModel }) {
  const { theme, sections } = model;
  const [openSection, setOpenSection] = useState(sections[0]?.uid ?? null);

  const setTheme = (next) => setModel((m) => ({ ...m, theme: next }));
  const setSections = (next) => setModel((m) => ({ ...m, sections: next }));

  const updateSection = (i, next) =>
    setSections(sections.map((s, idx) => (idx === i ? next : s)));

  const moveSection = (i, dir) => {
    const to = i + dir;
    if (to < 0 || to >= sections.length) return;
    const next = [...sections];
    [next[i], next[to]] = [next[to], next[i]];
    setSections(next);
  };

  const addSection = () => {
    const section = newSection(sections);
    setSections([...sections, section]);
    setOpenSection(section.uid);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* TAMPILAN (THEME) */}
      <div className="flex flex-col gap-3 rounded-2xl bg-secondary/5 p-4">
        <div>
          <p className="font-semibold text-secondary">Tampilan (theme)</p>
          <p className="text-sm text-secondary/60">
            Opsional: warna, font, logo, dan pengaturan tampilan lain. Isinya
            tersimpan di content.theme.
          </p>
        </div>
        <FieldListEditor
          idBase="theme"
          fields={theme}
          onChange={setTheme}
          allowList
          max={30}
        />
      </div>

      {/* BAGIAN */}
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-2 font-semibold text-secondary">Bagian halaman</p>
        <Button
          type="button"
          label="+ Tambah bagian"
          className="px-4 py-2 text-sm"
          disabled={sections.length >= 30}
          onClick={addSection}
        />
      </div>
      <p className="-mt-2 text-sm text-secondary/60">
        Urutan di sini = urutan tampil di form editor user.
      </p>

      {sections.length === 0 && (
        <p className="py-4 text-center text-secondary/60">Belum ada bagian.</p>
      )}

      {sections.map((s, i) => (
        <SectionEditor
          key={s.uid}
          section={s}
          onChange={(next) => updateSection(i, next)}
          open={openSection === s.uid}
          onToggle={() => setOpenSection(openSection === s.uid ? null : s.uid)}
          index={i}
          total={sections.length}
          onMove={(dir) => moveSection(i, dir)}
          onRemove={() => setSections(sections.filter((_, idx) => idx !== i))}
        />
      ))}
    </div>
  );
}
