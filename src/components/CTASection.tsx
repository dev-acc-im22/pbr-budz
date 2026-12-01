import { Sparkles, ArrowRight, ShieldCheck, Zap } from "lucide-react";
import { Link } from "react-router-dom";

const CTASection = () => {
  return (
    <section className="py-16">
      <div className="container mx-auto px-4 max-w-6xl">
        {/* DARK CONTAINER */}
        <div className="bg-slate-950 text-white rounded-3xl p-8 sm:p-14 md:p-18 text-center max-w-5xl mx-auto border border-[#5A54F9]/40 shadow-2xl relative overflow-hidden">
          {/* Subtle Ambient Radial Lighting */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[500px] h-[250px] bg-[#5A54F9]/25 blur-[120px] rounded-full pointer-events-none" />

          <div className="relative z-10">
            {/* Pill */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#5A54F9]/20 text-[#8b87fb] text-xs font-bold uppercase tracking-wider mb-6 border border-[#5A54F9]/30">
              <Sparkles className="w-3.5 h-3.5 text-[#8b87fb]" />
              Start Saving 15+ Hours Every Week
            </div>

            {/* Headline */}
            <h2 className="font-heading font-extrabold text-3xl sm:text-4xl md:text-5xl mb-4 text-white tracking-tight max-w-2xl mx-auto">
              Ready to Create High-Performing Content in <span className="text-[#8b87fb]">Minutes?</span>
            </h2>

            {/* Subtitle */}
            <p className="text-slate-300 text-base sm:text-lg max-w-xl mx-auto mb-8 leading-relaxed">
              Join over 12,000 creators who post consistently, grow their audience, and save thousands of dollars every month.
            </p>

            {/* Button Row */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-8">
              <Link
                to="/create-account"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-xl bg-[#5A54F9] text-white font-bold text-base shadow-xl shadow-[#5A54F9]/30 hover:bg-[#4842e8] hover:-translate-y-0.5 transition-all"
              >
                <Sparkles className="h-5 w-5" />
                Start 14-Day Free Trial
                <ArrowRight className="h-5 w-5" />
              </Link>
              <Link
                to="/youtube-assist"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-base border border-slate-700 transition-all"
              >
                <Zap className="h-4 w-4 text-[#8b87fb]" />
                Explore Tools First
              </Link>
            </div>

            {/* Trust Badges */}
            <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-slate-400 font-medium">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>No credit card required</span>
              </div>
              <span className="hidden sm:inline">•</span>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#5A54F9]" />
                <span>Set up in 60 seconds</span>
              </div>
              <span className="hidden sm:inline">•</span>
              <div className="flex items-center gap-1.5">
                <span>Cancel anytime in 1-click</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CTASection;
