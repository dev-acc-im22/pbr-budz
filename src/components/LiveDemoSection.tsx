import React, { useState } from "react";
import { 
  Sparkles, 
  ArrowRight, 
  Youtube, 
  Linkedin,
  Instagram,
  Twitter,
  PenTool, 
  Video, 
  Image as ImageIcon, 
  BarChart3, 
  MessageSquare, 
  Repeat, 
  Clock, 
  Lightbulb, 
  FileText, 
  Hash, 
  Copy, 
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  Search,
  Layers,
  Link as LinkIcon,
  ChevronDown,
  BookOpen,
  Zap,
  Target,
  Grid3X3,
  List,
  RefreshCw,
  Play,
  Activity,
  TrendingUp,
  MessageCircle,
  Flame,
  User
} from "lucide-react";
import { Link } from "react-router-dom";

// Custom SVG Icons for Pinterest and Reddit
const PinterestIcon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 0C5.373 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387-.116-.957-.22-2.42.044-3.461l1.21-5.157s-.308-.617-.308-1.528c0-1.43.83-2.497 1.864-2.497.878 0 1.302.66 1.302 1.452 0 .886-.564 2.212-.855 3.438-.243 1.026.516 1.862 1.53 1.862 1.836 0 3.247-1.935 3.247-4.726 0-2.468-1.775-4.195-4.31-4.195-2.936 0-4.656 2.202-4.656 4.475 0 .885.34 1.836.765 2.35.084.102.096.193.07.295-.078.322-.255 1.026-.29 1.17-.045.18-.15.215-.345.13-1.285-.56-2.09-2.31-2.09-3.725 0-3.025 2.195-5.805 6.325-5.805 3.32 0 5.905 2.365 5.905 5.515 0 3.29-2.075 5.935-4.955 5.935-.97 0-1.885-.505-2.195-1.105l-.6 2.285c-.215.825-.79 1.865-1.175 2.495 1.015.31 2.085.48 3.195.48 6.627 0 12-5.373 12-12S18.627 0 12 0z" />
  </svg>
);

const RedditIcon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.56 12 8 12.56 8 13.25c0 .69.56 1.25 1.25 1.25.69 0 1.25-.56 1.25-1.25 0-.69-.56-1.25-1.25-1.25zm5.5 0c-.69 0-1.25.56-1.25 1.25 0 .69.56 1.25 1.25 1.25.69 0 1.25-.56 1.25-1.25 0-.69-.56-1.25-1.25-1.25zm-5.465 3.99a.34.34 0 0 0-.256.495c.583.94 1.666 1.515 2.971 1.515 1.305 0 2.388-.575 2.97-1.515a.34.34 0 0 0-.584-.35c-.456.735-1.353 1.185-2.386 1.185-1.033 0-1.93-.45-2.386-1.185a.336.336 0 0 0-.329-.145z" />
  </svg>
);

type PlatformId = "youtube" | "linkedin" | "instagram" | "twitter" | "pinterest" | "reddit";

interface PlatformConfig {
  id: PlatformId;
  name: string;
  badge: string;
  toolUrl: string;
  pathString: string;
  accentColor: string;
  activeBg: string;
  activeBorder: string;
  activeText: string;
  tagColor: string;
  icon: React.ComponentType<{ className?: string }>;
}

