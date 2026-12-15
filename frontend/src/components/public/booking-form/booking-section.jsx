"use client";

// Taruh sebagai components/public/booking-form/booking-section.jsx
// Bagian "Paket + Form booking" siap pakai untuk template compro: kartu paket (dengan tombol "Pilih paket")
// di atas, form di bawah. Memilih paket di kartu otomatis mengisi pilihan paket di form.
//
//   {bookingForm && <BookingSection slug={bookingForm.slug} packages={publicPackages} unstyled classNames={...} />}
//
// Tidak ada paket publik -> bagian paket tidak tampil, form tetap ada (kalau form-nya aktif).
// Tanpa `slug` (form booking tidak aktif) -> hanya daftar paket, tanpa tombol "Pilih paket" dan tanpa form.
// Props tambahan: packagesTitle, formTitle, selectLabel; classNames memuat slot form (lihat booking-request-form.jsx)
// ditambah: section, packagesTitle, packageList, packageItem, packageItemActive, packageName, packagePrice,
// packageTag, packageItems, selectButton.

import { useState } from "react";
import { twMerge } from "tailwind-merge";
import BookingRequestForm from "./booking-request-form.jsx";
import { formatRupiah } from "../../../lib/format.js";

const LAYOUT = {
  section: "flex w-full flex-col gap-8",
  packagesTitle: "text-xl font-semibold",
  packageList: "grid gap-4 sm:grid-cols-2 lg:grid-cols-3",
  packageItem: "flex flex-col gap-2 p-4",
  packageName: "text-lg font-semibold",
  packagePrice: "text-xl font-semibold",
  packageTag: "w-fit px-3 py-1 text-xs",
  packageItems: "list-disc pl-5 text-sm",
  selectButton: "mt-auto w-fit px-4 py-2 text-sm",
};
const SKIN = {
  section: "text-secondary",
  packageItem: "rounded-2xl border border-secondary/20 bg-surface",
  packageItemActive: "border-accent ring-2 ring-accent",
  packageTag: "rounded-full bg-accent/20",
  selectButton: "rounded-full bg-accent text-primary",
};

export default function BookingSection({
  slug,
  packages = [],
  packagesTitle = "Paket",
  formTitle = "Booking",
  selectLabel = "Pilih paket",
  unstyled = false,
  classNames,
  ...formProps
}) {
  const [selected, setSelected] = useState("");
  const [signal, setSignal] = useState(0);
  const cx = (slot, extra) =>
    twMerge(LAYOUT[slot], !unstyled && SKIN[slot], classNames?.[slot], extra);
  return (
    <div className={cx("section")}>
      {packages.length > 0 && (
        <div className="flex flex-col gap-4">
          <h3 className={cx("packagesTitle")}>{packagesTitle}</h3>
          <ul className={cx("packageList")}>
            {packages.map((p) => {
              const active = selected === p.id;
              return (
                <li
                  key={p.id}
                  data-selected={active || undefined}
                  className={twMerge(
                    cx("packageItem"),
                    active && !unstyled && SKIN.packageItemActive,
                    active && classNames?.packageItemActive,
                  )}
                >
                  {p.tag && <span className={cx("packageTag")}>{p.tag}</span>}
                  <p className={cx("packageName")}>{p.name}</p>
                  <p className={cx("packagePrice")}>{formatRupiah(p.price)}</p>
                  {(p.items ?? []).length > 0 && (
                    <ul className={cx("packageItems")}>
                      {p.items.map((item, i) => (
                        <li key={i}>
                          {item.name}
                          {item.note ? ` (${item.note})` : ""}
                        </li>
                      ))}
                    </ul>
                  )}
                  {slug && (
                    <button
                      type="button"
                      aria-pressed={active}
                      className={cx("selectButton")}
                      onClick={() => {
                        setSelected(p.id);
                        setSignal((n) => n + 1);
                        document
                          .getElementById("booking-request-package_id")
                          ?.scrollIntoView?.({
                            behavior: "smooth",
                            block: "center",
                          });
                      }}
                    >
                      {active ? "Terpilih" : selectLabel}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {slug && (
        <BookingRequestForm
          slug={slug}
          packages={packages}
          selectedPackageId={selected}
          selectSignal={signal}
          title={formTitle}
          unstyled={unstyled}
          classNames={classNames}
          {...formProps}
        />
      )}
    </div>
  );
}
