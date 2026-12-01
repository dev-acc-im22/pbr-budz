import { Sparkles, CheckCircle2, Zap, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

const steps = [
  {
    step: "01",
    title: "Enter Your Idea or Topic",
    tagline: "Takes 10 seconds",
    description: "Type in any concept you want to share, paste a YouTube link, or pick from trending viral topics in your industry.",
    benefit: "Never stare at a blank screen again",
  },
  {
    step: "02",
    title: "AI Writes in Your Voice",
    tagline: "Instant generation",
    description: "BrandPilot generates viral hooks, full Twitter threads, YouTube scripts, LinkedIn posts, and Instagram carousels in your exact style.",
    benefit: "5 native platform posts created in 30 seconds",
  },
  {
    step: "03",
    title: "Review, Schedule & Grow",
    tagline: "1-click publishing",
    description: "Tweak anything you like, copy with one click, or add to your visual calendar to post at peak times when your audience is online.",
    benefit: "Save 15+ hours of manual work every week",
  },
];

const HowItWorks = () => {
  return (
    <section className="py-16">
      <div className="container mx-auto px-4 max-w-6xl">
        {/* LIGHT CONTAINER */}
        <div className="bg-slate-50 dark:bg-slate-900/60 rounded-3xl p-8 sm:p-12 border border-slate-200 dark:border-slate-800 shadow-md">
          <div className="text-center mb-12 max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#5A54F9]/10 text-[#5A54F9] text-xs font-bold uppercase tracking-wider mb-4 border border-[#5A54F9]/20">
              <Zap className="w-3.5 h-3.5" />
              Dead Simple Process
            </div>
            <h2 className="font-heading font-extrabold text-3xl sm:text-4xl md:text-5xl mb-4 text-slate-900 dark:text-white tracking-tight">
              How It Works in <span className="text-[#5A54F9]">3 Simple Steps</span>
            </h2>
            <p className="text-slate-600 dark:text-slate-300 text-base sm:text-lg leading-relaxed">
              You do not need any technical skills or prompt engineering knowledge. If you can type a sentence, you can create viral content.
            </p>
          </div>

          {/* 3 Step Cards Grid */}
          <div className="grid md:grid-cols-3 gap-6 mb-10">
            {steps.map((s) => (
              <div
                key={s.step}
                className="bg-white dark:bg-slate-950 rounded-2xl p-7 border border-slate-200 dark:border-slate-800 shadow-sm hover:border-[#5A54F9]/50 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <span className="w-12 h-12 rounded-xl bg-[#5A54F9] text-white font-heading font-black text-lg flex items-center justify-center shadow-md shadow-[#5A54F9]/25">
                      {s.step}
                    </span>
                    <span className="text-xs font-bold text-slate-500 bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full">
                      {s.tagline}
                    </span>
                  </div>

                  <h3 className="font-heading font-bold text-lg text-slate-900 dark:text-white mb-2">
                    {s.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mb-6 leading-relaxed">
                    {s.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 text-xs font-semibold text-[#5A54F9]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{s.benefit}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Bottom Quick Start Action */}
          <div className="text-center pt-2">
            <Link
              to="/create-account"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-[#5A54F9] hover:bg-[#4842e8] text-white font-bold text-sm shadow-md transition-all"
            >
              <Sparkles className="w-4 h-4" />
              <span>Try It Free for 14 Days</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
