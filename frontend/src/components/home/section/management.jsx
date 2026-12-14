import GridBackground from "../grid-background.jsx";
import TaliParallax from "../tali-parallax.jsx";
import {
  IlustrasiJadwal,
  IlustrasiSeleksi,
  IlustrasiPembayaran,
} from "../ilustrasi-card.jsx";
import SpinningFan from "./../spinning-fan";

// Urutan array = urutan kiri -> kanan. Kartu tengah (index 1) = seleksi foto.
// layer: "front" -> di depan, nempel bawah, parallax -0.1
//        "back"  -> di belakang (sejajar judul), parallax 0.1
const CARDS = [
  {
    id: "booking",
    layer: "front",
    Ilustrasi: IlustrasiJadwal,
    title: "Jadwal dan klien tertata",
    description:
      "Catat siapa, kapan, di mana, dan paket apa. Data klien tersimpan rapi, dan template pesan WhatsApp siap dipakai.",
  },
  {
    id: "seleksi-foto",
    layer: "back",
    Ilustrasi: IlustrasiSeleksi,
    title: "Dari pilihan klien ke file RAW",
    description:
      "Klien memilih foto dari Google Drive. Pilihannya jadi daftar di akunmu, lalu file RAW yang cocok dikumpulkan di satu folder baru, siap diedit.",
  },
  {
    id: "pembayaran",
    layer: "front",
    Ilustrasi: IlustrasiPembayaran,
    title: "Uang masuk jelas",
    description:
      "Catat DP, cicilan, dan pelunasan tiap klien. Sisa tagihan langsung kelihatan, jadi nggak ada yang terlewat.",
  },
];

const LAYERS = {
  front: { className: "relative z-20 lg:mt-auto", speed: "-0.1" },
  back: { className: "relative z-10 lg:self-start", speed: "0.1" },
};

function FeatureCard({ card, className = "" }) {
  const layer = LAYERS[card.layer];
  const { Ilustrasi } = card;

  return (
    <div
      data-card
      data-speed={layer.speed}
      className={`${layer.className} ${className} flex flex-col bg-surface w-full lg:min-h-105 rounded-xl`}
    >
      <div className="h-10 shrink-0 rounded-tl-xl rounded-tr-xl w-full bg-gradasi" />
      <div className="flex flex-col gap-3 p-5">
        <Ilustrasi />
        <h3 className="text-secondary text-xl font-semibold">{card.title}</h3>
        <p className="text-sm md:text-base opacity-80">{card.description}</p>
      </div>
    </div>
  );
}

export default function ManagementSection() {
  return (
    <GridBackground fade="circle">
      <section
        id="features"
        className="w-full flex flex-col gap-16 relative overflow-x-clip"
      >
        {/* tulisan: satu lapisan sama card tengah */}
        <h2
          data-speed="0.1"
          className="relative z-10 text-secondary text-2xl md:text-5xl text-center max-w-3xl mx-auto px-8 md:px-0"
        >
          Semua kerjaan sesi, rapi di satu tempat
        </h2>

        <SpinningFan className="absolute -right-64 scale-130" />

        {/* HP: 1 kolom, tablet: 2 + 1, desktop: 3 sejajar */}
        <div className="relative flex flex-col md:grid md:grid-cols-2 lg:flex lg:flex-row w-full max-w-5xl lg:h-115 mx-auto gap-8 px-4">
          {CARDS.map((card, i) => (
            <FeatureCard
              key={card.id}
              card={card}
              // tablet: kartu ke-3 di tengah, lebarnya tetap 1 kolom
              className={
                i === 2
                  ? "md:col-span-2 md:justify-self-center md:w-[calc(50%-1rem)] lg:w-full"
                  : ""
              }
            />
          ))}

          <TaliParallax />
        </div>
      </section>
    </GridBackground>
  );
}
