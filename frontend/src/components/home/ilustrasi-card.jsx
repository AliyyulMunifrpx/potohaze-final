import { FaCheck, FaFolderOpen, FaWhatsapp } from "react-icons/fa";

const CSS = `
  .il-muncul { animation: il-muncul 6s ease-out infinite both; animation-delay: var(--d, 0s); }
  @keyframes il-muncul {
    0% { opacity: 0; transform: translateY(6px) scale(.7); }
    8% { opacity: 1; transform: translateY(0) scale(1.08); }
    12%, 82% { opacity: 1; transform: none; }
    90%, 100% { opacity: 0; transform: none; }
  }
  .il-bar { transform-origin: left; animation: il-bar 6s ease-in-out infinite; }
  @keyframes il-bar {
    0% { transform: scaleX(0); }
    10%, 30% { transform: scaleX(.3); }
    40%, 55% { transform: scaleX(.65); }
    65%, 92% { transform: scaleX(1); }
    100% { transform: scaleX(0); }
  }
  html[data-motion="off"] :is(.il-muncul, .il-bar) { animation: none !important; }
`;

// bingkai yang sama buat semua ilustrasi, jadi tingginya seragam
function Bingkai({ children }) {
  return (
    <div
      aria-hidden="true"
      className="h-40 shrink-0 overflow-hidden rounded-xl bg-primary p-3 flex flex-col justify-center gap-2 text-secondary"
    >
      <style>{CSS}</style>
      {children}
    </div>
  );
}

const delay = (detik) => ({ "--d": `${detik}s` });

export function IlustrasiJadwal() {
  return (
    <Bingkai>
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: 21 }, (_, i) => (
          <div key={i} className="relative h-3.5 rounded bg-secondary/10">
            {i === 11 && (
              <div
                className="il-muncul absolute inset-0 rounded bg-accent"
                style={delay(0.3)}
              />
            )}
          </div>
        ))}
      </div>

      <div
        className="il-muncul flex items-center justify-between rounded-lg bg-surface px-2 py-1 text-[11px]"
        style={delay(1.1)}
      >
        <span className="font-semibold">Rani · Prewedding</span>
        <span className="text-accent">10.00</span>
      </div>

      <div
        className="il-muncul self-end flex items-center gap-1.5 rounded-lg rounded-br-none bg-accent px-2 py-1 text-[11px] text-white"
        style={delay(2.2)}
      >
        <FaWhatsapp />
        Halo Kak, besok jam 10 ya
      </div>
    </Bingkai>
  );
}

export function IlustrasiSeleksi() {
  const dipilih = { 0: 0.4, 2: 1.1, 3: 1.8 };

  return (
    <Bingkai>
      <div className="grid grid-cols-4 gap-2">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="relative h-14 overflow-hidden rounded-md bg-gradient-to-b from-secondary/10 to-secondary/25"
          >
            <span className="absolute right-2 top-2 size-2.5 rounded-full bg-secondary/30" />
            <span className="absolute -bottom-4 left-1 size-8 rotate-45 bg-secondary/25" />
            {i in dipilih && (
              <div
                className="il-muncul absolute inset-0 rounded-md border-2 border-accent"
                style={delay(dipilih[i])}
              >
                <span className="absolute left-1 top-1 grid size-4 place-items-center rounded-full bg-accent text-[8px] text-white">
                  <FaCheck />
                </span>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="rounded-lg bg-surface p-2">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold">
          <FaFolderOpen className="text-accent" />
          RAW terpilih
        </p>
        <div className="mt-1.5 flex gap-1.5">
          {["_001.CR3", "_003.CR3", "_004.CR3"].map((nama, i) => (
            <span
              key={nama}
              className="il-muncul rounded bg-accent/20 px-1.5 py-0.5 text-[10px]"
              style={delay(2.4 + i * 0.3)}
            >
              {nama}
            </span>
          ))}
        </div>
      </div>
    </Bingkai>
  );
}

export function IlustrasiPembayaran() {
  return (
    <Bingkai>
      <div className="flex items-center justify-between">
        <p className="text-sm font-bold">Rp 2.000.000</p>
        <span
          className="il-muncul -rotate-6 rounded border-2 border-accent px-1.5 text-[10px] font-bold text-accent"
          style={delay(4)}
        >
          LUNAS
        </span>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-secondary/10">
        <div className="il-bar h-full w-full bg-accent" />
      </div>

      {[
        ["DP", "Rp 600.000", 0.6],
        ["Cicilan", "Rp 700.000", 2.4],
        ["Pelunasan", "Rp 700.000", 3.9],
      ].map(([label, nominal, d]) => (
        <div
          key={label}
          className="il-muncul flex items-center gap-2 rounded-md bg-surface px-2 py-1 text-[11px]"
          style={delay(d)}
        >
          <FaCheck className="text-accent" />
          <span>{label}</span>
          <span className="ml-auto font-semibold">{nominal}</span>
        </div>
      ))}
    </Bingkai>
  );
}
