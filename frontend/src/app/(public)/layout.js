import Navbar from "../../components/home/navbar.jsx";
import { AnimationProvider } from "../../components/home/animation-providers.jsx";
import CustomCursor from "../../components/home/custom-cursor.jsx";
import Footer from "../../components/home/footer.jsx";
import SmoothScroll from "../../components/home/smooth-scroll.jsx";

export default function PublicLayout({ children }) {
  return (
    <AnimationProvider>
      <SmoothScroll />

      <div className="fixed left-0 top-0 z-10 w-full h-fit">
        <Navbar />
      </div>
      <main className="flex-1 flex flex-col">
        {children}
        <Footer></Footer>
      </main>
      <CustomCursor />
    </AnimationProvider>
  );
}
