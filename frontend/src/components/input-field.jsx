"use client";

import { useState } from "react";
import { twMerge } from "tailwind-merge";
import { IoEyeOutline, IoEyeOffOutline } from "react-icons/io5";

export default function Input({
  label,
  type = "text",
  name,
  value,
  onChange,
  placeholder,
  error,
  Icon,
  className = "",
  wrapperClassName = "",
  ...props
}) {
  const [showPassword, setShowPassword] = useState(false);

  const isPassword = type === "password";
  const inputType = isPassword && showPassword ? "text" : type;

  return (
    <div className={twMerge("flex w-full flex-col gap-1", wrapperClassName)}>
      {label && (
        <label htmlFor={name} className="text-secondary">
          {label}
        </label>
      )}

      <div className="relative">
        {Icon && (
          <Icon
            aria-hidden="true"
            className={twMerge(
              "pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xl text-secondary/50",
              error && "text-destructive",
            )}
          />
        )}

        <input
          id={name}
          name={name}
          type={inputType}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          aria-invalid={error ? true : undefined}
          className={twMerge(
            "w-full rounded-xl border border-secondary/50 p-2 text-secondary outline-none focus:border-2 focus:border-secondary disabled:opacity-50",
            Icon && "pl-10",
            isPassword && "pr-12",
            error && "border-destructive focus:border-destructive",
            className,
          )}
          {...props}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={
              showPassword ? "Sembunyikan password" : "Tampilkan password"
            }
            className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-secondary/60 transition-colors hover:text-secondary"
          >
            {showPassword ? (
              <IoEyeOffOutline className="text-xl" />
            ) : (
              <IoEyeOutline className="text-xl" />
            )}
          </button>
        )}
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
