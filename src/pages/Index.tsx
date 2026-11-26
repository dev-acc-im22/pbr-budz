import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import LiveDemoSection from "@/components/LiveDemoSection";
import LogoMarquee from "@/components/LogoMarquee";
import PlatformCards from "@/components/PlatformCards";
import FeaturesSection from "@/components/FeaturesSection";
import OldVsNewSection from "@/components/OldVsNewSection";
import HowItWorks from "@/components/HowItWorks";
import ComparisonSection from "@/components/ComparisonSection";
import TestimonialsSection from "@/components/TestimonialsSection";
import PricingSection from "@/components/PricingSection";
import FAQSection from "@/components/FAQSection";
import CTASection from "@/components/CTASection";
import Footer from "@/components/Footer";
import { useAuth } from "@/contexts/AuthContext";
import WorkspaceHub from "@/pages/WorkspaceHub";

const Index = () => {
  const { isAuthenticated } = useAuth();

  if (isAuthenticated) {
    return <WorkspaceHub />;
  }

  return (
    <div className="min-h-screen flex flex-col text-foreground bg-background selection:bg-[#5A54F9] selection:text-white">
      <Navbar />
      
      <main className="flex-1">
        <HeroSection />
        <LiveDemoSection />
        <LogoMarquee />
        <PlatformCards />
        <OldVsNewSection />
        <FeaturesSection />
        <HowItWorks />
        <ComparisonSection />
        <TestimonialsSection />
        <PricingSection />
        <FAQSection />
        <CTASection />
      </main>

      <Footer />
    </div>
  );
};

export default Index;