const PLATFORMS: PlatformConfig[] = [
  {
    id: "youtube",
    name: "YouTube Assist",
    badge: "YouTube",
    toolUrl: "/youtube-assist",
    pathString: "brandpilot.ai / tools / youtube-assist",
    accentColor: "#E52E2E",
    activeBg: "bg-red-500/10 dark:bg-red-500/20",
    activeBorder: "border-red-500",
    activeText: "text-red-600 dark:text-red-400",
    tagColor: "bg-red-500",
    icon: Youtube,
  },
  {
    id: "linkedin",
    name: "LinkedIn Assist",
    badge: "LinkedIn",
    toolUrl: "/linkedin-assist",
    pathString: "brandpilot.ai / tools / linkedin-assist",
    accentColor: "#0A66C2",
    activeBg: "bg-blue-600/10 dark:bg-blue-600/20",
    activeBorder: "border-[#0A66C2]",
    activeText: "text-[#0A66C2] dark:text-blue-400",
    tagColor: "bg-[#0A66C2]",
    icon: Linkedin,
  },
  {
    id: "instagram",
    name: "Insta Assist",
    badge: "Instagram",
    toolUrl: "/instagram-assist",
    pathString: "brandpilot.ai / tools / instagram-assist",
    accentColor: "#E1306C",
    activeBg: "bg-pink-500/10 dark:bg-pink-500/20",
    activeBorder: "border-pink-500",
    activeText: "text-pink-600 dark:text-pink-400",
    tagColor: "bg-[#E1306C]",
    icon: Instagram,
  },
  {
    id: "twitter",
    name: "xAssist",
    badge: "X (Twitter)",
    toolUrl: "/x-assist",
    pathString: "brandpilot.ai / tools / x-assist",
    accentColor: "#1D9BF0",
    activeBg: "bg-sky-500/10 dark:bg-sky-500/20",
    activeBorder: "border-sky-500",
    activeText: "text-sky-600 dark:text-sky-400",
    tagColor: "bg-[#1D9BF0]",
    icon: Twitter,
  },
  {
    id: "pinterest",
    name: "Pinterest Assist",
    badge: "Pinterest",
    toolUrl: "/pinterest-assist",
    pathString: "brandpilot.ai / tools / pinterest-assist",
    accentColor: "#BD081C",
    activeBg: "bg-red-700/10 dark:bg-red-700/20",
    activeBorder: "border-[#BD081C]",
    activeText: "text-[#BD081C] dark:text-red-400",
    tagColor: "bg-[#BD081C]",
    icon: PinterestIcon,
  },
  {
    id: "reddit",
    name: "Reddit Assist",
    badge: "Reddit",
    toolUrl: "/reddit-assist",
    pathString: "brandpilot.ai / tools / reddit-assist",
    accentColor: "#FF4500",
    activeBg: "bg-orange-500/10 dark:bg-orange-500/20",
    activeBorder: "border-[#FF4500]",
    activeText: "text-[#FF4500] dark:text-orange-400",
    tagColor: "bg-[#FF4500]",
    icon: RedditIcon,
  },
];

