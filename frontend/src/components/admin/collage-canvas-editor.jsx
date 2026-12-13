"use client";

// Editor kanvas visual: lapisan interaksi transparan di atas CollagePreview.
// State tetap di `model` (piksel), jadi compileTemplate & backend tidak berubah.
//
// Kontrol: seret = pindah (Alt = tanpa snap) | handle = resize | bulatan atas = rotasi (Shift = per 15°)
// Keyboard (kanvas harus fokus): panah = geser 1px (Shift = 10px), Delete = hapus.

import { useEffect, useRef, useState } from "react";
import Button from "../button.jsx";
import CollagePreview from "./collage-preview.jsx";
import { TYPE_LABEL, num } from "./collage-editor-model.js";

const MIN_SIZE = 20; // px kanvas
const SNAP_PX = 6; // jarak snap, dalam piksel layar

const HANDLES = [
  { key: "nw", hx: -1, hy: -1, cursor: "nwse-resize" },
  { key: "n", hx: 0, hy: -1, cursor: "ns-resize" },
  { key: "ne", hx: 1, hy: -1, cursor: "nesw-resize" },
  { key: "e", hx: 1, hy: 0, cursor: "ew-resize" },
  { key: "se", hx: 1, hy: 1, cursor: "nwse-resize" },
  { key: "s", hx: 0, hy: 1, cursor: "ns-resize" },
  { key: "sw", hx: -1, hy: 1, cursor: "nesw-resize" },
  { key: "w", hx: -1, hy: 0, cursor: "ew-resize" },
];

