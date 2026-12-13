import { useEffect, useRef } from "react";
import notify from "../../lib/notify.js";
import { cloneElement } from "./collage-editor-model.js";

let clipboard = null; // { el, count }
const MAX_ELEMENTS = 60;

// Kalau fokus ada di kolom isian, biarkan browser menangani undo/copy/paste teks sendiri.
const isTyping = (t) =>
  t instanceof HTMLElement &&
  (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName));

export function useCollageShortcuts({
  model,
  setModel,
  selectedUid,
  onSelect,
  undo,
  redo,
}) {
  const selected = model.elements.find((e) => e.uid === selectedUid) ?? null;

  const add = (el) => {
    if (model.elements.length >= MAX_ELEMENTS) {
      notify.error(`Maksimal ${MAX_ELEMENTS} elemen`);
      return;
    }
    setModel((m) => ({ ...m, elements: [...m.elements, el] }), {
      checkpoint: true,
    });
    onSelect(el.uid);
  };

  const copy = () => {
    if (!selected) return;
    clipboard = { el: JSON.parse(JSON.stringify(selected)), count: 0 };
  };

  const paste = () => {
    if (!clipboard) return;
    clipboard.count += 1; // tiap tempel bergeser sedikit supaya tidak menumpuk persis
    add(cloneElement(clipboard.el, model, 30 * clipboard.count));
  };

  const duplicate = () => {
    if (selected) add(cloneElement(selected, model, 30));
  };

  const cut = () => {
    if (!selected) return;
    copy();
    setModel(
      (m) => ({
        ...m,
        elements: m.elements.filter((e) => e.uid !== selected.uid),
      }),
      { checkpoint: true },
    );
    onSelect(null);
  };

  // listener dipasang sekali; selalu memanggil versi terbaru lewat ref
  const api = {
    copy,
    paste,
    duplicate,
    cut,
    undo,
    redo,
    hasSelection: !!selected,
  };
  const apiRef = useRef(api);
  apiRef.current = api;

  useEffect(() => {
    const onKey = (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || isTyping(e.target)) return;
      const a = apiRef.current;
      const key = e.key.toLowerCase();

      if (key === "z") {
        e.preventDefault();
        if (e.shiftKey) a.redo();
        else a.undo();
      } else if (key === "y") {
        e.preventDefault();
        a.redo();
      } else if (key === "c") {
        // jangan ganggu kalau user sedang menyorot teks biasa
        if (!a.hasSelection || window.getSelection()?.toString()) return;
        e.preventDefault();
        a.copy();
      } else if (key === "x") {
        if (!a.hasSelection || window.getSelection()?.toString()) return;
        e.preventDefault();
        a.cut();
      } else if (key === "v") {
        e.preventDefault();
        a.paste();
      } else if (key === "d") {
        e.preventDefault(); // cegah "bookmark" browser
        a.duplicate();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return api;
}