const LiveDemoSection: React.FC = () => {
  const [activePlatform, setActivePlatform] = useState<PlatformId>("youtube");

  const currentConfig = PLATFORMS.find((p) => p.id === activePlatform) || PLATFORMS[0];

  return (
    <section id="interactive-demo" className="py-16 md:py-24 relative overflow-hidden">
      <div className="container mx-auto px-4 max-w-6xl">
        {/* Section Header */}
        <div className="text-center mb-8 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-red-500/10 text-red-600 dark:text-red-400 text-xs font-bold uppercase tracking-wider mb-4 border border-red-500/20">
            <Sparkles className="w-3.5 h-3.5 text-red-500" />
            Product UI Preview
          </div>
          <h2 className="font-heading font-extrabold text-3xl sm:text-4xl md:text-5xl mb-4 tracking-tight text-foreground">
            See how <span className="text-[#E52E2E]">BrandPilot</span> looks in action
          </h2>
          <p className="text-muted-foreground text-base sm:text-lg leading-relaxed">
            <strong className="font-bold text-black dark:text-white">Switch between our specialized assist tools below to explore each platform's dedicated workspace.</strong>
          </p>
        </div>

        {/* PLATFORM TOGGLE STRIP */}
        <div className="mb-6 flex items-center justify-center">
          <div className="p-1.5 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto max-w-full shadow-inner scrollbar-none">
            {PLATFORMS.map((platform) => {
              const IconComp = platform.icon;
              const isActive = activePlatform === platform.id;
              return (
                <button
                  key={platform.id}
                  onClick={() => setActivePlatform(platform.id)}
                  className={`flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all shrink-0 select-none ${
                    isActive
                      ? "bg-white dark:bg-slate-800 shadow-md border border-slate-200/80 dark:border-slate-700 " + platform.activeText
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-slate-800/60"
                  }`}
                  aria-pressed={isActive}
                >
                  <IconComp className="w-4 h-4 shrink-0" />
                  <span className="whitespace-nowrap">{platform.name}</span>
                  {isActive && (
                    <span 
                      className="w-1.5 h-1.5 rounded-full" 
                      style={{ backgroundColor: platform.accentColor }} 
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* STATIC APPLICATION SCREENSHOT FRAME */}
        <div className="rounded-3xl border-2 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl shadow-slate-900/10 overflow-hidden transition-all">
          {/* Top Window Header Bar */}
          <div className="bg-slate-100 dark:bg-slate-950 px-4 sm:px-6 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-red-400" />
              <div className="w-3 h-3 rounded-full bg-amber-400" />
              <div className="w-3 h-3 rounded-full bg-emerald-400" />
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 ml-2 font-mono hidden sm:inline">
                {currentConfig.pathString}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                Light Mode Interface
              </span>
              <Link 
                to={currentConfig.toolUrl} 
                className="hidden sm:inline-flex items-center gap-1 text-xs font-bold hover:underline"
                style={{ color: currentConfig.accentColor }}
              >
                Launch App
                <ExternalLink className="w-3 h-3" />
              </Link>
            </div>
          </div>

          {/* SCREEN CONTENT SWITCHER */}
          <div className="transition-opacity duration-200 select-none">
            {activePlatform === "youtube" && <YouTubeMockup />}
            {activePlatform === "linkedin" && <LinkedInMockup />}
            {activePlatform === "instagram" && <InstagramMockup />}
            {activePlatform === "twitter" && <TwitterMockup />}
            {activePlatform === "pinterest" && <PinterestMockup />}
            {activePlatform === "reddit" && <RedditMockup />}
          </div>

          {/* Bottom Action Footer Bar */}
          <div className="bg-slate-50 dark:bg-slate-950 p-4 sm:p-5 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Full AI studio access with direct calendar scheduling, hook optimizer, and auto-publishing.</span>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <Link
                to={currentConfig.toolUrl}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-white text-xs font-bold shadow-md transition-all"
                style={{ backgroundColor: currentConfig.accentColor }}
              >
                <span>Try {currentConfig.name} Live</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

/* ─────────────────────────────────────────────────────────────
   1. YOUTUBE ASSIST MOCKUP (IMAGE #4)
────────────────────────────────────────────────────────────── */
const YouTubeMockup: React.FC = () => {
  return (
    <div className="flex flex-col lg:flex-row bg-[#F8FAFC] text-slate-900 min-h-[580px]">
      {/* Left Sidebar */}
      <aside className="w-full lg:w-72 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 p-5 sm:p-6 flex flex-col justify-between shrink-0">
        <div>
          <div className="flex items-center gap-2.5 font-heading font-extrabold text-lg sm:text-xl text-slate-900 mb-6 sm:mb-8">
            <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center text-white shadow-sm shrink-0">
              <Youtube className="w-5 h-5 fill-current" />
            </div>
            <span>YouTube Assist</span>
          </div>

          <nav className="space-y-1.5">
            <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-[#E52E2E] text-white font-bold text-sm shadow-sm">
              <Lightbulb className="w-4 h-4 shrink-0" />
              <span className="truncate">Title & Tag Generator</span>
            </div>

            {[
              { label: "Script Writer", icon: PenTool },
              { label: "Shorts Script", icon: Video },
              { label: "Thumbnail Ideas", icon: ImageIcon },
              { label: "Analytics Dashboard", icon: BarChart3 },
              { label: "Sponsorship Pitch", icon: MessageSquare },
              { label: "Community Posts", icon: Repeat },
              { label: "Video Chapters", icon: Clock },
            ].map((item) => {
              const IconComp = item.icon;
              return (
                <div
                  key={item.label}
                  className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-slate-600 font-medium text-sm hover:bg-slate-50 transition-colors"
                >
                  <IconComp className="w-4 h-4 shrink-0 text-slate-400" />
                  <span className="truncate">{item.label}</span>
                </div>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Right Main Screen */}
      <main className="flex-1 p-4 sm:p-6 md:p-8 space-y-6 overflow-x-hidden bg-[#F8FAFC]">
        {/* Step 1 Card */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-7 shadow-xs">
          <div className="bg-[#FFF1F0] border border-[#FFDCD6] p-3.5 sm:p-4 rounded-xl mb-3.5 flex items-center gap-3">
            <span className="bg-[#FF4D33] text-white px-2.5 py-1 rounded-md text-[11px] font-black uppercase tracking-wider shadow-2xs">
              STEP 1
            </span>
            <div className="flex items-center gap-2 font-bold text-slate-900 text-sm sm:text-base">
              <Lightbulb className="w-4 h-4 text-[#FF4D33] shrink-0" />
              <span>What is this Youtube Video topic about?</span>
            </div>
          </div>

          <p className="text-slate-500 text-xs sm:text-sm mb-4 leading-relaxed">
            Enter your video topic. Our AI will generate highly clickable, SEO-optimized title variations and relevant tags to help your video rank.
          </p>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs sm:text-sm text-slate-700 shadow-2xs flex items-center">
              <span className="text-slate-700 font-medium">
                e.g., Personal Finance, Tech Reviews, Productivity...
              </span>
            </div>
            <button 
              type="button" 
              className="bg-[#F38B82] hover:bg-[#EE7B71] text-white px-6 py-3 rounded-xl font-bold text-sm shadow-sm flex items-center justify-center gap-2 shrink-0 transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              <span>Generate</span>
            </button>
          </div>
        </div>

        {/* 2-Column Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs flex flex-col justify-between">
            <div>
              <h3 className="font-bold text-sm sm:text-base text-slate-900 mb-4 flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#E52E2E]" />
                <span>Title Variations</span>
              </h3>

              <div className="space-y-2.5">
                {[
                  "I Tried the '2-Hour Workday' for 30 Days",
                  "Why 99% of Productivity Apps are Useless",
                  "The Only Notion Setup You'll Ever Need",
                  "How I Read 100 Books a Year (Without Speed Reading)",
                  "Stop Wasting Time on To-Do Lists (Do This Instead)",
                ].map((title, i) => (
                  <div
                    key={i}
                    className="p-3.5 rounded-xl bg-white border border-slate-200/90 text-xs sm:text-sm font-medium text-slate-800 shadow-2xs hover:border-slate-300 transition-colors flex items-center justify-between gap-2"
                  >
                    <span className="line-clamp-2">{title}</span>
                    <span className="text-[10px] font-bold text-slate-400 shrink-0">#{i + 1}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs flex flex-col justify-between">
            <div>
              <h3 className="font-bold text-sm sm:text-base text-slate-900 mb-4 flex items-center gap-2">
                <Hash className="w-4 h-4 text-[#E52E2E]" />
                <span>SEO Tags</span>
              </h3>

              <div className="flex flex-wrap gap-2">
                {[
                  "#productivity",
                  "#time management",
                  "#notion",
                  "#2 hour workday",
                  "#work less",
                  "#focus",
                  "#deep work",
                  "#reading habits",
                ].map((tag) => (
                  <span
                    key={tag}
                    className="px-3.5 py-1.5 bg-[#EEF2F6] text-slate-700 text-xs font-semibold rounded-full border border-slate-200/60 shadow-2xs"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-slate-100">
              <button
                type="button"
                className="w-full bg-[#F1F5F9] hover:bg-slate-200 text-slate-700 text-xs font-bold py-3 rounded-xl border border-slate-200 flex items-center justify-center gap-2 transition-colors shadow-2xs"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy All Tags</span>
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────
   2. LINKEDIN ASSIST MOCKUP (IMAGE #1)
────────────────────────────────────────────────────────────── */
const LinkedInMockup: React.FC = () => {
  return (
    <div className="flex flex-col lg:flex-row bg-[#F8FAFC] text-slate-900 min-h-[580px]">
      {/* Left Sidebar */}
      <aside className="w-full lg:w-72 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 p-5 sm:p-6 flex flex-col justify-between shrink-0">
        <div>
          <div className="flex items-center gap-2 font-heading font-extrabold text-lg sm:text-xl text-slate-900 mb-6 sm:mb-8">
            <span className="text-[#0A66C2] font-black tracking-tight">Linked</span>
            <span className="bg-[#0A66C2] text-white px-1.5 py-0.5 rounded font-black text-sm tracking-tight">in</span>
            <span className="ml-1 text-slate-900">Assist</span>
          </div>

          <nav className="space-y-1.5">
            <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-[#0A66C2] text-white font-bold text-sm shadow-md">
              <PenTool className="w-4 h-4 shrink-0" />
              <span className="truncate">AI Writer</span>
            </div>

            {[
              { label: "Your LinkedIn Profile", icon: User },
              { label: "AI Remixer", icon: RefreshCw },
              { label: "Turn into Post", icon: Sparkles },
              { label: "Content Repurposing", icon: Repeat },
              { label: "Carousel Generator", icon: Grid3X3 },
              { label: "LinkedIn Poll Generator", icon: List },
              { label: "Algorithm Simulator", icon: Target },
              { label: "Smart Scheduler", icon: Calendar },
            ].map((item) => {
              const IconComp = item.icon;
              return (
                <div
                  key={item.label}
                  className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-slate-600 font-medium text-sm hover:bg-slate-50 transition-colors"
                >
                  <IconComp className="w-4 h-4 shrink-0 text-slate-400" />
                  <span className="truncate">{item.label}</span>
                </div>
              );
            })}
          </nav>
        </div>

        <div className="mt-8 space-y-3">
          {/* User Profile Card */}
          <div className="p-3.5 rounded-2xl border border-slate-200 bg-white flex items-center gap-3 shadow-2xs">
            <img
              src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80"
              alt="Alex Vance"
              className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-slate-900 truncate">Alex Vance</span>
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span>
              </div>
              <p className="text-[11px] text-slate-500 truncate">Personal Profile</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Right Main Screen - Thick Rounded Blue Border Container */}
      <main className="flex-1 p-4 sm:p-6 md:p-8 bg-[#F8FAFC]">
        <div className="rounded-[2.2rem] border-[4px] border-[#0A66C2] bg-white p-6 sm:p-10 shadow-sm max-w-4xl mx-auto">
          <div className="flex items-center gap-3 mb-2">
            <PenTool className="w-6 h-6 text-[#0A66C2]" />
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">AI Post Writer</h2>
          </div>
          <p className="text-slate-500 text-xs sm:text-sm mb-8">
            Generate professional, engaging LinkedIn posts from scratch. Enter a topic to get started.
          </p>

          <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3 w-full sm:w-auto flex-1 text-slate-400 text-xs sm:text-sm">
              <MessageSquare className="w-4 h-4 shrink-0 text-slate-400" />
              <span className="text-slate-500">What professional topic do you want to post about?</span>
            </div>
            <button
              type="button"
              className="w-full sm:w-auto bg-[#6BA5D8] hover:bg-[#5896cb] text-white px-6 py-3 rounded-xl font-bold text-xs sm:text-sm shadow-sm flex items-center justify-center gap-2 shrink-0 transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              <span>Generate Ideas</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────
   3. INSTAGRAM ASSIST MOCKUP (IMAGE #2)
────────────────────────────────────────────────────────────── */
const InstagramMockup: React.FC = () => {
  return (
    <div className="flex flex-col lg:flex-row bg-[#F8FAFC] text-slate-900 min-h-[580px]">
      {/* Left Sidebar */}
      <aside className="w-full lg:w-72 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 p-5 sm:p-6 flex flex-col justify-between shrink-0">
        <div>
          <div className="flex items-center gap-2.5 font-heading font-extrabold text-lg sm:text-xl text-slate-900 mb-6 sm:mb-8">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#FFDC80] via-[#E1306C] to-[#C13584] flex items-center justify-center text-white shadow-sm shrink-0">
              <Instagram className="w-5 h-5" />
            </div>
            <span>Insta Assist</span>
          </div>

          <nav className="space-y-1.5">
            <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-[#D82D7E] text-white font-bold text-sm shadow-md">
              <PenTool className="w-4 h-4 shrink-0" />
              <span className="truncate">AI Caption Writer</span>
            </div>

            {[
              { label: "Reels Script Gen", icon: Video },
              { label: "Carousel Builder", icon: ImageIcon },
              { label: "Story Architect", icon: Play },
              { label: "Content Pillars", icon: BarChart3 },
              { label: "DM Automation", icon: MessageSquare },
              { label: "Audio Vibe Matcher", icon: Sparkles },
              { label: "Competitor Analysis", icon: Activity },
              { label: "IG SEO & Hashtags", icon: TrendingUp },
              { label: "Threads Assist", icon: MessageCircle },
              { label: "Algorithm Simulator", icon: Target },
              { label: "Smart Scheduler", icon: Calendar },
            ].map((item) => {
              const IconComp = item.icon;
              return (
                <div
                  key={item.label}
                  className="flex items-center gap-3 px-4 py-2 rounded-xl text-slate-600 font-medium text-xs sm:text-sm hover:bg-slate-50 transition-colors"
                >
                  <IconComp className="w-4 h-4 shrink-0 text-slate-400" />
                  <span className="truncate">{item.label}</span>
                </div>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Right Main Screen */}
      <main className="flex-1 p-4 sm:p-6 md:p-8 space-y-6 overflow-x-hidden bg-[#F8FAFC]">
        {/* STEP 1 Card */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-7 shadow-xs">
          <div className="bg-[#FFF0F5] border border-[#FFD9E8] p-3.5 sm:p-4 rounded-xl mb-3.5 flex items-center gap-3">
            <span className="bg-[#D82D7E] text-white px-2.5 py-1 rounded-md text-[11px] font-black uppercase tracking-wider shadow-2xs">
              STEP 1
            </span>
            <div className="flex items-center gap-2 font-bold text-slate-900 text-sm sm:text-base">
              <PenTool className="w-4 h-4 text-[#D82D7E] shrink-0" />
              <span>AI Caption Writer & Remixer</span>
            </div>
          </div>

          <p className="text-slate-500 text-xs sm:text-sm mb-4 leading-relaxed">
            Generate engaging Instagram captions with the right hashtags. Enter a topic to get started.
          </p>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs sm:text-sm text-slate-700 shadow-2xs flex items-center">
              <span className="text-slate-400">What is your post or reel about?</span>
            </div>
            <button 
              type="button" 
              className="bg-[#F38B82] hover:bg-[#ee7b71] text-white px-6 py-3 rounded-xl font-bold text-sm shadow-sm flex items-center justify-center gap-2 shrink-0 transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              <span>Generate</span>
            </button>
          </div>
        </div>

        {/* STEP 2 Card */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-7 shadow-xs">
          <div className="bg-[#FFF0F5] border border-[#FFD9E8] p-3.5 sm:p-4 rounded-xl mb-4 flex items-center gap-3">
            <span className="bg-[#D82D7E] text-white px-2.5 py-1 rounded-md text-[11px] font-black uppercase tracking-wider shadow-2xs">
              STEP 2
            </span>
            <div className="flex items-center gap-2 font-bold text-slate-900 text-sm sm:text-base">
              <Repeat className="w-4 h-4 text-[#D82D7E] shrink-0" />
              <span>Editor & Remixer</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mb-4">
            {["Short & Punchy", "Story Mode", "Funny / Relatable"].map((style) => (
              <span
                key={style}
                className="px-3 py-1 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 text-xs font-semibold"
              >
                {style}
              </span>
            ))}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 min-h-[140px] text-xs sm:text-sm text-slate-400 mb-4">
            Paste a draft here to rewrite, or edit a generated caption...
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-end gap-3">
            <button
              type="button"
              className="w-full sm:w-auto bg-[#F38B82] text-white px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-sm flex items-center justify-center gap-2"
            >
              <Calendar className="w-4 h-4" />
              <span>Schedule in Calendar</span>
            </button>
            <button
              type="button"
              className="w-full sm:w-auto bg-slate-100 hover:bg-slate-200 text-slate-700 px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2"
            >
              <Copy className="w-4 h-4" />
              <span>Copy Caption</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────
   4. X / TWITTER ASSIST MOCKUP (IMAGE #3)
────────────────────────────────────────────────────────────── */
const TwitterMockup: React.FC = () => {
  return (
    <div className="flex flex-col lg:flex-row bg-[#F8FAFC] text-slate-900 min-h-[580px]">
      {/* Left Sidebar */}
      <aside className="w-full lg:w-72 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 p-5 sm:p-6 flex flex-col justify-between shrink-0">
        <div>
          <div className="flex items-center gap-2.5 font-heading font-extrabold text-lg sm:text-xl text-slate-900 mb-6 sm:mb-8">
            <div className="w-8 h-8 rounded-lg bg-sky-500 flex items-center justify-center text-white shadow-sm shrink-0">
              <Twitter className="w-5 h-5 fill-current" />
            </div>
            <span>xAssist</span>
          </div>

          <nav className="space-y-1.5">
            <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-[#0F1419] text-white font-bold text-sm shadow-md">
              <PenTool className="w-4 h-4 shrink-0" />
              <span className="truncate">AI Writer & Remixer</span>
            </div>

            {[
              { label: "Algorithm Simulator", icon: Target },
              { label: "Viral Thread Generator", icon: List },
              { label: "Profile Optimizer", icon: User },
              { label: "Strategic Replies", icon: MessageSquare },
              { label: "Repurpose to Thread", icon: FileText },
              { label: "Smart Scheduler", icon: Calendar },
            ].map((item) => {
              const IconComp = item.icon;
              return (
                <div
                  key={item.label}
                  className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-slate-600 font-medium text-sm hover:bg-slate-50 transition-colors"
                >
                  <IconComp className="w-4 h-4 shrink-0 text-slate-400" />
                  <span className="truncate">{item.label}</span>
                </div>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Right Main Screen */}
      <main className="flex-1 p-4 sm:p-6 md:p-8 space-y-6 overflow-x-hidden bg-[#F8FAFC]">
        {/* STEP 1 Card */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-7 shadow-xs">
          <div className="bg-[#EFF8FF] border border-[#D0EAFF] p-3.5 sm:p-4 rounded-xl mb-3.5 flex items-center gap-3">
            <span className="bg-[#1D9BF0] text-white px-2.5 py-1 rounded-md text-[11px] font-black uppercase tracking-wider shadow-2xs">
              STEP 1
            </span>
            <div className="flex items-center gap-2 font-bold text-slate-900 text-sm sm:text-base">
              <PenTool className="w-4 h-4 text-[#1D9BF0] shrink-0" />
              <span>AI Tweet Writer & Remixer</span>
            </div>
          </div>

          <p className="text-slate-500 text-xs sm:text-sm mb-4 leading-relaxed">
            Chat your way to banger tweets. Enter a topic to generate ideas, or paste a draft to rewrite it in different styles.
          </p>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs sm:text-sm text-slate-700 shadow-2xs flex items-center">
              <span className="text-slate-400">What do you want to tweet about?</span>
            </div>
            <button 
              type="button" 
              className="bg-[#1D9BF0] hover:bg-[#1a8cd8] text-white px-6 py-3 rounded-xl font-bold text-sm shadow-sm flex items-center justify-center gap-2 shrink-0 transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              <span>Generate</span>
            </button>
          </div>
        </div>

        {/* STEP 2 Card */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-7 shadow-xs">
          <div className="bg-[#EFF8FF] border border-[#D0EAFF] p-3.5 sm:p-4 rounded-xl mb-4 flex items-center gap-3">
            <span className="bg-[#1D9BF0] text-white px-2.5 py-1 rounded-md text-[11px] font-black uppercase tracking-wider shadow-2xs">
              STEP 2
            </span>
            <div className="flex items-center gap-2 font-bold text-slate-900 text-sm sm:text-base">
              <Repeat className="w-4 h-4 text-[#1D9BF0] shrink-0" />
              <span>Editor & Remixer</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mb-4">
            {["Make it Bold", "Make it Funny", "Professional"].map((style) => (
              <span
                key={style}
                className="px-3 py-1 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 text-xs font-semibold"
              >
                {style}
              </span>
            ))}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 min-h-[140px] text-xs sm:text-sm text-slate-400 mb-4">
            Paste a draft here to rewrite, or edit a generated tweet...
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-end gap-3">
            <button
              type="button"
              className="w-full sm:w-auto bg-[#1D9BF0] hover:bg-[#1a8cd8] text-white px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-sm flex items-center justify-center gap-2"
            >
              <Calendar className="w-4 h-4" />
              <span>Schedule in Calendar</span>
            </button>
            <button
              type="button"
              className="w-full sm:w-auto bg-slate-100 hover:bg-slate-200 text-slate-700 px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2"
            >
              <Copy className="w-4 h-4" />
              <span>Copy Tweet</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────
   5. PINTEREST ASSIST MOCKUP (IMAGE #5)
────────────────────────────────────────────────────────────── */
const PinterestMockup: React.FC = () => {
  return (
    <div className="flex flex-col lg:flex-row bg-[#F8FAFC] text-slate-900 min-h-[580px]">
      {/* Left Sidebar */}
      <aside className="w-full lg:w-72 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 p-5 sm:p-6 flex flex-col justify-between shrink-0">
        <div>
          <div className="flex items-center gap-2.5 font-heading font-extrabold text-lg sm:text-xl text-slate-900 mb-6 sm:mb-8">
            <div className="w-8 h-8 rounded-full bg-[#E60023] flex items-center justify-center text-white shadow-sm shrink-0">
              <PinterestIcon className="w-5 h-5 text-white" />
            </div>
            <span>Pinterest Assist</span>
          </div>

          <nav className="space-y-1.5">
            <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-[#BD081C] text-white font-bold text-sm shadow-md">
              <ImageIcon className="w-4 h-4 shrink-0" />
              <span className="truncate">Blog to Pin Generator</span>
            </div>

            {[
              { label: "Pin SEO Optimizer", icon: Search },
              { label: "Board Strategy", icon: Layers },
              { label: "Idea Pin Storyboard", icon: FileText },
              { label: "Smart Scheduler", icon: Calendar },
            ].map((item) => {
              const IconComp = item.icon;
              return (
                <div
                  key={item.label}
                  className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-slate-600 font-medium text-sm hover:bg-slate-50 transition-colors"
                >
                  <IconComp className="w-4 h-4 shrink-0 text-slate-400" />
                  <span className="truncate">{item.label}</span>
                </div>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Right Main Screen - 2 Columns */}
      <main className="flex-1 p-4 sm:p-6 md:p-8 bg-[#F8FAFC]">
        <div className="mb-6">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Blog to Pin Generator</h2>
          <p className="text-slate-500 text-xs sm:text-sm">
            Turn any blog post URL into a high-converting Pinterest pin instantly.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          {/* Left Form Card */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                Blog Post URL
              </label>
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5 bg-white shadow-2xs text-xs sm:text-sm">
                <LinkIcon className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="text-slate-600 font-mono">https://yourblog.com/post</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                Pin Dimensions
              </label>
              <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 bg-white shadow-2xs text-xs sm:text-sm text-slate-700">
                <span>Standard Pin (1000x1500)</span>
                <ChevronDown className="w-4 h-4 text-slate-400" />
              </div>
            </div>

            <button
              type="button"
              className="w-full bg-[#F38B82] hover:bg-[#ee7b71] text-white py-3 rounded-xl font-bold text-xs sm:text-sm shadow-sm flex items-center justify-center gap-2 transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              <span>Generate Pin</span>
            </button>
          </div>

          {/* Right Preview Card */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs min-h-[320px] flex flex-col">
            <h3 className="font-bold text-sm text-slate-900 mb-4">Preview</h3>
            <div className="flex-1 rounded-xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center p-8 text-center bg-slate-50/50">
              <div className="w-14 h-14 rounded-2xl bg-white shadow-2xs border border-slate-200 flex items-center justify-center text-slate-300 mb-3">
                <ImageIcon className="w-7 h-7" />
              </div>
              <p className="text-xs text-slate-500 font-medium">
                Your generated pin will appear here.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────
   6. REDDIT ASSIST STUDIO MOCKUP (IMAGE #6)
────────────────────────────────────────────────────────────── */
const RedditMockup: React.FC = () => {
  return (
    <div className="bg-[#F8FAFC] text-slate-900 min-h-[580px] p-4 sm:p-6 md:p-8 space-y-6">
      {/* Top Banner Header */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#FF4500] flex items-center justify-center text-white shadow-sm shrink-0">
            <RedditIcon className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">Reddit Assist Studio</h2>
              <span className="px-2.5 py-0.5 rounded-full bg-orange-100 text-[#FF4500] text-[11px] font-bold">
                High-Karma AI
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Generate authentic, community-loved Reddit posts, case studies, and AMAs without triggering self-promo filters.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600 shrink-0">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Anti-Spam Filter Guard Active</span>
        </div>
      </div>

      {/* 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Post Configuration (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
              <Sparkles className="w-4 h-4 text-[#FF4500]" />
              <span>Post Configuration</span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Target Subreddit
              </label>
              <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 bg-white shadow-2xs text-xs font-medium text-slate-700">
                <span>r/Entrepreneur (High Authority / Case Studies)</span>
                <ChevronDown className="w-4 h-4 text-slate-400" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                Post Archetype
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  className="px-3 py-2 rounded-xl border-2 border-[#FF4500] bg-orange-50/50 text-[#FF4500] text-xs font-bold flex items-center gap-1.5 shadow-2xs"
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>Case Study</span>
                </button>
                <button
                  type="button"
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-medium flex items-center gap-1.5 hover:bg-slate-50"
                >
                  <BookOpen className="w-3.5 h-3.5 text-slate-400" />
                  <span>Value Guide</span>
                </button>
                <button
                  type="button"
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-medium flex items-center gap-1.5 hover:bg-slate-50"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-slate-400" />
                  <span>Ask Me Anything</span>
                </button>
                <button
                  type="button"
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-medium flex items-center gap-1.5 hover:bg-slate-50"
                >
                  <Zap className="w-3.5 h-3.5 text-slate-400" />
                  <span>Contrarian Truth</span>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Topic / Key Insights / Business Lesson
              </label>
              <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-400 min-h-[90px]">
                e.g. How we solved our customer retention issues and grew organic referrals by 300%...
              </div>
            </div>

            <button
              type="button"
              className="w-full bg-[#FF4500] hover:bg-[#e03d00] text-white py-3 rounded-xl font-bold text-xs sm:text-sm shadow-sm flex items-center justify-center gap-2 transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              <span>Generate High-Karma Post</span>
            </button>
          </div>

          {/* Tip Callout */}
          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
            <div className="flex items-center gap-2 font-bold text-xs text-amber-900 mb-1">
              <Flame className="w-3.5 h-3.5 text-amber-600" />
              <span>Reddit Rule #1: Provide 95% Pure Value</span>
            </div>
            <p className="text-[11px] text-amber-800 leading-relaxed">
              Redditors downvote overt promotional links. BrandPilot constructs posts that demonstrate authentic expertise, building trust before prompting subtle resource requests in the comments.
            </p>
          </div>
        </div>

        {/* Right Column: Generated Output (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-4">
          {/* Header Action Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <span className="font-bold text-xs sm:text-sm text-slate-900">r/Entrepreneur</span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                96% High Karma Probability
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                className="bg-[#FF4500] text-white px-3.5 py-1.5 rounded-xl font-bold text-xs shadow-2xs flex items-center gap-1.5"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Schedule in Calendar</span>
              </button>
              <button
                type="button"
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-xl font-semibold text-xs flex items-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Markdown</span>
              </button>
            </div>
          </div>

          {/* Reddit Post Title Card */}
          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
              Reddit Post Title
            </span>
            <h3 className="font-bold text-sm text-slate-900 leading-snug">
              How we scaled to $48k/mo with zero ad spend (The unvarnished failure post-mortem & exact playbook)
            </h3>
          </div>

          {/* Post Content (Markdown Ready) */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 text-xs sm:text-[13px] text-slate-700 leading-relaxed max-h-[380px] overflow-y-auto">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
              Post Content (Markdown Ready)
            </span>
            <p>Hey r/Entrepreneur,</p>
            <p>
              9 months ago, our team was burning $6k/month on Facebook and Google ads with a negative ROAS. We were 60 days from running out of runway.
            </p>
            <p>
              Instead of doubling down on paid acquisition, we made one radical pivot: turning our internal knowledge into hyper-actionable, transparent distribution systems across 5 channels.
            </p>
            <p className="font-medium text-slate-900">
              Here is the exact framework we used (including everything that went wrong):
            </p>
            <div className="space-y-1">
              <h4 className="font-bold text-slate-900 text-xs sm:text-sm">### 1. The 'Anti-Pitch' Positioning</h4>
              <p className="text-slate-600 text-xs">
                Nobody on Reddit or X wants a generic pitch. We started sharing raw data, uncensored metrics, and real customer teardowns. Inbound leads 5x'd within 30 days.
              </p>
            </div>
            <div className="space-y-1">
              <h4 className="font-bold text-slate-900 text-xs sm:text-sm">### 2. High-Retention Content Syndication</h4>
              <p className="text-slate-600 text-xs">
                Instead of writing 10 different mediocre posts every week, we created 1 deep-dive breakdown every Monday and repurposed the core thesis across multiple native formats.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LiveDemoSection;
