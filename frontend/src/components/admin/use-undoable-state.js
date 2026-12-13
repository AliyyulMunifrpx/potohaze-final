import { useCallback, useRef, useState } from "react";

// [state, setState, { undo, redo, canUndo, canRedo }]
// setState(updater, { checkpoint: true }) memaksa langkah undo baru (tambah/hapus/urutan layer).
export function useUndoableState(init, { coalesceMs = 500, limit = 100 } = {}) {
  const [state, setState] = useState(init);
  const ref = useRef(state);
  const past = useRef([]);
  const future = useRef([]);
  const lastChange = useRef(0);

  const set = useCallback(
    (updater, opts = {}) => {
      const prev = ref.current;
      const next = typeof updater === "function" ? updater(prev) : updater;
      if (next === prev) return;

      const now = Date.now();
      if (opts.checkpoint || now - lastChange.current > coalesceMs) {
        past.current.push(prev);
        if (past.current.length > limit) past.current.shift();
      }
      lastChange.current = now;
      future.current = [];
      ref.current = next;
      setState(next);
    },
    [coalesceMs, limit],
  );

  const undo = useCallback(() => {
    if (!past.current.length) return;
    future.current.push(ref.current);
    ref.current = past.current.pop();
    lastChange.current = 0;
    setState(ref.current);
  }, []);

  const redo = useCallback(() => {
    if (!future.current.length) return;
    past.current.push(ref.current);
    ref.current = future.current.pop();
    lastChange.current = 0;
    setState(ref.current);
  }, []);

  return [
    state,
    set,
    {
      undo,
      redo,
      canUndo: past.current.length > 0,
      canRedo: future.current.length > 0,
    },
  ];
}
