import Button from "./button.jsx";

const FREE_FEATURES = [
  "Maksimal 5 booking",
  "Maksimal 2 jenis layanan",
  "Akses template kolase reguler",
  "Akses template website reguler",
  "Maksimal 5 klien",
  "Maksimal 7 template add-on",
];

export const PRO_FEATURES = [
  "Booking tanpa batas",
  "Hingga 15 jenis layanan",
  "Akses template kolase premium",
  "Akses template website premium",
  "Klien tanpa batas",
  "Template add-on tanpa batas",
];

// Tambah / ubah paket cukup edit array ini.
// highlight: true -> dibungkus gradasi + kapsul `badge` di atasnya.
const PLANS = [
  {
    id: "free",
    name: "Free",
    price: "Rp 0",
    period: null,
    features: FREE_FEATURES,
    cta: "Mulai gratis",
  },
  {
    id: "pro-tahunan",
    name: "Pro tahunan",
    price: "Rp 200.000",
    period: "/365 hari",
    features: PRO_FEATURES,
    cta: "Pilih tahunan",
    highlight: true,
    badge: "Hemat 60 hari",
  },
  {
    id: "pro-bulanan",
    name: "Pro bulanan",
    price: "Rp 20.000",
    period: "/30 hari",
    features: PRO_FEATURES,
    cta: "Pilih bulanan",
  },
];

/*
  Bingkai kartu: gradasi + kapsul badge (kalau highlight) membungkus kotak
  surface di dalamnya. Dipakai PlanCard dan bagian Kuota di halaman langganan.
*/
export function CardFrame({
  highlight = false,
  badge,
  className = "",
  children,
  ...rest
}) {
  return (
    <div
      className={`relative flex flex-col p-6 ${
        highlight ? "bg-gradasi rounded-3xl" : ""
      } ${className}`}
      {...rest}
    >
      {highlight && badge && (
        <span className="absolute top-6 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 rounded-full bg-primary text-secondary text-sm font-medium px-4 py-1 whitespace-nowrap">
          {badge}
        </span>
      )}

      <div className="flex flex-1 flex-col gap-6 p-4 bg-surface rounded-2xl">
        {children}
      </div>
    </div>
  );
}

/*
  href     -> mode landing page (tombol jadi link)
  onSelect -> mode halaman langganan (tombol memanggil onSelect(plan.id))
  busyId   -> id paket yang sedang diproses, semua tombol dinonaktifkan
*/
export function PlanCard({ plan, href, onSelect, busyId = null }) {
  const busy = busyId !== null && busyId !== undefined;

  const action = onSelect
    ? {
        type: "button",
        onClick: () => onSelect(plan.id),
        disabled: busy,
      }
    : { href: href && "/auth/login" };

  return (
    <CardFrame
      highlight={plan.highlight}
      badge={plan.badge}
      data-speed={plan.highlight ? "0.06" : "-0.08"}
      className={`max-lg:transform-none! lg:flex-1 ${
        plan.highlight
          ? "lg:z-10 order-first lg:order-none md:col-span-2 md:justify-self-center md:w-[calc(50%-1rem)] lg:w-auto"
          : "lg:z-20"
      }`}
    >
      <p>{plan.name}</p>

      <div className="flex items-end gap-2">
        <p className="text-4xl">{plan.price}</p>
        {plan.period && <p>{plan.period}</p>}
      </div>

      <ul className="flex flex-col gap-2 list-disc pl-5">
        {plan.features.map((feature) => (
          <li key={feature}>{feature}</li>
        ))}
      </ul>

      <Button
        label={busyId === plan.id ? "Membuka..." : plan.cta}
        className="w-full mt-auto"
        {...action}
      />
    </CardFrame>
  );
}

export default function PackageItem({
  href,
  plans = PLANS,
  onSelect,
  busyId = null,
  className = "max-w-6xl",
}) {
  return (
    <div
      className={`w-full mx-auto flex flex-col gap-8 md:grid md:grid-cols-2 lg:flex lg:flex-row lg:items-stretch ${className}`}
    >
      {plans.map((plan) => (
        <PlanCard
          key={plan.id}
          plan={plan}
          href={href}
          onSelect={onSelect}
          busyId={busyId}
        />
      ))}
    </div>
  );
}
