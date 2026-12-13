"use client";

// Taruh di components/collage/collage-elements-editor.jsx
// Editor form untuk kanvas + elemen. Posisi dalam piksel; tiap properti bisa ditandai "User bisa ubah".
//
// Gaya: memakai komponen Input dan Button milik proyek. Select / textarea / color memakai kelas
// yang sama dengan Input. PENTING: Button tidak punya type bawaan, jadi di dalam <form> semua tombol
// di sini harus type="button" (lewat SmallButton), kalau tidak, klik akan mengirim form.

import { useState } from "react";
import { twMerge } from "tailwind-merge";
import Button from "../button.jsx";
import Input from "../input-field.jsx";
import {
  DEFAULT_FONT_OPTIONS,
  DEFAULT_LABEL,
  SAMPLE_PREFIX,
  TYPE_LABEL,
  isReservedAsset,
  newElement,
  num,
} from "./collage-editor-model.js";
import AssetUploader from "./collage-asset-uploader.jsx";

// Sama dengan kelas di komponen Input, untuk select / textarea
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

// `name` dipakai Input sebagai id, jadi harus unik di halaman.
function NumberField({ name, label, value, onChange, step = 1, min, max }) {
  return (
    <Input
      type="number"
      name={name}
      label={label}
      value={value}
      step={step}
      min={min}
      max={max}
      onChange={(e) => onChange(e.target.value)}
    />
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

function ColorField({ label, value, onChange }) {
  return (
    <Field label={label}>
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-16 cursor-pointer rounded-xl border border-secondary/50 bg-transparent p-1"
      />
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

// Satu properti + toggle "User bisa ubah". Kalau aktif: muncul kolom nama yang tampil di form user,
// dan nilai yang diisi di atas jadi nilai awal (default) field-nya.
// seedOn: nilai tambahan yang ikut diisi saat toggle dinyalakan (mis. daftar font bawaan).
// extraOn: konten tambahan yang hanya tampil saat toggle menyala (mis. editor daftar font).
function BindableRow({
  idBase,
  cfg = {},
  onChange,
  defaultLabel,
  textChoice,
  seedOn = {},
  extraOn,
  children,
}) {
  return (
    <div className="flex flex-col gap-3 rounded-xl bg-surface p-3">
      <div className="flex flex-wrap items-end gap-4">
        {children}
        <CheckField
          checked={!!cfg.on}
          onChange={(e) =>
            onChange({
              on: e.target.checked,
              label: cfg.label || defaultLabel,
              ...(e.target.checked ? seedOn : {}),
            })
          }
        >
          User bisa ubah
        </CheckField>
      </div>
      {cfg.on && (
        <>
          <p className="text-sm text-secondary/60">
            Nilai di atas jadi nilai awal di form user.
          </p>
          <div className="flex flex-wrap items-end gap-3">
            <Input
              name={`${idBase}-label`}
              label="Nama di form kustomisasi"
              placeholder={defaultLabel}
              value={cfg.label ?? ""}
              onChange={(e) => onChange({ label: e.target.value })}
              wrapperClassName="min-w-[180px] flex-1"
            />
            {textChoice && (
              <SelectField
                label="Jenis input"
                value={cfg.fieldType || "text"}
                onChange={(v) => onChange({ fieldType: v })}
                options={[
                  ["text", "Satu baris"],
                  ["textarea", "Beberapa baris"],
                ]}
              />
            )}
          </div>
          {extraOn}
        </>
      )}
    </div>
  );
}

// Daftar pilihan font untuk dropdown user. `value` = nama font yang dipakai canvas, `label` = tulisan di dropdown.
function FontOptionsEditor({ idBase, options = [], onChange }) {
  const update = (i, patch) =>
    onChange(options.map((o, idx) => (idx === i ? { ...o, ...patch } : o)));

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-secondary/60">
        Pilihan font untuk user. Nama font harus sudah dimuat di aplikasi (mis.
        lewat next/font atau CSS), kalau tidak, canvas memakai font bawaan
        browser.
      </p>
      {options.map((o, i) => (
        <div
          key={i}
          className="grid grid-cols-1 items-end gap-2 sm:grid-cols-[1fr_1fr_auto]"
        >
          <Input
            name={`${idBase}-opt-${i}-value`}
            label="Nama font"
            placeholder="Playfair Display"
            value={o.value}
            onChange={(e) => update(i, { value: e.target.value })}
          />
          <Input
            name={`${idBase}-opt-${i}-label`}
            label="Tulisan di dropdown"
            placeholder="Elegan"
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
        onClick={() => onChange([...options, { value: "", label: "" }])}
      >
        + Tambah font
      </SmallButton>
    </div>
  );
}

function VisibleRow({ idBase, cfg = {}, onChange }) {
  return (
    <div className="flex flex-col gap-3 rounded-xl bg-surface p-3">
      <CheckField
        checked={!!cfg.on}
        onChange={(e) =>
          onChange({
            on: e.target.checked,
            label: cfg.label || DEFAULT_LABEL.visible,
          })
        }
      >
        User boleh menyembunyikan elemen ini
      </CheckField>
      {cfg.on && (
        <Input
          name={`${idBase}-label`}
          label="Nama di form kustomisasi"
          placeholder={DEFAULT_LABEL.visible}
          value={cfg.label ?? ""}
          onChange={(e) => onChange({ label: e.target.value })}
        />
      )}
    </div>
  );
}
export function CanvasSettings({ canvas, patchCanvas, patchCanvasEdit }) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl bg-secondary/5 p-4">
      <p className="font-semibold text-secondary">Kanvas</p>
      <div className="grid grid-cols-2 gap-3">
        <NumberField
          name="canvas-width"
          label="Lebar (px)"
          value={canvas.width}
          onChange={(v) => patchCanvas({ width: v })}
          min={200}
          max={4000}
        />
        <NumberField
          name="canvas-height"
          label="Tinggi (px)"
          value={canvas.height}
          onChange={(v) => patchCanvas({ height: v })}
          min={200}
          max={4000}
        />
      </div>
      <BindableRow
        idBase="canvas-bg"
        cfg={canvas.edit?.background}
        onChange={(p) => patchCanvasEdit("background", p)}
        defaultLabel={DEFAULT_LABEL.background}
      >
        <ColorField
          label="Warna latar"
          value={canvas.background}
          onChange={(v) => patchCanvas({ background: v })}
        />
      </BindableRow>
    </div>
  );
}
export function ElementBody({
  el,
  slotNumber,
  patch,
  patchEdit,
  assets,
  canvas,
  templateLabel,
}) {
  const set = (name) => (value) => patch({ [name]: value });
  const edit = (name) => (p) => patchEdit(name, p);
  const n = (s) => `${el.uid}-${s}`; // id unik per elemen untuk komponen Input

  // Satu perpustakaan gambar untuk tiga peran, dibedakan lewat awalan nama:
  // pilihan elemen "Gambar" tidak memuat foto contoh dan thumbnail, dan sebaliknya.
  const decorationAssets = assets.filter((a) => !isReservedAsset(a));
  const sampleAssets = assets.filter(
    (a) => String(a.name ?? "").startsWith(SAMPLE_PREFIX) || a.id === el.sample,
  );
  const sampleUrl = assets.find((a) => a.id === el.sample)?.url;
  const sampleLabel = (a) =>
    String(a.name ?? "").startsWith(SAMPLE_PREFIX)
      ? a.name.slice(SAMPLE_PREFIX.length)
      : a.name;

  // Rata halaman: hitung posisi X/Y (piksel) supaya elemen menempel di sisi/tengah kanvas.
  // Elemen yang diputar dihitung dari kotak pembatasnya, jadi sisi yang rata adalah sisi yang terlihat.
  const W = num(canvas.width, 0);
  const H = num(canvas.height, 0);
  const w = num(el.w, 0);
  const h = num(el.h, 0);
  const rad = (num(el.rotation, 0) * Math.PI) / 180;
  const bw = Math.abs(w * Math.cos(rad)) + Math.abs(h * Math.sin(rad));
  const bh = Math.abs(w * Math.sin(rad)) + Math.abs(h * Math.cos(rad));
  const place = {
    left: { x: bw / 2 - w / 2 },
    hcenter: { x: (W - w) / 2 },
    right: { x: W - bw / 2 - w / 2 },
    top: { y: bh / 2 - h / 2 },
    vcenter: { y: (H - h) / 2 },
    bottom: { y: H - bh / 2 - h / 2 },
  };
  const alignTo = (...names) => {
    const next = {};
    for (const name of names) {
      for (const [k, v] of Object.entries(place[name]))
        next[k] = Math.round(v * 100) / 100;
    }
    patch(next);
  };

  return (
    <div className="flex flex-col gap-4 px-4 pb-4">
      <p className="text-sm text-secondary/60">
        Posisi dan ukuran dalam piksel kanvas (angka dari Canva).
      </p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <NumberField
          name={n("x")}
          label="X (px)"
          value={el.x}
          onChange={set("x")}
        />
        <NumberField
          name={n("y")}
          label="Y (px)"
          value={el.y}
          onChange={set("y")}
        />
        <NumberField
          name={n("w")}
          label="Lebar (px)"
          value={el.w}
          onChange={set("w")}
        />
        <NumberField
          name={n("h")}
          label="Tinggi (px)"
          value={el.h}
          onChange={set("h")}
        />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <NumberField
          name={n("rotation")}
          label="Rotasi (derajat)"
          value={el.rotation}
          onChange={set("rotation")}
        />
        <NumberField
          name={n("opacity")}
          label="Opasitas (0 - 1)"
          value={el.opacity}
          onChange={set("opacity")}
          step={0.1}
          min={0}
          max={1}
        />
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-sm text-secondary/60">
          Rata halaman: klik untuk menempatkan elemen di kanvas (ukuran tidak
          berubah).
        </p>
        <div className="flex flex-wrap gap-2">
          <SmallButton onClick={() => alignTo("left")}>Kiri</SmallButton>
          <SmallButton onClick={() => alignTo("hcenter")}>
            Tengah horizontal
          </SmallButton>
          <SmallButton onClick={() => alignTo("right")}>Kanan</SmallButton>
          <SmallButton onClick={() => alignTo("top")}>Atas</SmallButton>
          <SmallButton onClick={() => alignTo("vcenter")}>
            Tengah vertikal
          </SmallButton>
          <SmallButton onClick={() => alignTo("bottom")}>Bawah</SmallButton>
          <SmallButton onClick={() => alignTo("hcenter", "vcenter")}>
            Tengah halaman
          </SmallButton>
        </div>
      </div>

      {el.type === "photo" && (
        <>
          <p className="text-sm text-secondary/60">
            Foto ke-{slotNumber} dari user masuk ke sini (urutan mengikuti
            daftar).
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <SelectField
              label="Fit"
              value={el.fit}
              onChange={set("fit")}
              options={[
                ["cover", "Cover (dipotong)"],
                ["contain", "Contain (utuh)"],
              ]}
            />
            <SelectField
              label="Bentuk"
              value={el.shape}
              onChange={set("shape")}
              options={[
                ["rect", "Persegi"],
                ["ellipse", "Elips"],
              ]}
            />
            <NumberField
              name={n("radius")}
              label="Sudut membulat (%)"
              value={el.radius}
              onChange={set("radius")}
              min={0}
              max={50}
            />
            <NumberField
              name={n("border_width")}
              label="Tebal bingkai (px)"
              value={el.border_width}
              onChange={set("border_width")}
              min={0}
            />
          </div>
          <BindableRow
            idBase={n("border_color")}
            cfg={el.edit?.border_color}
            onChange={edit("border_color")}
            defaultLabel={DEFAULT_LABEL.border_color}
          >
            <ColorField
              label="Warna bingkai"
              value={el.border_color}
              onChange={set("border_color")}
            />
          </BindableRow>

          <div className="flex flex-col gap-3 rounded-xl bg-surface p-3">
            <p className="text-sm text-secondary/60">
              Foto contoh slot ini. Tampil di pratinjau selama user belum
              memasukkan foto, dan tidak ikut ke hasil unduhan.
            </p>
            <div className="flex flex-wrap items-start gap-4">
              {sampleUrl && (
                <img
                  src={sampleUrl}
                  alt="Foto contoh"
                  crossOrigin="anonymous"
                  className="h-24 w-24 rounded-xl object-cover"
                />
              )}
              <SelectField
                label="Pilih dari foto contoh yang ada"
                value={el.sample ?? ""}
                onChange={set("sample")}
                className="min-w-[180px] flex-1"
                options={[
                  ["", "-- tanpa foto contoh --"],
                  ...sampleAssets.map((a) => [a.id, sampleLabel(a)]),
                ]}
              />
            </div>
            <AssetUploader
              prefix={SAMPLE_PREFIX}
              maxDimension={1600}
              defaultName={`${templateLabel || "template"} ${el.id}`}
              title="Upload foto contoh baru (diperkecil otomatis, foto kamera besar pun aman)"
              onUploaded={(asset) => set("sample")(asset.id)}
            />
          </div>
        </>
      )}

      {el.type === "text" && (
        <>
          <BindableRow
            idBase={n("value")}
            cfg={el.edit?.value}
            onChange={edit("value")}
            defaultLabel={DEFAULT_LABEL.value}
            textChoice
          >
            <Field label="Isi teks" className="min-w-[200px] flex-1">
              <textarea
                value={el.value}
                rows={2}
                onChange={(e) => set("value")(e.target.value)}
                className={controlClass}
              />
            </Field>
          </BindableRow>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <NumberField
              name={n("size")}
              label="Ukuran font (px)"
              value={el.size}
              onChange={set("size")}
              min={1}
            />
            <SelectField
              label="Tebal"
              value={el.weight}
              onChange={set("weight")}
              options={[
                ["normal", "Normal"],
                ["bold", "Tebal"],
              ]}
            />
            <NumberField
              name={n("line_height")}
              label="Jarak baris"
              value={el.line_height}
              onChange={set("line_height")}
              step={0.1}
              min={0.5}
              max={3}
            />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <SelectField
              label="Rata horizontal"
              value={el.align}
              onChange={set("align")}
              options={[
                ["left", "Kiri"],
                ["center", "Tengah"],
                ["right", "Kanan"],
              ]}
            />
            <SelectField
              label="Rata vertikal"
              value={el.valign}
              onChange={set("valign")}
              options={[
                ["top", "Atas"],
                ["middle", "Tengah"],
                ["bottom", "Bawah"],
              ]}
            />
          </div>
          <BindableRow
            idBase={n("font")}
            cfg={el.edit?.font}
            onChange={edit("font")}
            defaultLabel={DEFAULT_LABEL.font}
            seedOn={
              el.edit?.font?.options?.length
                ? {}
                : { options: DEFAULT_FONT_OPTIONS }
            }
            extraOn={
              <FontOptionsEditor
                idBase={n("font")}
                options={el.edit?.font?.options ?? []}
                onChange={(options) => edit("font")({ options })}
              />
            }
          >
            <Input
              name={n("font-default")}
              label="Font (opsional)"
              placeholder="sans-serif"
              value={el.font}
              onChange={(e) => set("font")(e.target.value)}
              wrapperClassName="min-w-[180px] flex-1"
            />
          </BindableRow>
          <BindableRow
            idBase={n("color")}
            cfg={el.edit?.color}
            onChange={edit("color")}
            defaultLabel={DEFAULT_LABEL.color}
          >
            <ColorField
              label="Warna teks"
              value={el.color}
              onChange={set("color")}
            />
          </BindableRow>
          <BindableRow
            idBase={n("italic")}
            cfg={el.edit?.italic}
            onChange={edit("italic")}
            defaultLabel={DEFAULT_LABEL.italic}
          >
            <CheckField
              checked={!!el.italic}
              onChange={(e) => set("italic")(e.target.checked)}
            >
              Miring
            </CheckField>
          </BindableRow>
          <BindableRow
            idBase={n("uppercase")}
            cfg={el.edit?.uppercase}
            onChange={edit("uppercase")}
            defaultLabel={DEFAULT_LABEL.uppercase}
          >
            <CheckField
              checked={!!el.uppercase}
              onChange={(e) => set("uppercase")(e.target.checked)}
            >
              Huruf besar semua
            </CheckField>
          </BindableRow>
        </>
      )}

      {el.type === "box" && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <SelectField
              label="Bentuk"
              value={el.shape}
              onChange={set("shape")}
              options={[
                ["rect", "Persegi"],
                ["ellipse", "Elips"],
              ]}
            />
            <NumberField
              name={n("radius")}
              label="Sudut membulat (%)"
              value={el.radius}
              onChange={set("radius")}
              min={0}
              max={50}
            />
          </div>
          <BindableRow
            idBase={n("color")}
            cfg={el.edit?.color}
            onChange={edit("color")}
            defaultLabel={DEFAULT_LABEL.color}
          >
            <ColorField
              label="Warna"
              value={el.color}
              onChange={set("color")}
            />
          </BindableRow>
        </>
      )}

      {el.type === "image" && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <SelectField
            label="Gambar dari perpustakaan"
            value={el.asset}
            onChange={set("asset")}
            options={[
              ["", "-- pilih gambar --"],
              ...decorationAssets.map((a) => [a.id, a.name]),
            ]}
          />
          <SelectField
            label="Fit"
            value={el.fit}
            onChange={set("fit")}
            options={[
              ["contain", "Contain (utuh)"],
              ["cover", "Cover (dipotong)"],
            ]}
          />
          <div className="sm:col-span-2">
            <AssetUploader onUploaded={(asset) => set("asset")(asset.id)} />
          </div>
        </div>
      )}

      <VisibleRow
        idBase={n("visible")}
        cfg={el.edit?.visible}
        onChange={edit("visible")}
      />
    </div>
  );
}

export default function CollageElementsEditor({
  model,
  setModel,
  assets = [],
  templateLabel = "",
  openUid: openUidProp, // opsional: kalau diisi, dikontrol dari luar
  onOpenChange,
}) {
  const { canvas, elements } = model;
  const [openLocal, setOpenLocal] = useState(elements[0]?.uid ?? null);
  const controlled = openUidProp !== undefined;
  const openUid = controlled ? openUidProp : openLocal;
  const setOpenUid = controlled ? onOpenChange : setOpenLocal;

  const patchCanvas = (patch) =>
    setModel((m) => ({ ...m, canvas: { ...m.canvas, ...patch } }));

  const patchCanvasEdit = (prop, patch) =>
    setModel((m) => ({
      ...m,
      canvas: {
        ...m.canvas,
        edit: {
          ...m.canvas.edit,
          [prop]: { ...m.canvas.edit[prop], ...patch },
        },
      },
    }));

  const patchEl = (uid, patch) =>
    setModel((m) => ({
      ...m,
      elements: m.elements.map((e) => (e.uid === uid ? { ...e, ...patch } : e)),
    }));

  const patchEdit = (uid, prop, patch) =>
    setModel((m) => ({
      ...m,
      elements: m.elements.map((e) =>
        e.uid === uid
          ? { ...e, edit: { ...e.edit, [prop]: { ...e.edit[prop], ...patch } } }
          : e,
      ),
    }));

  const addElement = (type) => {
    const el = newElement(type, model);
    setModel((m) => ({ ...m, elements: [...m.elements, el] }));
    setOpenUid(el.uid);
  };

  const move = (index, dir) =>
    setModel((m) => {
      const to = index + dir;
      if (to < 0 || to >= m.elements.length) return m;
      const next = [...m.elements];
      [next[index], next[to]] = [next[to], next[index]];
      return { ...m, elements: next };
    });

  const remove = (uid) =>
    setModel((m) => ({
      ...m,
      elements: m.elements.filter((e) => e.uid !== uid),
    }));

  // nomor slot foto = urutan di antara elemen Foto
  const slotOf = {};
  let count = 0;
  elements.forEach((e) => {
    if (e.type === "photo") {
      count += 1;
      slotOf[e.uid] = count;
    }
  });

  return (
    <div className="flex flex-col gap-4">
      {/* KANVAS */}
      <div className="flex flex-col gap-4 rounded-2xl bg-secondary/5 p-4">
        <p className="font-semibold text-secondary">Kanvas</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <NumberField
            name="canvas-width"
            label="Lebar (px)"
            value={canvas.width}
            onChange={(v) => patchCanvas({ width: v })}
            min={200}
            max={4000}
          />
          <NumberField
            name="canvas-height"
            label="Tinggi (px)"
            value={canvas.height}
            onChange={(v) => patchCanvas({ height: v })}
            min={200}
            max={4000}
          />
        </div>
        <BindableRow
          idBase="canvas-bg"
          cfg={canvas.edit?.background}
          onChange={(p) => patchCanvasEdit("background", p)}
          defaultLabel={DEFAULT_LABEL.background}
        >
          <ColorField
            label="Warna latar"
            value={canvas.background}
            onChange={(v) => patchCanvas({ background: v })}
          />
        </BindableRow>
      </div>

      {/* ELEMEN */}
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-2 font-semibold text-secondary">Elemen</p>
        {["photo", "text", "box", "image"].map((t) => (
          <Button
            key={t}
            type="button"
            label={`+ ${TYPE_LABEL[t]}`}
            className="px-4 py-2 text-sm"
            onClick={() => addElement(t)}
          />
        ))}
      </div>
      <p className="-mt-2 text-sm text-secondary/60">
        Elemen paling bawah di daftar tampil paling depan.
      </p>

      {elements.length === 0 && (
        <p className="py-4 text-center text-secondary/60">Belum ada elemen.</p>
      )}

      {elements.map((el, i) => {
        const open = openUid === el.uid;
        return (
          <div key={el.uid} className="rounded-2xl bg-secondary/5">
            <div className="flex flex-wrap items-center gap-2 p-3">
              <button
                type="button"
                onClick={() => setOpenUid(open ? null : el.uid)}
                className="flex min-w-[160px] flex-1 cursor-pointer items-center gap-3 text-left text-secondary"
              >
                <span className="rounded-full bg-accent/15 px-3 py-1 text-sm font-medium">
                  {TYPE_LABEL[el.type]}
                </span>
                <span className="text-secondary/60">
                  {el.id}
                  {slotOf[el.uid] ? ` (foto ke-${slotOf[el.uid]})` : ""}
                </span>
              </button>
              <SmallButton disabled={i === 0} onClick={() => move(i, -1)}>
                ↑
              </SmallButton>
              <SmallButton
                disabled={i === elements.length - 1}
                onClick={() => move(i, 1)}
              >
                ↓
              </SmallButton>
              <SmallButton
                className="text-destructive"
                onClick={() => remove(el.uid)}
              >
                Hapus
              </SmallButton>
            </div>
            {open && (
              <ElementBody
                el={el}
                slotNumber={slotOf[el.uid]}
                patch={(p) => patchEl(el.uid, p)}
                patchEdit={(prop, p) => patchEdit(el.uid, prop, p)}
                assets={assets}
                canvas={canvas}
                templateLabel={templateLabel}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
