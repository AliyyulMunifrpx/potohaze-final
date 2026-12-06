import Link from "next/link";
import { IoChevronBack } from "react-icons/io5";

// Pembungkus semua halaman di bawah /settings: tautan kembali + lebar baca yang nyaman.
// wide = true untuk halaman yang berisi tabel.
export function SettingsShell({ children, wide = false }) {
  return (
    <div className="flex min-h-full w-full flex-col gap-2 bg-surface">
      <Link
        href="/settings"
        className="flex w-fit items-center gap-1 rounded-full px-2 py-1 text-sm text-secondary/70 outline-none transition-colors hover:text-secondary focus-visible:ring-1 focus-visible:ring-accent"
      >
        <IoChevronBack aria-hidden="true" />
        Pengaturan
      </Link>

      <div className={`flex w-full flex-col gap-2 ${wide ? "" : "max-w-2xl"}`}>
        {children}
      </div>
    </div>
  );
}

export function SettingsSection({
  title,
  description,
  children,
  className = "",
}) {
  return (
    <section
      className={`flex flex-col gap-3 rounded-md bg-primary p-4 ${className}`}
    >
      <div className="flex flex-col gap-0.5">
        <h2 className="font-medium">{title}</h2>
        {description && (
          <p className="text-sm text-secondary/60">{description}</p>
        )}
      </div>

      {children}
    </section>
  );
}
