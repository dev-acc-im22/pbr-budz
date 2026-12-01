import { Award } from "lucide-react";

const trustedBrands = [
  { name: "TechCrunch", label: "Featured" },
  { name: "Forbes Creator", label: "Top Pick" },
  { name: "Product Hunt", label: "#1 Product" },
  { name: "Y Combinator Co.", label: "Top Pick" },
  { name: "Bloomberg", label: "Report" },
  { name: "Wired", label: "Featured" },
  { name: "Fast Company", label: "Innovation" },
  { name: "VentureBeat", label: "Featured" },
];

const LogoMarquee = () => {
  return (
    <section className="py-10 overflow-hidden bg-gradient-to-r from-[#2D1B4E] via-[#170D2B] to-[#050608] border-y border-white/10">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="text-center mb-6">
          <p className="text-xs text-slate-300 uppercase tracking-widest font-heading font-bold flex items-center justify-center gap-2">
            <Award className="w-3.5 h-3.5 text-[#A594F9]" />
            <span>Recognized by top leaders and creators worldwide.</span>
          </p>
        </div>

        {/* Pure CSS Marquee */}
        <div className="relative w-full overflow-hidden mask-marquee py-2">
          <div className="animate-marquee flex items-center gap-8 sm:gap-12 select-none">
            {[...trustedBrands, ...trustedBrands, ...trustedBrands].map((brand, i) => (
              <div
                key={`${brand.name}-${i}`}
                className="flex items-center gap-2.5 px-4 py-2 rounded-xl bg-white/[0.07] border border-white/15 hover:border-[#8b87fb]/50 transition-all group shrink-0 cursor-default"
              >
                <div className="w-2 h-2 rounded-full bg-[#A594F9]/80 group-hover:bg-[#A594F9] transition-colors" />
                <span className="font-heading font-bold text-sm text-white group-hover:text-[#A594F9] transition-colors tracking-tight">
                  {brand.name}
                </span>
                <span className="text-[10px] font-semibold text-slate-200 bg-white/10 px-2 py-0.5 rounded-md">
                  {brand.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default LogoMarquee;
