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

function PlanCard({ plan }) {
  return (
    <div
      className={`relative flex flex-col p-6 ${
        plan.highlight ? "bg-gradasi rounded-3xl" : ""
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

        <Button label={plan.cta} className="w-full mt-auto" />
      </div>
    </div>
  );
}
export default function PackageItem() {
  return (
    <div className="w-full flex flex-col items-stretch gap-8 justify-center md:flex-row">
      {PLANS.map((plan) => (
        <PlanCard key={plan.id} plan={plan} />
      ))}
    </div>
  );
}
