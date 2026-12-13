import Image from "next/image.js";

export default function PreviewSection() {
  return (
    <div className="w-full h-full px-4">
      <div className="bg-gradasi w-fit h-fit mx-auto px-6 py-6 -translate-y-16 md:-translate-y-24 rounded-3xl">
        <Image
          alt="dashboard preview for desktop"
          src="/assets/home/dashboard-desktop.webp"
          width={1000}
          height={750}
          unoptimized
          className="hidden md:block h-auto rounded-2xl"
        />
        <Image
          alt="dashboard preview for desktop"
          src="/assets/home/dashboard-mobile.webp"
          width={750}
          height={1334}
          unoptimized
          className=" md:hidden h-auto rounded-2xl"
        />
      </div>
    </div>
  );
}
