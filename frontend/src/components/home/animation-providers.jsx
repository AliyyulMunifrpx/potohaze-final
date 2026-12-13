"use client";

import { createContext, useContext, useEffect, useState } from "react";

const AnimationContext = createContext({ enabled: true, toggle: () => {} });
export const useAnimation = () => useContext(AnimationContext);

export function AnimationProvider({ children }) {
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    let saved = null;
    try {
      saved = localStorage.getItem("animasi");
    } catch {}
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    setEnabled(saved ? saved === "on" : !reduce);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.motion = enabled ? "on" : "off";
  }, [enabled]);

  const toggle = () => {
    setEnabled(!enabled);
    try {
      localStorage.setItem("animasi", enabled ? "off" : "on");
    } catch {}
  };

  return (
    <AnimationContext.Provider value={{ enabled, toggle }}>
      {children}
    </AnimationContext.Provider>
  );
}
