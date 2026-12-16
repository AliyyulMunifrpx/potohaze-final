import { FaCheckCircle } from "react-icons/fa";
import Button from "../../button.jsx";
import GridBackground from "../grid-background.jsx";
import SpinningFan from "../spinning-fan.jsx";
import { FinanceCard, ProgressCard } from "../hero-chart.jsx";
import Parallax from "../parallax.jsx";
export default function HeroSection() {
  return (
    <GridBackground
      fade="half-top"
      background="transparent"
      className="overflow-clip"
    >
      <Parallax />
      <div className="w-full h-dvh grid grid-cols-3 grid-rows-3 overflow-hidden">
        {/* fan kanan: paling depan */}
        <div
          data-speed="-0.25"
          className="pointer-events-none relative z-40 row-start-1 col-start-3"
        >
          <SpinningFan
            maxBoost={150}
            className="scale-300 translate-x-[140%] -translate-y-[20%]"
          />
        </div>

        {/* fan kiri */}
        <div
          data-speed="0.12"
          className="pointer-events-none relative z-20 row-start-3 col-start-1"
        >
          <SpinningFan
            reverse
            maxBoost={150}
            className="-translate-y-[40%] md:-translate-y-[50%] scale-70 md:scale-100 -translate-x-[65%] md:-translate-x-[60%]"
          />
        </div>

        {/* teks dan tombol: di depan grid */}
        <div
          data-speed="0.25"
          className="relative z-10 text-secondary row-start-2 col-start-1 col-end-4 text-2xl px-8 md:px-0 md:text-5xl text-center max-w-3xl mx-auto my-auto flex flex-col gap-4"
        >
          <h1>
            Fotografer fokus motret, sisanya biar potomanager yang rapihin
          </h1>
          <p className="text-xs md:text-sm">
            Catat klien, jadwal, dan progres kerjaan di satu dashboard. Plus
            halaman profil sendiri <br /> biar klien gampang kenal dan booking
            kamu.
          </p>
          <Button
            href={"/auth/register"}
            label="Coba gratis 7 hari"
            className="h-fit text-sm mx-auto mt-16"
          />
        </div>

        {/* 2 card melayang */}
        <div
          data-speed="-0.08"
          className="pointer-events-none relative z-30 row-start-1 col-start-1"
        >
          <div className="h-full -rotate-10 translate-y-[30%] md:translate-y-[40%] scale-80 md:scale-100 -translate-x-[20%] md:translate-x-[20%]">
            <div className="melayang pointer-events-auto">
              <ProgressCard />
            </div>
          </div>
        </div>
        <div
          data-speed="-0.08"
          className="pointer-events-none relative z-30 row-start-3 col-start-3"
        >
          <div className="h-full translate-x-[15%] md:translate-x-[30%] md:-translate-y-[15%] rotate-10 scale-80 md:scale-100">
            <div className="melayang pointer-events-auto [animation-delay:-2.5s]">
              <FinanceCard />
            </div>
          </div>
        </div>
      </div>
    </GridBackground>
  );
}
