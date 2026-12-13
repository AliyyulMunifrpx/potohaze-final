import GridBackground from "../../home/grid-background.jsx";
import { appData } from "../../../data/app.js";
import SpinningFan from "./../spinning-fan";

export function Email() {
  return (
    <a
      href={`mailto:${appData.email}`}
      className="text-accent underline underline-offset-4 break-all"
    >
      {appData.email}
    </a>
  );
}

export function Pendiri() {
  return <>{appData.founder}</>;
}

export function Alamat() {
  return <>{appData.address}</>;
}

export function Bagian({ judul, children }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg sm:text-xl font-bold">{judul}</h2>
      {children}
    </section>
  );
}

export function Daftar({ children }) {
  return (
    <ul className="list-disc pl-5 flex flex-col gap-2 marker:text-accent">
      {children}
    </ul>
  );
}

// HP: polos dan rata penuh. Mulai layar sm: efek tumpukan kertas.
export default function LegalPage({
  judul,
  diperbarui,
  pengantar,
  children,
  fan2,
}) {
  return (
    <div className="min-h-dvh bg-landing sm:bg-landing pt-20 sm:pt-28 sm:px-4 sm:pb-20 relative overflow-x-clip">
      <div className="hidden sm:block absolute top-0 inset-x-0 h-[80dvh]">
        <GridBackground opacity={0.2} fade="half-top">
          <div className="w-full h-[80dvh]"></div>
        </GridBackground>
      </div>

      <SpinningFan
        className="absolute -translate-x-[70%] translate-y-[30%]"
        reverse
        size={800}
      ></SpinningFan>
      {!fan2 && (
        <SpinningFan
          className="absolute translate-x-[400%] translate-y-[700%]"
          size={300}
        ></SpinningFan>
      )}

      <div className="relative max-w-3xl mx-auto">
        {/* lembar di belakang, biar kayak tumpukan kertas */}
        <div
          aria-hidden="true"
          className="hidden sm:block absolute inset-0 rotate-1 rounded-sm bg-surface shadow-xl"
        />
        <article className="relative bg-landing sm:bg-primary px-5 py-8 sm:px-14 sm:py-16 sm:-translate-y-1 sm:rounded-sm sm:shadow-2xl sm:shadow-black/40 text-secondary leading-relaxed flex flex-col gap-8 sm:gap-10">
          <header className="flex flex-col gap-3 pb-6 sm:pb-8 border-b border-secondary/10 sm:border-b-0">
            <h1 className="text-3xl sm:text-4xl font-bold">{judul}</h1>
            <p className="text-sm text-secondary/60">
              Terakhir diperbarui: {diperbarui}
            </p>
            {pengantar && <p>{pengantar}</p>}
          </header>

          {children}
        </article>
      </div>
    </div>
  );
}
