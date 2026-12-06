"use client";

import { twMerge } from "tailwind-merge";
import Button from "./button.jsx";

function DefaultSkeleton() {
  return (
    <div className="flex flex-col gap-2" aria-busy="true">
      <div className="h-24 animate-pulse rounded-xl bg-secondary/10" />
      <div className="h-32 animate-pulse rounded-xl bg-secondary/10" />
      <div className="h-40 animate-pulse rounded-xl bg-secondary/10" />
    </div>
  );
}

// Tampilan gagal-muat saja, kalau perlu dipakai tanpa wrapper di bawah.
export function LoadError({
  message = "Data tidak bisa dimuat.",
  onRetry,
  retrying = false,
  className = "",
}) {
  return (
    <div
      role="alert"
      className={twMerge("flex flex-col items-center gap-4 py-10", className)}
    >
      <p className="text-center text-secondary/70">{message}</p>

      {onRetry && (
        <div className="w-full max-w-xs">
          <Button
            type="button"
            label={retrying ? "Memuat..." : "Coba Lagi"}
            disabled={retrying}
            className="w-full"
            onClick={() => onRetry()}
          />
        </div>
      )}
    </div>
  );
}

/*
  Pembungkus loading / gagal / sukses untuk data dari query.

  <QueryState
    isLoading={isLoading}
    data={data}
    onRetry={refetch}
    retrying={isFetching}
    message="Data klien tidak bisa dimuat."   // opsional
    skeleton={<MySkeleton />}                 // opsional
    errorClassName="min-h-dvh justify-center" // opsional
  >
    {(data) => <Isi data={data} />}
  </QueryState>

  PENTING: kalau isi membaca properti data (data.name, dst.), pakai children
  berbentuk fungsi seperti di atas. Children biasa dievaluasi sebelum data
  ada, jadi `data.name` akan error saat data masih kosong.
*/
export default function QueryState({
  isLoading,
  data,
  onRetry,
  retrying = false,
  message,
  skeleton,
  errorClassName,
  children,
}) {
  if (isLoading) return skeleton ?? <DefaultSkeleton />;

  if (!data) {
    return (
      <LoadError
        message={message}
        onRetry={onRetry}
        retrying={retrying}
        className={errorClassName}
      />
    );
  }

  return typeof children === "function" ? children(data) : children;
}
