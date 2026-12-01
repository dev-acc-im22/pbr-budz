import { useEffect } from "react";
import Navbar from "@/components/Navbar";
import LiveDemoSection from "@/components/LiveDemoSection";
import PlatformCards from "@/components/PlatformCards";
import Footer from "@/components/Footer";

const Preview = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen flex flex-col text-foreground bg-background selection:bg-[#5A54F9] selection:text-white">
      <Navbar />
      <main className="flex-1 pt-14">
        <LiveDemoSection />
        <PlatformCards />
      </main>
      <Footer />
    </div>
  );
};

export default Preview;
