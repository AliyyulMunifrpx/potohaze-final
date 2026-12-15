"use client";

// Taruh sebagai components/user/compro/compro-visual-editor.jsx
// Editor compro visual: tampilan asli template ditampilkan, tiap elemen yang bisa diubah ada pensilnya.
// Klik pensil / elemen -> panel di samping berisi isian yang bersangkutan (komponen isian yang sama dengan
// editor formulir: teks, foto, daftar, dst). Perubahan langsung terlihat di tampilan.
//
// Tampilan umum (warna, font, logo, dll) = isian `theme` dari schema, dibuka lewat tombol "Tampilan".
// Satu font / warna berlaku untuk seluruh halaman. Kalau satu template mau teks tertentu punya font atau warna
// sendiri, admin cukup menambah isian untuk itu di schema (otomatis muncul di panel elemen tsb).
//
// props: schema, content, onChange(path, value), errors (Map path->teks), errorList ([{path,text}]),
//        Template (komponen template), assets ({idFoto:url}), publicPackages, bookingForm, disabled

import { useCallback, useMemo, useState } from "react";
import Button from "../../button.jsx";
import ComproEditDrawer from "./compro-edit-drawer.jsx";
import { FieldGroup } from "./compro-field-form.jsx";
import { describePath, getIn } from "./compro-content-model.js";
import { resolveEditTarget } from "./compro-edit-model.js";
import { ComproEditProvider } from "../../compro/editable.jsx";

export default function ComproVisualEditor({
  schema,
  content,
  onChange,
  errors,
  errorList = [],
  Template,
  assets,
  publicPackages = [],
  bookingForm = null,
  disabled = false,
}) {
  const [editPath, setEditPath] = useState(null);
  const [preview, setPreview] = useState(false);

  const open = useCallback((path) => setEditPath(path), []);
  const close = useCallback(() => setEditPath(null), []);

  const target = useMemo(
    () => (editPath ? resolveEditTarget(schema, editPath) : null),
    [schema, editPath],
  );
  const activeKey = editPath ? editPath.join(".") : null;
  const editing = !disabled && !preview;
  const drawerOpen = editing && Boolean(editPath);

  const title = !editPath
    ? ""
    : editPath.length === 1 && editPath[0] === "theme"
      ? "Tampilan umum"
      : describePath(schema, activeKey);

  const page = (
    <Template
      content={content}
      assets={assets}
      publicPackages={publicPackages}
      bookingForm={bookingForm}
    />
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div>
          <Button
            type="button"
            secondary
            className="bg-primary"
            label="Edit tampilan umum"
            disabled={disabled}
            onClick={() => open(["theme"])}
          />
        </div>
        <div>
          <Button
            type="button"
            secondary
            className="bg-primary"
            label={preview ? "Kembali mengedit" : "Pratinjau"}
            disabled={disabled}
            onClick={() => {
              setPreview((v) => !v);
              close();
            }}
          />
        </div>
        <p className="text-sm text-secondary/60">
          {disabled
            ? "Mode baca saja."
            : preview
              ? "Pratinjau: seperti yang dilihat klien."
              : "Klik teks, foto, atau tombol pensil untuk mengubahnya."}
        </p>
      </div>

      {errorList.length > 0 && (
        <div className="rounded-xl bg-destructive/10 p-4 text-destructive">
          <p className="font-medium">Ada isian yang perlu dibereskan:</p>
          <ul className="mt-1 flex flex-col gap-1 text-sm">
            {errorList.map((e) => (
              <li key={e.path} className="flex flex-wrap items-center gap-2">
                <span>
                  {describePath(schema, e.path)}: {e.text}
                </span>
                {editing && (
                  <button
                    type="button"
                    className="rounded-full bg-destructive/10 px-2 py-0.5 underline"
                    onClick={() =>
                      open(
                        e.path
                          .split(".")
                          .map((p) => (/^\d+$/.test(p) ? Number(p) : p)),
                      )
                    }
                  >
                    Buka
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Di dalam kanvas, klik tautan tidak boleh membawa pergi dari editor. */}
      <div
        onClickCapture={(e) => {
          if (editing && e.target.closest?.("a")) e.preventDefault();
        }}
        className={`overflow-hidden rounded-2xl border border-secondary/15 bg-white transition-[margin] ${
          drawerOpen ? "md:mr-[396px]" : ""
        }`}
      >
        {editing ? (
          <ComproEditProvider onEdit={open} activeKey={activeKey}>
            {page}
          </ComproEditProvider>
        ) : (
          page
        )}
      </div>
      {/* ruang di bawah supaya konten paling bawah tidak tertutup lembar edit di HP */}
      {drawerOpen && <div className="h-[50vh] md:hidden" aria-hidden="true" />}

      <ComproEditDrawer open={drawerOpen} title={title} onClose={close}>
        {target ? (
          <FieldGroup
            fields={target.fields}
            values={getIn(content, target.valuesPath)}
            path={target.valuesPath}
            onChange={onChange}
            errors={errors}
            disabled={disabled}
          />
        ) : (
          <p className="text-secondary/70">
            Bagian ini tidak ditemukan di schema template ({activeKey}). Pakai
            mode formulir untuk mengisinya.
          </p>
        )}
      </ComproEditDrawer>
    </div>
  );
}
