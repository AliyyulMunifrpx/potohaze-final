import { useSyncExternalStore } from "react";

// Breakpoint yang sama dengan modal: lg ke atas = modal melayang + form 2 kolom
const QUERY = "(min-width: 1024px)";

function subscribe(callback) {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

export default function useIsDesktop() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}
