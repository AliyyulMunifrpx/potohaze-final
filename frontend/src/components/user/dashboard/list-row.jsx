import Link from "next/link";
import { twMerge } from "tailwind-merge";

export function Chevron() {
  return (
    <span
      aria-hidden="true"
      className="text-secondary/50 transition-colors duration-150 group-hover:text-secondary"
    >
      &gt;
    </span>
  );
}

export default function ListRow({
  href,
  number,
  first = false,
  title,
  subtitle,
  subtitleClassName,
  trailing = <Chevron />,
}) {
  return (
    <div className="group h-16 relative flex min-h-0 items-center gap-3 rounded-full bg-surface p-2 transition-colors duration-150 hover:bg-secondary/[0.07] has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-accent">
      <p
        className={twMerge(
          "flex aspect-square h-full shrink-0 items-center justify-center rounded-full text-2xl font-bold",
          first ? "bg-accent text-primary" : "bg-primary text-secondary",
        )}
      >
        {number}
      </p>

      <div className="flex min-w-0 flex-col justify-center">
        {/* after:absolute memperluas area klik link ke seluruh baris */}
        <Link
          href={href}
          className="block truncate text-base font-semibold text-secondary after:absolute after:inset-0 after:rounded-full focus-visible:outline-none"
        >
          {title}
        </Link>
        <p
          className={twMerge(
            "truncate text-sm text-secondary/70",
            subtitleClassName,
          )}
        >
          {subtitle}
        </p>
      </div>

      {/* pointer-events-none: klik di area ini tetap tembus ke link baris.
          Elemen yang interaktif (mis. tombol Chat) pakai pointer-events-auto */}
      <div className="pointer-events-none relative ml-auto flex shrink-0 items-center gap-3 pr-3">
        {trailing}
      </div>
    </div>
  );
}

// Pembungkus daftar: 3 baris sama tinggi + tampilan kosong
export function RowList({ isEmpty, emptyText, children }) {
  if (isEmpty) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-secondary/60">
        {emptyText}
      </div>
    );
  }

  return (
    <div className="grid h-full w-full grid-cols-1 grid-rows-3 gap-2">
      {children}
    </div>
  );
}
