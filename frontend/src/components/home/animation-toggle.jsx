"use client";

import { IoPause, IoPlay } from "react-icons/io5";
import { useAnimation } from "./animation-providers.jsx";

const OPTIONS = [
  { value: false, label: "Matikan animasi", Icon: IoPause },
  { value: true, label: "Nyalakan animasi", Icon: IoPlay },
];

const CELL = 40; // lebar 1 sel (w-10) dalam px
const EASE = "cubic-bezier(0.34, 1.4, 0.64, 1)"; // sama kayak ThemeToggle

export default function AnimationToggle() {
  const { enabled, toggle } = useAnimation();

  return (
    <div
      role="radiogroup"
      aria-label="Animasi"
      className="relative isolate inline-flex items-center rounded-full bg-surface p-1 shadow-inner ring-1 ring-secondary/10"
    >
      <span
        aria-hidden="true"
        className="absolute left-1 top-1 -z-10 h-8 w-10 rounded-full bg-primary shadow-md ring-1 ring-secondary/10"
        style={{
          transform: `translateX(${enabled ? CELL : 0}px)`,
          transition: `transform 550ms ${EASE}`,
        }}
      />

      {OPTIONS.map(({ value, label, Icon }) => {
        const selected = enabled === value;

        return (
          <button
            key={label}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={label}
            title={label}
            onClick={() => !selected && toggle()}
            className={`flex h-8 w-10 cursor-pointer items-center justify-center rounded-full outline-none focus-visible:ring-1 focus-visible:ring-accent ${
              selected
                ? "text-accent"
                : "text-secondary/50 hover:text-secondary"
            }`}
          >
            <Icon
              size={16}
              aria-hidden="true"
              className={selected ? "scale-110" : "scale-100"}
            />
          </button>
        );
      })}
    </div>
  );
}
