import Button from "./button.jsx";

const FREE_FEATURES = [
  "Maksimal 5 booking",
  "Maksimal 2 jenis layanan",
  "Akses template kolase reguler",
  "Akses template website reguler",
  "Maksimal 5 klien",
  "Maksimal 7 template add-on",
];

const PRO_FEATURES = [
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

function PlanCard({ plan, href }) {
  return (
    <div
      data-speed={plan.highlight ? "0.06" : "-0.08"}
      className={`max-lg:transform-none! relative flex flex-col p-6 lg:flex-1 ${
        plan.highlight
          ? "bg-gradasi rounded-3xl lg:z-10 order-first lg:order-none md:col-span-2 md:justify-self-center md:w-[calc(50%-1rem)] lg:w-auto"
          : "lg:z-20"
      }`}
    >
      {plan.highlight && plan.badge && (
        <span className="absolute top-6 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 rounded-full bg-primary text-secondary text-sm font-medium px-4 py-1 whitespace-nowrap">
          {plan.badge}
        </span>
      )}

      <div className="flex flex-1 flex-col gap-6 p-4 bg-surface rounded-2xl">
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
          label={plan.cta}
          className="w-full mt-auto"
          href={href && "/auth/login"}
        />
      </div>
    </div>
  );
}
export default function PackageItem({ href }) {
  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col gap-8 md:grid md:grid-cols-2 lg:flex lg:flex-row lg:items-stretch">
      {PLANS.map((plan) => (
        <PlanCard key={plan.id} plan={plan} href={href} />
      ))}
    </div>
  );
}
