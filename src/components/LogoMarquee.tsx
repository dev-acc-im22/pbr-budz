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
    <section className="py-10 overflow-hidden">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="text-center mb-6">
          <p className="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-widest font-heading font-bold flex items-center justify-center gap-2">
            <Award className="w-3.5 h-3.5 text-[#5A54F9]" />
            <span>Recognized by top leaders and creators worldwide.</span>
          </p>
        </div>

        {/* Pure CSS Marquee */}
        <div className="relative w-full overflow-hidden mask-marquee py-2">
          <div className="animate-marquee flex items-center gap-8 sm:gap-12 select-none">
            {[...trustedBrands, ...trustedBrands, ...trustedBrands].map((brand, i) => (
              <div
                key={`${brand.name}-${i}`}
                className="flex items-center gap-2.5 px-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-[#5A54F9]/40 transition-all group shrink-0 cursor-default"
              >
                <div className="w-2 h-2 rounded-full bg-[#5A54F9]/60 group-hover:bg-[#5A54F9] transition-colors" />
                <span className="font-heading font-bold text-sm text-slate-800 dark:text-slate-200 group-hover:text-[#5A54F9] transition-colors tracking-tight">
                  {brand.name}
                </span>
                <span className="text-[10px] font-semibold text-slate-500 bg-slate-200/70 dark:bg-slate-800 px-2 py-0.5 rounded-md">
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
