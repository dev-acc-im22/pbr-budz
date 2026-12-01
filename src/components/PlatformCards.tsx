import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Calendar, CheckCircle2, Clock } from "lucide-react";

type PlatformId =
  | "youtube"
  | "x"
  | "linkedin"
  | "instagram"
  | "pinterest"
  | "calendar";

interface PlatformItem {
  id: PlatformId;
  shortName: string;
  name: string;
  path: string;
  logoSrc?: string;
  metric: string;
  headline: string;
  summary: string;
  highlights: string[];
  accentDot: string;
  previewBadge: string;
  previewTitle: string;
  previewSubtitle: string;
  previewBody: string[];
  previewFooterLeft: string;
  previewFooterRight: string;
}

const platforms: PlatformItem[] = [
  {
    id: "youtube",
    shortName: "YouTube",
    name: "YouTube Assist",
    path: "/youtube-assist",
    logoSrc: "/logos/youtube.svg",
    metric: "Save 6+ hrs / video",
    headline: "Scripts & titles built for clicks",
    summary:
      "Turn a rough topic into a high-retention opening hook, structured script, and clickable title variants in 60 seconds.",
    highlights: [
      "60-second hook & script builder",
      "High-CTR title & thumbnail concepts",
      "Search-ready SEO tags & chapters",
    ],
    accentDot: "bg-red-500",
    previewBadge: "Video Packaging",
    previewTitle: "Why 90% of Creators Burn Out Before Month 3",
    previewSubtitle: "0:00 – 0:15 Opening Hook",
    previewBody: [
      "\"Most creators don't quit from lack of ideas—they quit because writing five posts from scratch every night isn't sustainable.\"",
      "Thumbnail idea: Split screen — messy docs vs. 1-click weekly board.",
    ],
    previewFooterLeft: "Est. CTR: 9.4%",
    previewFooterRight: "Generated in 48s",
  },
  {
    id: "x",
    shortName: "X (Twitter)",
    name: "X Assist",
    path: "/x-assist",
    logoSrc: "/logos/x.svg",
    metric: "Save 5+ hrs / week",
    headline: "Turn quick notes into viral threads",
    summary:
      "Expand a single bullet thought or link into a punchy, scroll-stopping thread formatted and ready to publish.",
    highlights: [
      "Curiosity hooks that stop the scroll",
      "Multi-part thread flow & pacing",
      "1-click repurpose from any article or video",
    ],
    accentDot: "bg-slate-900",
    previewBadge: "Thread Preview",
    previewTitle: "1/ Stop writing content from a blank page.",
    previewSubtitle: "Connected 5-Part Thread",
    previewBody: [
      "2/ Last year I spent 14 hours a week formatting posts across platforms. Now one core idea feeds my entire week in 30 minutes.",
      "3/ Here is the exact 3-step system I use every Monday morning:",
    ],
    previewFooterLeft: "5 posts queued",
    previewFooterRight: "Thread format ready",
  },
  {
    id: "linkedin",
    shortName: "LinkedIn",
    name: "LinkedIn Assist",
    path: "/linkedin-assist",
    logoSrc: "/logos/linkedin.svg",
    metric: "Save $2,500/mo on writers",
    headline: "Founder authority without the fluff",
    summary:
      "Write story-driven B2B posts in your authentic voice that earn the \"see more\" click and spark qualified conversations.",
    highlights: [
      "First-line hooks built for expansion",
      "Proven founder & case-study structures",
      "Custom voice matching—zero corporate jargon",
    ],
    accentDot: "bg-[#0A66C2]",
    previewBadge: "Authority Post",
    previewTitle: "We cut our content hours by 75%—and doubled inbound.",
    previewSubtitle: "Founder Voice · B2B Framework",
    previewBody: [
      "Posting every day wasn't the bottleneck. Rewriting the same insight five different ways was.",
      "Here is how we turned one weekly briefing into five native channel assets... see more",
    ],
    previewFooterLeft: "Tone: Authentic Executive",
    previewFooterRight: "Peak slot: Tue 8:15 AM",
  },
  {
    id: "instagram",
    shortName: "Instagram",
    name: "Instagram Assist",
    path: "/instagram-assist",
    logoSrc: "/logos/instagram.svg",
    metric: "Save 4+ hrs / week",
    headline: "Swipe-worthy carousels & Reels",
    summary:
      "Generate slide-by-slide carousel copy, 3-second Reels hooks, and save-worthy captions tailored to your niche.",
    highlights: [
      "5 to 10 slide carousel copy layouts",
      "Retention-focused 3-second Reels hooks",
      "Captions & hashtags tuned for saves",
    ],
    accentDot: "bg-pink-500",
    previewBadge: "Carousel Outline",
    previewTitle: "Slide 01: The 30-Minute Content System",
    previewSubtitle: "7-Slide Visual Pack + Caption",
    previewBody: [
      "Slide 02: Start with one pillar idea—never a blank calendar.",
      "Slide 03: Adapt the hook for visual saves before writing captions.",
    ],
    previewFooterLeft: "7 slides drafted",
    previewFooterRight: "High save-intent tags",
  },
  {
    id: "pinterest",
    shortName: "Pinterest",
    name: "Pinterest Assist",
    path: "/pinterest-assist",
    logoSrc: "/logos/pinterest.svg",
    metric: "Evergreen traffic 24/7",
    headline: "Search-ranked pins that drive clicks",
    summary:
      "Package your articles, guides, and products with high-intent keywords and titles engineered to rank for months.",
    highlights: [
      "Search-volume pin titles & descriptions",
      "Organized board & topic pairing",
      "Built-in click-through CTAs to your site",
    ],
    accentDot: "bg-[#E60023]",
    previewBadge: "SEO Pin Card",
    previewTitle: "Weekly Content Batching Guide for Solo Creators",
    previewSubtitle: "High-Intent Search Packaging",
    previewBody: [
      "Description: Learn how to turn one core idea into a full week of social posts in 30 minutes without burnout.",
      "Target Keywords: Content Workflow · Creator Tools · Social Batching",
    ],
    previewFooterLeft: "Evergreen SEO match",
    previewFooterRight: "Direct link funnel",
  },
  {
    id: "calendar",
    shortName: "Calendar",
    name: "Content Calendar",
    path: "/tools/scheduling-calendar",
    metric: "Plan 30 days in 1 hr",
    headline: "One visual queue for every channel",
    summary:
      "Auto-repurpose any idea across all five channels and schedule your entire week at peak engagement times.",
    highlights: [
      "1-click cross-channel repurposing",
      "Visual drag-and-drop weekly board",
      "Best-time slot recommendations built in",
    ],
    accentDot: "bg-[#5A54F9]",
    previewBadge: "Weekly Matrix",
    previewTitle: "1 Topic → 5 Scheduled Channels",
    previewSubtitle: "Mon – Fri Peak Queue",
    previewBody: [
      "Mon 4:00 PM · YouTube Script  |  Tue 11:30 AM · X Thread",
      "Wed 8:15 AM · LinkedIn Post  |  Thu 6:00 PM · Instagram Carousel",
    ],
    previewFooterLeft: "5 channels synced",
    previewFooterRight: "Zero missed days",
  },
];