const round1 = (v) => Math.round(v * 10) / 10;
function useFitWidth(ref, ratio) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const ro = new ResizeObserver(([entry]) => {
      const { width: aw, height: ah } = entry.contentRect;
      setWidth(Math.max(0, Math.min(aw, ah * ratio)));
    });
    ro.observe(node);
    return () => ro.disconnect();
  }, [ref, ratio]);
  return width;
}
export default function CollageCanvasEditor({
  model,
  setModel,
  previewTemplate,
  previewValues,
  selectedUid,
  onDuplicate,
  onSelect,
  onAdd,
}) {
  const stageRef = useRef(null);
  const [guides, setGuides] = useState({ x: null, y: null }); // koordinat kanvas

  const W = Math.max(1, num(model.canvas.width, 1080));
  const H = Math.max(1, num(model.canvas.height, 1350));
  const areaRef = useRef(null);
  const fitWidth = useFitWidth(areaRef, W / H);
  const selectedIndex = model.elements.findIndex((e) => e.uid === selectedUid);
  const selected = model.elements[selectedIndex] ?? null;

  const patchEl = (uid, patch) =>
    setModel((m) => ({
      ...m,
      elements: m.elements.map((e) => (e.uid === uid ? { ...e, ...patch } : e)),
    }));

  // Pasang listener di window selama seret, lepas saat pointer naik.
  const track = (onMove) => {
    const up = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      setGuides({ x: null, y: null });
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  const begin = (e, el) => {
    e.preventDefault();
    e.stopPropagation();
    onSelect(el.uid);
    stageRef.current?.focus({ preventScroll: true });
  };

  // ---------- PINDAH ----------
  const startDrag = (e, el) => {
    begin(e, el);
    const s = stageRef.current.getBoundingClientRect().width / W;
    const x0 = num(el.x, 0);
    const y0 = num(el.y, 0);
    const w = num(el.w, 0);
    const h = num(el.h, 0);
    const { clientX: px, clientY: py } = e;

    track((ev) => {
      let x = x0 + (ev.clientX - px) / s;
      let y = y0 + (ev.clientY - py) / s;
      const g = { x: null, y: null };

      if (!ev.altKey) {
        const snap = SNAP_PX / s;
        // kiri / tengah / kanan elemen ke garis kanvas (rotasi diabaikan)
        for (const [off, line] of [
          [0, 0],
          [w / 2, W / 2],
          [w, W],
        ]) {
          if (Math.abs(x + off - line) < snap) {
            x = line - off;
            g.x = line;
            break;
          }
        }
        for (const [off, line] of [
          [0, 0],
          [h / 2, H / 2],
          [h, H],
        ]) {
          if (Math.abs(y + off - line) < snap) {
            y = line - off;
            g.y = line;
            break;
          }
        }
      }
      setGuides(g);
      patchEl(el.uid, { x: round1(x), y: round1(y) });
    });
  };

  // ---------- RESIZE (bekerja juga untuk elemen yang diputar) ----------
  // Delta pointer diputar balik ke sumbu lokal elemen, ukuran diubah di sana,
  // lalu pusat digeser supaya sisi/sudut seberangnya tetap diam.
  const startResize = (e, el, hd) => {
    begin(e, el);
    const s = stageRef.current.getBoundingClientRect().width / W;
    const w0 = num(el.w, 0);
    const h0 = num(el.h, 0);
    const cx0 = num(el.x, 0) + w0 / 2;
    const cy0 = num(el.y, 0) + h0 / 2;
    const th = (num(el.rotation, 0) * Math.PI) / 180;
    const cos = Math.cos(th);
    const sin = Math.sin(th);
    const { clientX: px, clientY: py } = e;

    track((ev) => {
      const dx = (ev.clientX - px) / s;
      const dy = (ev.clientY - py) / s;
      const ldx = dx * cos + dy * sin;
      const ldy = -dx * sin + dy * cos;
      let w = hd.hx !== 0 ? Math.max(MIN_SIZE, w0 + hd.hx * ldx) : w0;
      let h = hd.hy !== 0 ? Math.max(MIN_SIZE, h0 + hd.hy * ldy) : h0;

      // Shift di handle sudut: rasio lebar:tinggi awal dipertahankan
      if (ev.shiftKey && hd.hx !== 0 && hd.hy !== 0 && w0 > 0 && h0 > 0) {
        const k = Math.max(w / w0, h / h0, MIN_SIZE / w0, MIN_SIZE / h0);
        w = w0 * k;
        h = h0 * k;
      }
      const lx = (hd.hx * (w - w0)) / 2;
      const ly = (hd.hy * (h - h0)) / 2;
      const cx = cx0 + lx * cos - ly * sin;
      const cy = cy0 + lx * sin + ly * cos;

      patchEl(el.uid, {
        x: round1(cx - w / 2),
        y: round1(cy - h / 2),
        w: round1(w),
        h: round1(h),
      });
    });
  };

  // ---------- ROTASI ----------
  const startRotate = (e, el) => {
    begin(e, el);
    const r = stageRef.current.getBoundingClientRect();
    const s = r.width / W;
    const cx = r.left + (num(el.x, 0) + num(el.w, 0) / 2) * s;
    const cy = r.top + (num(el.y, 0) + num(el.h, 0) / 2) * s;

    track((ev) => {
      let deg =
        (Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180) / Math.PI + 90;
      if (ev.shiftKey) deg = Math.round(deg / 15) * 15;
      deg = ((((deg + 180) % 360) + 360) % 360) - 180; // -180..180
      patchEl(el.uid, { rotation: round1(deg) });
    });
  };

  // ---------- URUTAN LAYER & HAPUS ----------
  // Urutan array = urutan gambar; elemen paling akhir tampil paling depan.
  const moveZ = (dir) =>
    setModel(
      (m) => {
        const from = m.elements.findIndex((e) => e.uid === selectedUid);
        const to = from + dir;
        if (from < 0 || to < 0 || to >= m.elements.length) return m;
        const next = [...m.elements];
        [next[from], next[to]] = [next[to], next[from]];
        return { ...m, elements: next };
      },
      { checkpoint: true },
    );

  const removeSelected = () => {
    if (!selected) return;
    setModel((m) => ({
      ...m,
      elements: m.elements.filter((e) => e.uid !== selected.uid),
    }));
    onSelect(null);
  };

  const onKeyDown = (e) => {
    if (e.target !== e.currentTarget || !selected) return;
    const step = e.shiftKey ? 10 : 1;
    const x = num(selected.x, 0);
    const y = num(selected.y, 0);
    const moves = {
      ArrowLeft: { x: x - step },
      ArrowRight: { x: x + step },
      ArrowUp: { y: y - step },
      ArrowDown: { y: y + step },
    };
    if (moves[e.key]) {
      e.preventDefault();
      patchEl(selected.uid, moves[e.key]);
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      removeSelected();
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <div className="flex shrink-0 items-center gap-2 overflow-x-auto pb-1">
        {["photo", "text", "box", "image"].map((t) => (
          <Button
            key={t}
            type="button"
            label={`+ ${TYPE_LABEL[t]}`}
            className="shrink-0 whitespace-nowrap px-3 py-1 text-sm"
            onClick={() => onAdd(t)}
          />
        ))}
        <span className="h-5 w-px shrink-0 bg-secondary/20" />
        <Button
          type="button"
          secondary
          label="Duplikat"
          className="shrink-0 whitespace-nowrap px-3 py-1 text-sm"
          disabled={!selected}
          onClick={onDuplicate}
        />
        <Button
          type="button"
          secondary
          label="Maju"
          className="px-3 py-1 text-sm"
          disabled={!selected || selectedIndex === model.elements.length - 1}
          onClick={() => moveZ(1)}
        />
        <Button
          type="button"
          secondary
          label="Mundur"
          className="px-3 py-1 text-sm"
          disabled={!selected || selectedIndex === 0}
          onClick={() => moveZ(-1)}
        />
        <Button
          type="button"
          secondary
          label="Hapus"
          className="px-3 py-1 text-sm text-destructive"
          disabled={!selected}
          onClick={removeSelected}
        />
      </div>

      {/* area kanvas: mengisi sisa tinggi; padding memberi ruang untuk handle di luar tepi */}
      <div
        ref={areaRef}
        className="flex min-h-0 flex-1 basis-0 items-center justify-center px-3 pb-3 pt-10 sm:p-8"
      >
        <div
          className="relative"
          style={{
            width: fitWidth || undefined,
            visibility: fitWidth ? "visible" : "hidden",
          }}
        >
          <div className="overflow-hidden rounded-2xl ring-1 ring-secondary/30">
            <CollagePreview template={previewTemplate} values={previewValues} />
          </div>

          <div
            ref={stageRef}
            tabIndex={0}
            onKeyDown={onKeyDown}
            onPointerDown={(e) => {
              if (e.target === e.currentTarget) onSelect(null);
            }}
            className="absolute inset-0 touch-none select-none outline-none"
          >
            {model.elements.map((el) => {
              const isSel = el.uid === selectedUid;
              return (
                <div
                  key={el.uid}
                  onPointerDown={(e) => startDrag(e, el)}
                  className={
                    "absolute cursor-move " +
                    (isSel
                      ? "outline outline-2 outline-accent"
                      : "hover:outline hover:outline-1 hover:outline-accent/60")
                  }
                  style={{
                    left: `${(num(el.x, 0) / W) * 100}%`,
                    top: `${(num(el.y, 0) / H) * 100}%`,
                    width: `${(num(el.w, 0) / W) * 100}%`,
                    height: `${(num(el.h, 0) / H) * 100}%`,
                    transform: `rotate(${num(el.rotation, 0)}deg)`,
                    transformOrigin: "center",
                  }}
                >
                  {isSel && (
                    <>
                      {HANDLES.map((hd) => (
                        <span
                          key={hd.key}
                          onPointerDown={(e) => startResize(e, el, hd)}
                          className="absolute flex h-7 w-7 items-center justify-center"
                          style={{
                            left: `${(hd.hx + 1) * 50}%`,
                            top: `${(hd.hy + 1) * 50}%`,
                            transform: "translate(-50%, -50%)",
                            cursor: hd.cursor,
                          }}
                        >
                          <span className="h-3 w-3 rounded-sm border border-accent bg-white" />
                        </span>
                      ))}
                      <span className="absolute left-1/2 -top-7 h-7 w-px bg-accent" />
                      <span
                        onPointerDown={(e) => startRotate(e, el)}
                        className="absolute -top-12 left-1/2 flex h-7 w-7 -translate-x-1/2 cursor-grab items-center justify-center"
                      >
                        <span className="h-4 w-4 rounded-full border border-accent bg-white" />
                      </span>
                    </>
                  )}
                </div>
              );
            })}

            {guides.x !== null && (
              <span
                className="pointer-events-none absolute top-0 h-full w-px bg-accent"
                style={{ left: `${(guides.x / W) * 100}%` }}
              />
            )}
            {guides.y !== null && (
              <span
                className="pointer-events-none absolute left-0 h-px w-full bg-accent"
                style={{ top: `${(guides.y / H) * 100}%` }}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
