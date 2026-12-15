import GridBackground from "../grid-background.jsx";
import CollageCarousel from "../collage-carousel.jsx";
import SpinningFan from "../spinning-fan.jsx";
import Parallax from "../parallax.jsx";

export default function CollageSection() {
  return (
    <GridBackground fade="circle" background="transparent" opacity="0">
      <Parallax />
      <section
        id="features"
        className="relative w-full h-full flex flex-col overflow-x-clip"
      >
        <div className="flex flex-col gap-16 ">
          {/* tulisan: di depan grid */}
          <h2
            data-speed="0.15"
            className="relative z-10 text-accent row-start-2 col-start-1 col-end-4 text-2xl px-8 md:px-0 md:text-5xl text-center max-w-3xl mx-auto my-auto gap-4"
          >
            50+{" "}
            <span className="text-secondary">
              Template kolase Instagram <br className="hidden md:block" /> siap
              pakai
            </span>
          </h2>

          {/* kolase */}
          <div data-speed="0.06" className="relative z-20 w-full h-[50dvh]">
            <CollageCarousel />
          </div>
        </div>

        {/* fade kiri kanan, ga ikut gerak */}
        <div
          data-speed="0.06"
          className="pointer-events-none absolute z-20 inset-y-0 left-0 w-1/6 bg-gradient-to-r from-landing to-transparent"
        />
        <div
          data-speed="0.06"
          className="pointer-events-none absolute z-20 inset-y-0 right-0 w-1/6 bg-gradient-to-l from-landing to-transparent"
        />

        {/* fan kiri */}
        <div
          data-speed="-0.15"
          className="pointer-events-none absolute z-30 top-[60%] md:top-[70%] scale-30 md:scale-40 -left-50 md:-left-24"
        >
          <SpinningFan reverse />
        </div>

        {/* fan kanan: paling depan */}
        <div
          data-speed="-0.3"
          className="pointer-events-none absolute z-40 -top-32 md:top-[10%] -right-48 md:-right-[15%]"
        >
          <SpinningFan className="scale-60 md:scale-110" />
        </div>
      </section>
    </GridBackground>
  );
}