const PlatformCards = () => {
  const [activeId, setActiveId] = useState<PlatformId>("youtube");
  const active = platforms.find((p) => p.id === activeId) ?? platforms[0];

  return (
    <section className="py-16">
      <div className="container mx-auto px-4 max-w-6xl">
        {/* Elevated Outer Frame with Crisp Light/Dark Contrast Separation */}
        <div className="bg-[#0F1322] dark:bg-[#14192C] text-white rounded-3xl p-6 sm:p-10 lg:p-12 border border-slate-800 dark:border-slate-700/80 shadow-[0_24px_60px_-15px_rgba(15,23,42,0.35)] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.05),0_24px_60px_-15px_rgba(0,0,0,0.75)] relative overflow-hidden">
          {/* Subtle Ambient Glow */}
          <div className="absolute -top-28 left-1/2 -translate-x-1/2 w-[560px] h-[220px] bg-[#5A54F9]/18 blur-[110px] rounded-full pointer-events-none" />

          {/* Clean Section Header */}
          <div className="relative z-10 text-center max-w-3xl mx-auto mb-9">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A594F9] mb-3">
              5 Channels · One Unified Studio
            </p>
            <h2 className="font-heading font-extrabold text-3xl sm:text-4xl lg:text-[2.65rem] leading-[1.12] tracking-[-0.025em] text-white mb-3.5">
              One Tool.{" "}
              <span className="bg-gradient-to-r from-[#8b87fb] to-[#c4bcff] bg-clip-text text-transparent">
                Every Social Platform.
              </span>
            </h2>
            <p className="text-slate-300/90 text-sm sm:text-base leading-relaxed max-w-2xl mx-auto">
              Select a channel to see how BrandPilot writes, formats, and schedules content built for its algorithm.
            </p>
          </div>

          {/* Interactive 6-Channel Selector Tabs: Crisp White Active Tab vs Dark Inactive Tabs */}
          <div
            role="tablist"
            aria-label="Social platform studios"
            className="relative z-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 mb-7 p-1.5 rounded-2xl bg-[#090C16]/90 border border-slate-800/90"
          >
            {platforms.map((platform) => {
              const isSelected = platform.id === active.id;
              return (
                <button
                  key={platform.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveId(platform.id)}
                  className={`group flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border text-left transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5A54F9] ${
                    isSelected
                      ? "bg-white text-slate-950 border-white shadow-[0_10px_24px_-6px_rgba(255,255,255,0.28)]"
                      : "bg-slate-900/75 border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800/90 hover:border-slate-700"
                  }`}
                >
                  {platform.logoSrc ? (
                    <img
                      src={platform.logoSrc}
                      alt=""
                      aria-hidden="true"
                      className={`w-7 h-7 rounded-lg shrink-0 object-cover ${
                        isSelected ? "ring-1 ring-slate-200" : "ring-1 ring-white/15"
                      }`}
                    />
                  ) : (
                    <span className="w-7 h-7 rounded-lg bg-[#5A54F9] text-white flex items-center justify-center shrink-0">
                      <Calendar className="w-4 h-4" />
                    </span>
                  )}
                  <span className="text-[13px] font-semibold truncate">
                    {platform.shortName}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Focused Spotlight Split: Dark Editorial Studio Card (Left) + Crisp White Output Sheet (Right) */}
          <div
            role="tabpanel"
            aria-label={active.name}
            className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch"
          >
            {/* Left Panel: Dark Elevated Studio Details */}
            <div className="lg:col-span-6 rounded-2xl bg-[#181E34] border border-slate-700/70 p-6 sm:p-8 flex flex-col justify-between shadow-lg">
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-4 border-b border-slate-700/70 pb-4">
                  <div className="flex items-center gap-3">
                    {active.logoSrc ? (
                      <img
                        src={active.logoSrc}
                        alt={active.name}
                        className="w-10 h-10 rounded-xl ring-1 ring-white/20 shrink-0"
                      />
                    ) : (
                      <span className="w-10 h-10 rounded-xl bg-[#5A54F9] text-white flex items-center justify-center shrink-0">
                        <Calendar className="w-5 h-5" />
                      </span>
                    )}
                    <div>
                      <div className="text-sm font-bold text-white leading-tight">
                        {active.name}
                      </div>
                      <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 mt-0.5 tabular-nums">
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        <span>{active.metric}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="font-heading font-bold text-2xl sm:text-[1.7rem] text-white tracking-tight leading-snug mb-2.5">
                    {active.headline}
                  </h3>
                  <p className="text-sm sm:text-[15px] text-slate-300 leading-relaxed">
                    {active.summary}
                  </p>
                </div>

                <ul className="space-y-2.5 pt-1">
                  {active.highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-2.5 text-[13px] sm:text-sm text-slate-100"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#A594F9] shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-6 mt-6 border-t border-slate-700/60 flex flex-wrap items-center gap-4">
                <Link
                  to="/create-account"
                  className="group inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#5A54F9] hover:bg-[#4B45EB] text-white text-sm font-semibold shadow-[0_10px_24px_-8px_rgba(90,84,249,0.65)] hover:-translate-y-0.5 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A594F9]"
                >
                  <span>Open {active.shortName} Studio</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                </Link>
                <span className="text-xs text-slate-300/80">
                  Included in free 14-day trial
                </span>
              </div>
            </div>

            {/* Right Panel: Crisp Light Output Preview Sheet for Instant Contrast */}
            <div className="lg:col-span-6 rounded-2xl bg-white text-slate-900 border border-slate-200/90 p-6 sm:p-8 flex flex-col justify-between shadow-[0_20px_45px_-12px_rgba(0,0,0,0.45)]">
              <div>
                <div className="flex items-center justify-between gap-2 pb-4 mb-5 border-b border-slate-200">
                  <div className="flex items-center gap-2.5">
                    {active.logoSrc ? (
                      <img
                        src={active.logoSrc}
                        alt=""
                        aria-hidden="true"
                        className="w-6 h-6 rounded-md ring-1 ring-slate-200"
                      />
                    ) : (
                      <span className="w-6 h-6 rounded-md bg-[#5A54F9] text-white flex items-center justify-center">
                        <Calendar className="w-3.5 h-3.5" />
                      </span>
                    )}
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      {active.previewBadge}
                    </span>
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <span className={`w-2 h-2 rounded-full ${active.accentDot}`} />
                    <span>{active.previewSubtitle}</span>
                  </div>
                </div>

                <div className="text-base sm:text-[17px] font-bold text-slate-950 mb-4 leading-snug">
                  {active.previewTitle}
                </div>

                <div className="space-y-3 mb-6">
                  {active.previewBody.map((line) => (
                    <div
                      key={line}
                      className="rounded-xl bg-slate-50 border border-slate-200/90 px-4 py-3 text-xs sm:text-[13px] text-slate-700 leading-relaxed font-medium"
                    >
                      {line}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-4 border-t border-slate-200 text-slate-500">
                <span className="font-semibold text-emerald-700 tabular-nums">
                  {active.previewFooterLeft}
                </span>
                <span className="font-medium text-slate-500 tabular-nums">
                  {active.previewFooterRight}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PlatformCards;
