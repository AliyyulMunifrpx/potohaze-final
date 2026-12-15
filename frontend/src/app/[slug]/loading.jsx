// src/app/(public)/[slug]/loading.jsx
function Bar({ className = "" }) {
  return <div className={`skeleton rounded-lg ${className}`} />;
}

export default function Loading() {
  return (
    <main className="min-h-screen bg-white" aria-busy="true" role="status">
      <span className="sr-only">Memuat…</span>

      {/* hero: logo, judul, subjudul, cover */}
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-6 pb-10 pt-8">
        <Bar className="h-12 w-28" />
        <div className="flex flex-col gap-3">
          <Bar className="h-12 w-2/3 sm:h-16" />
          <Bar className="h-5 w-1/2" />
        </div>
        <Bar className="aspect-[16/9] w-full rounded-2xl" />
      </div>

      {/* tentang */}
      <div className="mx-auto w-full max-w-5xl px-6 py-14">
        <Bar className="mb-6 h-8 w-40" />
        <div className="flex max-w-3xl flex-col gap-3">
          <Bar className="h-4 w-full" />
          <Bar className="h-4 w-11/12" />
          <Bar className="h-4 w-2/3" />
        </div>
      </div>
    </main>
  );
}
