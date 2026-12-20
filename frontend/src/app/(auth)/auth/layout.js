import Image from "next/image.js";
export const metadata = { robots: { index: false, follow: false } };

export default function AuthLayout({ children }) {
  return (
    <div className="relative flex min-h-dvh bg-primary">
      {/* Gambar diam */}
      <div className="relative fixed left-0 top-0 h-dvh aspect-square hidden xl:block ">
        <Image
          alt="image decoration"
          src="/assets/auth/image.webp"
          fill
          className="object-cover p-4  rounded-[3rem]"
        />
      </div>

      {/* Hanya konten yang scroll */}
      <div className="relative z-10 ml-auto flex min-h-dvh xl:h-dvh flex-1 items-center justify-center overflow-y-auto">
        {children}
      </div>
    </div>
  );
}
