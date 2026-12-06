"use client";

import { usePathname } from "next/navigation";
import Button from "../button.jsx";
import ThemeToggle from "../theme-toggle.jsx";
import TopbarActions from "./topbar-actions.jsx";
import { getPage } from "./page-config.js";

export default function Topbar({ title, user }) {
  const pathname = usePathname();
  const page = getPage(pathname);

  return (
    <div className="sticky top-0 z-20 hidden h-16 w-full shrink-0 items-center justify-between border-b border-secondary/15 bg-surface px-6 md:flex">
      <div className="flex gap-2 items-center">
        <h1 className="truncate text-lg font-bold tracking-tight text-secondary">
          {title ?? page?.title(user) ?? ""}
        </h1>
        <Button
          secondary
          label="?"
          className="aspect-square w-10 bg-primary rounded-full"
        />
      </div>

      <div className="flex items-center gap-2">
        <ThemeToggle />
        <TopbarActions user={user} />
      </div>
    </div>
  );
}
