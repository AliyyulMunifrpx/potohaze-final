import GridBackground from "../components/home/grid-background.jsx";
import SpinningFan from "../components/home/spinning-fan.jsx";
import RantaiSegel from "../components/home/rantai-segel.jsx";
import ParallaxPointer from "../components/home/parallax-pointer.jsx";
import Button from "../components/button.jsx";
import CustomCursor from "../components/home/custom-cursor.jsx";

export const metadata = { title: "Halaman tidak ditemukan" };

export default function NotFound() {
  return (
    <div className="overflow-hidden">
      <GridBackground fade="half-top">
        <ParallaxPointer />
        <CustomCursor></CustomCursor>
        <div className="relative flex h-dvh w-full items-center justify-center overflow-hidden">
          <div
            data-speed="0.5"
            className="relative z-10 flex flex-col items-center justify-center"
          >
            <h1 className="text-[10rem] text-secondary -mb-12">404</h1>
            <p className="text-2xl text-secondary font-semibold">
              Halaman tidak ditemukan
            </p>
            <Button
              label={"Tunjukkanlah kami jalan yang lurus"}
              className="mt-4 w-full font-bold"
              href={"/"}
            ></Button>
          </div>

          {/* fan dibungkus div supaya transform parallax nggak bentrok dengan animasi putarnya */}
          <div
            data-speed="1"
            className="pointer-events-none absolute inset-0 z-20"
          >
            <SpinningFan className="absolute -left-56 top-96" />
          </div>
          <div
            data-speed="1.5"
            className="pointer-events-none absolute inset-0 z-20"
          >
            <SpinningFan size={1000} className="absolute -right-190 -top-80" />
          </div>

          <RantaiSegel />
        </div>
      </GridBackground>
    </div>
  );
}
