import ScrollLines from "../../components/home/scroll-lines.jsx";
import CollageSection from "../../components/home/section/collage.jsx";
import FaqSection from "../../components/home/section/faq.jsx";
import HeroSection from "../../components/home/section/hero.jsx";
import ManagementSection from "../../components/home/section/management.jsx";
import PackageSection from "../../components/home/section/package.jsx";
import PreviewSection from "../../components/home/section/preview.jsx";
import WebsiteSection from "../../components/home/section/website.jsx";

export const metadata = {
  alternates: { canonical: "/" },
};

export default function Home() {
  return (
    <div className="relative isolate w-full min-h-dvh flex flex-col bg-landing">
      <section id="top">
        <HeroSection />
      </section>
      <PreviewSection />
      <div className="mt-48 -translate-y-24 md:-translate-y-40 flex flex-col gap-48">
        <section id="features" className="flex flex-col gap-48">
          <ManagementSection />
          <CollageSection />
        </section>

        <PackageSection />
        <FaqSection />
      </div>
    </div>
  );
}
