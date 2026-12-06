import { twMerge } from "tailwind-merge";
import { isValidElement } from "react";
import UniversalTag from "./tag.jsx";

const TOP_RIGHT_HEADERS = ["aksi", "urutkan"];

const isTopRightCol = (c) =>
  c.topRight ||
  c.actions ||
  !c.header ||
  (typeof c.header === "string" &&
    TOP_RIGHT_HEADERS.includes(c.header.trim().toLowerCase()));

const isTagValue = (v) =>
  isValidElement(v) && (v.type === UniversalTag || v.type?.isTag);
const ALIGN = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

const cellValue = (col, row, i) =>
  col.render ? col.render(row, i) : row[col.key];

/*
  columns: [
    {
      header: "Nama",
      key: "name",
      render: (row, index) => ...,
      align: "left" | "center" | "right",   // default "center"
      className: "w-12",

      // khusus tampilan card (mobile), semuanya opsional:
      primary: true,          // jadikan judul card (default: kolom pertama)
      actions: true,          // taruh di footer card (default: kolom tanpa header)
      hideOnMobile: true,     // sembunyikan di card
      mobileLabel: "Telepon", // ganti label di card (default: header)
    },
  ]
*/ function CardList({ columns, data, rowKey, emptyText, className }) {
  const visible = columns.filter((c) => !c.hideOnMobile);

  const titleCol =
    visible.find((c) => c.primary) ?? visible.find((c) => !isTopRightCol(c));
  const restCols = visible.filter((c) => c !== titleCol);

  if (data.length === 0) {
    return (
      <p
        className={twMerge(
          "py-8 text-center text-sm text-secondary/60",
          className,
        )}
      >
        {emptyText}
      </p>
    );
  }

  return (
    <ul className={twMerge("flex flex-col gap-2", className)}>
      {data.map((row, i) => {
        // Hitung nilai tiap sel sekali, lalu pisahkan: kanan atas vs daftar field
        const cells = restCols.map((col) => ({
          col,
          value: cellValue(col, row, i),
        }));
        const rightCells = cells.filter(
          ({ col, value }) => isTopRightCol(col) || isTagValue(value),
        );
        const fieldCells = cells.filter((c) => !rightCells.includes(c));

        return (
          <li
            key={rowKey(row, i)}
            className="flex flex-col gap-2 rounded-xl border border-secondary/15 bg-primary p-3 text-sm text-secondary"
          >
            {(titleCol || rightCells.length > 0) && (
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 text-base font-semibold">
                  {titleCol && cellValue(titleCol, row, i)}
                </div>

                {rightCells.length > 0 && (
                  <div className="flex shrink-0 items-center gap-2">
                    {rightCells.map(({ col, value }, c) => (
                      <div key={col.key ?? c}>{value}</div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {fieldCells.length > 0 && (
              <dl className="grid grid-cols-[max-content_auto_minmax(0,1fr)] gap-x-2 gap-y-1.5">
                {fieldCells.map(({ col, value }, c) => (
                  <div key={col.key ?? c} className="contents">
                    <dt className="text-left text-secondary/60">
                      {col.mobileLabel ?? col.header}
                    </dt>
                    <span aria-hidden className="text-secondary/60">
                      :
                    </span>
                    <dd className="min-w-0 break-words text-left">
                      {value ?? "-"}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export default function DataTable({
  columns,
  data,
  rowKey = (row, i) => i,
  headerClassName = "",
  rowClassName = "",
  emptyText = "Belum ada data",
  className = "",
  accentHeader,
  mobileCards = true, // set false untuk tabel tertentu yang memang harus tetap tabel
}) {
  return (
    <>
      {mobileCards && (
        <CardList
          columns={columns}
          data={data}
          rowKey={rowKey}
          emptyText={emptyText}
          className="md:hidden"
        />
      )}

      <div
        className={twMerge(
          "h-full w-full overflow-auto",
          mobileCards && "hidden md:block",
          className,
        )}
      >
        <table className="w-full border-separate border-spacing-0 text-sm">
          <thead>
            <tr>
              {columns.map((col, c) => (
                <th
                  key={col.key ?? c}
                  scope="col"
                  className={twMerge(
                    "sticky top-0 z-10 px-3 py-2 font-semibold text-secondary first:rounded-l-md last:rounded-r-md",
                    ALIGN[col.align ?? "center"],
                    accentHeader
                      ? "bg-accent text-primary"
                      : " " + headerClassName,
                  )}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {data.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="py-8 text-center text-secondary/60"
                >
                  {emptyText}
                </td>
              </tr>
            ) : (
              data.map((row, i) => (
                <tr
                  key={rowKey(row, i)}
                  className={twMerge(
                    "text-secondary transition-colors duration-150 hover:bg-secondary/[0.06]",
                    i % 2 === 0 ? "bg-primary" : "bg-surface",
                    rowClassName,
                  )}
                >
                  {columns.map((col, c) => (
                    <td
                      key={col.key ?? c}
                      className={twMerge(
                        "px-3 py-2 first:rounded-l-md last:rounded-r-md",
                        ALIGN[col.align ?? "center"],
                        col.className,
                      )}
                    >
                      {cellValue(col, row, i)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
