import { 
  ArrowRight, 
  Star,
  CheckCircle2,
  Mic,
  TrendingUp,
  ShieldCheck,
  Layers,
  User
} from "lucide-react";
import { Link } from "react-router-dom";
import HeroWorkflowIllustration from "@/components/HeroWorkflowIllustration";

const HeroSection = () => {
  return (
    <section className="relative pt-28 pb-16 sm:pt-32 sm:pb-20 lg:pt-36 lg:pb-24 overflow-hidden bg-gradient-to-b from-slate-50/90 via-white to-white dark:from-[#080A10] dark:via-[#0B0E17] dark:to-[#090B11] border-b border-slate-200/60 dark:border-slate-800/60">
      {/* Measured Atmospheric Lighting */}
      <div className="absolute -top-24 right-0 w-[760px] h-[520px] bg-[radial-gradient(ellipse_at_center,rgba(90,84,249,0.1)_0%,rgba(101,73,156,0.04)_45%,transparent_75%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(90,84,249,0.2)_0%,rgba(101,73,156,0.08)_45%,transparent_75%)] pointer-events-none -z-10" />
      <div className="absolute top-1/3 left-0 w-[560px] h-[420px] bg-[radial-gradient(ellipse_at_center,rgba(148,163,184,0.06)_0%,transparent_70%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(148,163,184,0.04)_0%,transparent_70%)] pointer-events-none -z-10" />

      {/* Precision Architectural Grid */}
      <div 
        className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a08_1px,transparent_1px),linear-gradient(to_bottom,#0f172a08_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,#ffffff06_1px,transparent_1px),linear-gradient(to_bottom,#ffffff06_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_40%,#000_55%,transparent_100%)] pointer-events-none -z-10" 
      />

      <div className="container mx-auto px-4 sm:px-6 lg:px-10 max-w-[1380px]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-12 xl:gap-16 items-center">
          {/* LEFT COLUMN: Editorial Value Prop, CTA & Social Proof */}
          <div className="lg:col-span-6 min-w-0 text-left">
            {/* Clean Editorial Eyebrow */}
            <div className="inline-flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-[13px] font-medium text-slate-600 dark:text-slate-400 mb-6 tracking-tight">
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                The All-In-One AI Content Platform
              </span>
              <span className="text-slate-300 dark:text-slate-700 select-none" aria-hidden="true">
                ·
              </span>
              <span className="font-semibold text-[#4E3582] dark:text-[#A594F9] tabular-nums">
                Save 15+ Hours/Week
              </span>
            </div>

            {/* Main Headline - Two-Line Layout with Muted Horizontal Purple Gradient */}
            <h1
              className="font-heading font-extrabold text-[1.95rem] sm:text-[2.5rem] lg:text-[2.05rem] xl:text-[2.55rem] 2xl:text-[2.85rem] tracking-[-0.03em] leading-[1.1] mb-5 text-slate-950 dark:text-white"
            >
              <span className="block lg:whitespace-nowrap">
                Create 1 Week of Content
              </span>
              <span className="block mt-1.5 lg:whitespace-nowrap">
                in{" "}
                <span className="bg-gradient-to-r from-[#3B2667] via-[#4E3582] to-[#65499C] dark:from-[#6D559E] dark:via-[#7C63AD] dark:to-[#8E76BD] bg-clip-text text-transparent">
                  30 Minutes
                </span>
              </span>
            </h1>

            {/* Subtitle - Direct Creator Benefits */}
            <p 
              className="text-base sm:text-[1.0625rem] xl:text-[1.125rem] text-slate-600 dark:text-slate-300/90 max-w-xl mb-8 leading-[1.65] font-normal"
            >
              Stop wasting hours staring at blank pages or paying $3,000+/mo to agencies. BrandPilot generates high-performing posts in your authentic voice for{" "}
              <strong className="text-slate-900 dark:text-white font-semibold">
                YouTube, X, LinkedIn, Instagram, and Pinterest
              </strong>.
            </p>

            {/* Action Button: Primary CTA + Frictionless Trial Note */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3 mb-8">
              <Link
                to="/login"
                className="group inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-xl bg-[#5A54F9] hover:bg-[#4B45EB] text-white font-semibold text-[15px] tracking-[-0.01em] shadow-[0_12px_28px_-8px_rgba(90,84,249,0.5),inset_0_1px_0_rgba(255,255,255,0.22)] hover:-translate-y-0.5 hover:shadow-[0_16px_34px_-8px_rgba(90,84,249,0.55),inset_0_1px_0_rgba(255,255,255,0.28)] active:translate-y-0 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5A54F9] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Start Free 14-Day Trial</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
              </Link>

              <div className="inline-flex items-center gap-2 text-[13px] font-medium text-slate-600 dark:text-slate-400">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>No credit card required</span>
              </div>
            </div>

            {/* Creator Social Proof & ROI Strip */}
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-x-6 gap-y-4 pb-6 border-b border-slate-200/75 dark:border-slate-800/75 max-w-xl">
              <div className="flex items-center gap-3.5">
                <div className="flex -space-x-2 shrink-0" aria-hidden="true">
                  <div className="h-8 w-8 rounded-full ring-2 ring-white dark:ring-[#0B0E17] bg-indigo-100 dark:bg-indigo-950/90 text-[#4E3582] dark:text-indigo-300 flex items-center justify-center">
                    <User className="w-4 h-4" />
                  </div>
                  <div className="h-8 w-8 rounded-full ring-2 ring-white dark:ring-[#0B0E17] bg-violet-100 dark:bg-violet-950/90 text-[#65499C] dark:text-violet-300 flex items-center justify-center">
                    <User className="w-4 h-4" />
                  </div>
                  <div className="h-8 w-8 rounded-full ring-2 ring-white dark:ring-[#0B0E17] bg-emerald-100 dark:bg-emerald-950/90 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
                    <User className="w-4 h-4" />
                  </div>
                  <div className="h-8 w-8 rounded-full ring-2 ring-white dark:ring-[#0B0E17] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center">
                    <User className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-left leading-tight">
                  <div className="flex items-center gap-1">
                    <div className="flex items-center gap-0.5 text-amber-500">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-current" />
                      ))}
                    </div>
                    <span className="font-bold text-slate-900 dark:text-white ml-1 text-[13px] tabular-nums">
                      4.9/5
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums whitespace-nowrap">
                    Trusted by 12,000+ creators
                  </div>
                </div>
              </div>

              <div className="hidden sm:block h-8 w-px bg-slate-200/90 dark:bg-slate-800 shrink-0" aria-hidden="true" />

              <div className="flex items-center gap-3">
                <span className="h-8 w-8 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200/80 dark:border-emerald-500/25 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </span>
                <div className="text-left leading-tight">
                  <div className="text-[13px] font-bold text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                    Save ~$3,500/mo
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 whitespace-nowrap">
                    vs. hiring an agency
                  </div>
                </div>
              </div>
            </div>

            {/* Catchy Core Capability Highlights */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-5 max-w-xl">
              <button
                type="button"
                onClick={() =>
                  document
                    .querySelector("main > section:nth-of-type(2)")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" })
                }
                className="group flex items-center gap-2.5 p-3 rounded-xl bg-white/95 dark:bg-slate-900/80 border border-slate-200/85 dark:border-slate-800 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.06)] hover:-translate-y-0.5 hover:shadow-[0_12px_24px_-8px_rgba(90,84,249,0.2)] hover:border-[#5A54F9]/40 dark:hover:border-[#5A54F9]/50 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5A54F9] cursor-pointer text-left"
              >
                <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#5A54F9] to-[#4338CA] text-white shadow-sm shadow-[#5A54F9]/25 flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105">
                  <Layers className="w-4 h-4" />
                </span>
                <div className="min-w-0 leading-tight">
                  <div className="text-[13px] font-semibold text-slate-900 dark:text-white tracking-[-0.01em] whitespace-nowrap">
                    5+ Platforms
                  </div>
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5 whitespace-nowrap">
                    1-click cross-post
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() =>
                  document
                    .querySelector("main > section:nth-of-type(2)")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" })
                }
                className="group flex items-center gap-2.5 p-3 rounded-xl bg-white/95 dark:bg-slate-900/80 border border-slate-200/85 dark:border-slate-800 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.06)] hover:-translate-y-0.5 hover:shadow-[0_12px_24px_-8px_rgba(78,53,130,0.22)] hover:border-[#65499C]/40 dark:hover:border-[#8E76BD]/50 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5A54F9] cursor-pointer text-left"
              >
                <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#3B2667] via-[#4E3582] to-[#65499C] text-white shadow-sm shadow-[#4E3582]/25 flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105">
                  <Mic className="w-4 h-4" />
                </span>
                <div className="min-w-0 leading-tight">
                  <div className="text-[13px] font-semibold text-slate-900 dark:text-white tracking-[-0.01em] whitespace-nowrap">
                    Exact Voice
                  </div>
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5 whitespace-nowrap">
                    Zero AI clichés
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() =>
                  document
                    .querySelector("main > section:nth-of-type(2)")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" })
                }
                className="group flex items-center gap-2.5 p-3 rounded-xl bg-white/95 dark:bg-slate-900/80 border border-slate-200/85 dark:border-slate-800 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.06)] hover:-translate-y-0.5 hover:shadow-[0_12px_24px_-8px_rgba(16,185,129,0.2)] hover:border-emerald-500/40 dark:hover:border-emerald-500/50 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 cursor-pointer text-left"
              >
                <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-500/25 flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105">
                  <TrendingUp className="w-4 h-4" />
                </span>
                <div className="min-w-0 leading-tight">
                  <div className="text-[13px] font-semibold text-slate-900 dark:text-white tracking-[-0.01em] whitespace-nowrap">
                    Viral Hooks
                  </div>
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5 whitespace-nowrap">
                    Retention scored
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* RIGHT COLUMN: Vector Workflow Illustration */}
          <div className="lg:col-span-6 min-w-0 flex justify-center lg:justify-end">
            <HeroWorkflowIllustration />
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
