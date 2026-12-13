import SpinningFan from "../spinning-fan.jsx";
import PackageItem from "./../../package-item";
import Parallax from "../parallax.jsx";

export default function PackageSection() {
  return (
    <section
      id="price"
      className="w-full flex flex-col items-center gap-16 relative overflow-x-clip"
    >
      <Parallax />

      <h2
        data-speed="0.15"
        className="relative z-10 text-accent row-start-2 col-start-1 col-end-4 text-2xl px-8 md:px-0 md:text-5xl text-center max-w-3xl mx-auto my-auto gap-4"
      >
        Mulai gratis,{" "}
        <span className="text-secondary">
          upgrade kalau kerjaan makin ramai
        </span>
      </h2>

      <div data-speed="0.06" className="w-full flex flex-col items-center px-4">
        <PackageItem />
      </div>

      {/* paling depan */}
      <div
        data-speed="-0.25"
        className="pointer-events-none absolute z-30 scale-60 md:scale-100 -right-[50%] md:-right-[20%] -bottom-[30%] md:-bottom-[20%]"
      >
        <SpinningFan />
      </div>
    </section>
  );
}
