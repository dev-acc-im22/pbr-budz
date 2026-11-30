import { 
  Sparkles, 
  ArrowRight, 
  Star,
  CheckCircle2,
  Zap,
  TrendingUp,
  ShieldCheck,
  Flame
} from "lucide-react";
import { Link } from "react-router-dom";

const HeroSection = () => {
  return (
    <section className="relative pt-32 pb-20 sm:pt-36 sm:pb-24 overflow-hidden bg-gradient-to-b from-slate-50/80 via-white to-slate-50/50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      {/* Light, Airy Ambient Background Glows */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[420px] bg-[#5A54F9]/10 dark:bg-[#5A54F9]/20 blur-[130px] rounded-full pointer-events-none -z-10" />
      <div className="absolute top-1/3 left-1/4 w-[320px] h-[320px] bg-sky-400/10 dark:bg-sky-500/10 blur-[100px] rounded-full pointer-events-none -z-10" />
      <div className="absolute top-1/2 right-1/4 w-[320px] h-[320px] bg-purple-400/10 dark:bg-purple-600/10 blur-[100px] rounded-full pointer-events-none -z-10" />

      {/* Subtle Matrix Grid Pattern */}
      <div 
        className="absolute inset-0 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:32px_32px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_40%,#000_70%,transparent_100%)] pointer-events-none -z-10" 
      />

      <div className="container mx-auto px-4 text-center max-w-5xl">
        {/* Top Product Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-semibold mb-8 shadow-sm cursor-default">
          <span className="flex h-2 w-2 rounded-full bg-[#5A54F9] animate-pulse" />
          <span className="text-slate-800 dark:text-slate-200">The All-In-One AI Content Platform</span>
          <span className="text-[#5A54F9] font-bold bg-[#5A54F9]/10 px-2.5 py-0.5 rounded-full text-xs">
            Save 15+ Hours/Week
          </span>
        </div>

        {/* Main Headline - Two-Line Layout with Muted Horizontal Purple Gradient */}
        <h1
          className="font-heading font-extrabold text-[2rem] sm:text-5xl md:text-6xl lg:text-[4.25rem] xl:text-[4.75rem] tracking-tight leading-[1.12] mb-6 text-slate-900 dark:text-white mx-auto"
        >
          <span className="block sm:whitespace-nowrap">
            Create 1 Week of Content
          </span>
          <span className="block mt-1 sm:whitespace-nowrap">
            in{" "}
            <span className="bg-gradient-to-r from-[#3B2667] via-[#4E3582] to-[#65499C] dark:from-[#6D559E] dark:via-[#7C63AD] dark:to-[#8E76BD] bg-clip-text text-transparent">
              30 Minutes
            </span>
          </span>
        </h1>

        {/* Subtitle - Direct Creator Benefits */}
        <p 
          className="text-base sm:text-lg md:text-xl text-slate-600 dark:text-slate-300 max-w-2xl mx-auto mb-10 leading-relaxed font-normal"
        >
          Stop wasting hours staring at blank pages or paying $3,000+/mo to agencies. BrandPilot generates high-performing posts in your authentic voice for <strong className="text-slate-900 dark:text-white font-semibold">YouTube, X, LinkedIn, Instagram, and Pinterest</strong>.
        </p>

        {/* Action Button: Single Centered Primary CTA */}
        <div className="flex items-center justify-center mb-10">
          <Link
            to="/login"
            className="inline-flex items-center justify-center gap-2.5 px-9 py-4 rounded-2xl bg-[#5A54F9] text-white font-bold text-base shadow-xl shadow-[#5A54F9]/25 hover:bg-[#4842e8] hover:-translate-y-0.5 hover:shadow-2xl hover:shadow-[#5A54F9]/35 transition-all duration-200 cursor-pointer"
          >
            <Sparkles className="h-5 w-5" />
            Start Free 14-Day Trial
            <ArrowRight className="h-5 w-5" />
          </Link>
        </div>

        {/* Clear Creator ROI & Social Proof */}
        <div 
          className="flex flex-wrap items-center justify-center gap-6 sm:gap-10 text-xs sm:text-sm text-slate-600 dark:text-slate-400 mb-8"
        >
          <div className="flex items-center gap-2">
            <div className="flex -space-x-2 overflow-hidden">
              <div className="inline-block h-7 w-7 rounded-full ring-2 ring-white dark:ring-slate-900 bg-amber-500 text-[10px] font-bold text-white flex items-center justify-center">SC</div>
              <div className="inline-block h-7 w-7 rounded-full ring-2 ring-white dark:ring-slate-900 bg-blue-600 text-[10px] font-bold text-white flex items-center justify-center">MW</div>
              <div className="inline-block h-7 w-7 rounded-full ring-2 ring-white dark:ring-slate-900 bg-emerald-600 text-[10px] font-bold text-white flex items-center justify-center">PS</div>
              <div className="inline-block h-7 w-7 rounded-full ring-2 ring-white dark:ring-slate-900 bg-purple-600 text-[10px] font-bold text-white flex items-center justify-center">AR</div>
            </div>
            <div className="text-left leading-tight">
              <div className="flex items-center text-amber-500">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-3 h-3 fill-current" />
                ))}
                <span className="font-bold text-slate-900 dark:text-white ml-1 text-xs">4.9/5</span>
              </div>
              <span className="text-[11px] text-slate-500">Used by 12,000+ creators</span>
            </div>
          </div>
          <div className="h-4 w-px bg-slate-200 dark:bg-slate-700 hidden sm:block" />
          <div className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-300">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <span>Save ~$3,500 / Month</span>
          </div>
          <div className="h-4 w-px bg-slate-200 dark:bg-slate-700 hidden sm:block" />
          <div className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>No Credit Card Required</span>
          </div>
        </div>

        {/* Feature Pill Highlights */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 shadow-sm">
            <Flame className="w-3.5 h-3.5 text-amber-500" />
            <span>5 Platform Channels</span>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 shadow-sm">
            <Zap className="w-3.5 h-3.5 text-[#5A54F9]" />
            <span>Neural Voice Clone</span>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 shadow-sm">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
            <span>Viral Retention Predictor</span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
