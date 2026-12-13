import Link from "next/link";
import { twMerge } from "tailwind-merge";

export default function Panel({
  title,
  href,
  linkLabel = "Lihat semua",
  className = "",
  contentClassName = "",
  children,
  total,
  description,
}) {
  return (
    <section
      className={twMerge(
        "flex h-full w-full flex-col gap-4 rounded-md bg-primary p-4",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-2 items-center">
          {" "}
          <h2 className="truncate font-semibold text-second">{title}</h2>{" "}
          <p className="font-semibold text-secondary">{total}</p>
        </div>

        {href && (
          <Link
            href={href}
            className="shrink-0 text-sm text-second/60 transition-colors hover:text-accent"
          >
            {linkLabel} &gt;
          </Link>
        )}
      </div>

      <div className={twMerge("min-h-0 flex-1", contentClassName)}>
        {children}
      </div>
      {description && (
        <p className="mt-2 text-sm text-secondary/60">{description}</p>
      )}
    </section>
  );
}
