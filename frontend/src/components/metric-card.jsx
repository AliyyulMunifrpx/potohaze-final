import Link from "next/link";
import { formatRupiah } from "../lib/format.js";

export default function MetricCard({ name, value, primary, money, href }) {
  const classes = `flex w-full flex-col gap-2 rounded-md p-4 transition-colors duration-150 ${
    primary
      ? "bg-accent text-primary hover:bg-accent/70"
      : "bg-primary text-secondary hover:bg-accent/[0.04]"
  }`;

  const content = (
    <>
      <p className="text-sm">{name}</p>
      <p className="mt-auto text-3xl font-semibold">
        {money ? formatRupiah(value) : value}
      </p>
    </>
  );

  return href ? (
    <Link href={href} className={classes}>
      {content}
    </Link>
  ) : (
    <div className={classes}>{content}</div>
  );
}
