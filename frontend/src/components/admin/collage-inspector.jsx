"use client";

import Button from "../button.jsx";
import { TYPE_LABEL } from "./collage-editor-model.js";
import { CanvasSettings, ElementBody } from "./collage-elements-editor.jsx";

export function CollageInspector({
  model,
  setModel,
  selectedUid,
  assets,
  templateLabel,
}) {
  const { canvas, elements } = model;
  const el = elements.find((e) => e.uid === selectedUid);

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

  if (!el) {
    return (
      <div className="flex flex-col gap-3 p-4">
        <p className="text-sm text-secondary/60">
          Tidak ada elemen terpilih. Ini pengaturan kanvas.
        </p>
        <CanvasSettings
          canvas={canvas}
          patchCanvas={patchCanvas}
          patchCanvasEdit={patchCanvasEdit}
        />
      </div>
    );
  }

  const patch = (p) =>
    setModel((m) => ({
      ...m,
      elements: m.elements.map((e) => (e.uid === el.uid ? { ...e, ...p } : e)),
    }));
  const patchEdit = (prop, p) =>
    setModel((m) => ({
      ...m,
      elements: m.elements.map((e) =>
        e.uid === el.uid
          ? { ...e, edit: { ...e.edit, [prop]: { ...e.edit[prop], ...p } } }
          : e,
      ),
    }));

  // nomor slot foto = urutan di antara elemen Foto
  const slotNumber =
    el.type === "photo"
      ? elements
          .filter((e) => e.type === "photo")
          .findIndex((e) => e.uid === el.uid) + 1
      : undefined;

  return (
    <div className="pt-4">
      <p className="px-4 pb-3 font-semibold text-secondary">
        {TYPE_LABEL[el.type]}: {el.id}
      </p>
      <ElementBody
        el={el}
        slotNumber={slotNumber}
        patch={patch}
        patchEdit={patchEdit}
        assets={assets}
        canvas={canvas}
        templateLabel={templateLabel}
      />
    </div>
  );
}

export function LayersList({ model, setModel, selectedUid, onSelect }) {
  const items = [...model.elements].reverse(); // paling depan di atas

  const moveZ = (uid, dir) =>
    setModel((m) => {
      const from = m.elements.findIndex((e) => e.uid === uid);
      const to = from + dir; // +1 = lebih ke depan
      if (from < 0 || to < 0 || to >= m.elements.length) return m;
      const next = [...m.elements];
      [next[from], next[to]] = [next[to], next[from]];
      return { ...m, elements: next };
    });

  const remove = (uid) => {
    setModel((m) => ({
      ...m,
      elements: m.elements.filter((e) => e.uid !== uid),
    }));
    if (uid === selectedUid) onSelect(null);
  };

  if (items.length === 0)
    return (
      <p className="p-4 text-center text-secondary/60">Belum ada elemen.</p>
    );

  return (
    <ul className="flex flex-col gap-1 p-2">
      {items.map((el, i) => (
        <li
          key={el.uid}
          className={
            "flex items-center gap-1 rounded-xl p-1 " +
            (el.uid === selectedUid ? "bg-accent/15" : "hover:bg-secondary/5")
          }
        >
          <button
            type="button"
            onClick={() => onSelect(el.uid)}
            className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 px-2 py-2 text-left text-secondary"
          >
            <span className="rounded-full bg-accent/15 px-2 py-0.5 text-xs">
              {TYPE_LABEL[el.type]}
            </span>
            <span className="truncate text-sm text-secondary/70">{el.id}</span>
          </button>
          <Button
            type="button"
            secondary
            label="↑"
            className="px-3 py-1 text-sm"
            disabled={i === 0}
            onClick={() => moveZ(el.uid, 1)}
          />
          <Button
            type="button"
            secondary
            label="↓"
            className="px-3 py-1 text-sm"
            disabled={i === items.length - 1}
            onClick={() => moveZ(el.uid, -1)}
          />
          <Button
            type="button"
            secondary
            label="×"
            className="px-3 py-1 text-sm text-destructive"
            onClick={() => remove(el.uid)}
          />
        </li>
      ))}
    </ul>
  );
}
