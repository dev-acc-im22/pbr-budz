import { Link } from "react-router-dom";
import { 
  Youtube, 
  Twitter, 
  Linkedin, 
  Instagram, 
  Pin, 
  ArrowRight, 
  Sparkles, 
  TrendingUp, 
  Calendar,
  ChevronRight,
  Clock,
  DollarSign
} from "lucide-react";

const platforms = [
  {
    name: "YouTube Assist",
    path: "/youtube-assist",
    icon: Youtube,
    metric: "Save 6+ Hours / Video",
    tagline: "Get More Views & High Retention",
    description: "Write high-hook video scripts, title ideas that get clicks, and thumbnail concepts in minutes instead of spending whole weekends writing.",
    features: ["Hook & Script Generator in 60s", "Titles that get 3x higher CTR", "SEO tags & visual thumbnail ideas", "Estimated view prediction"],
    iconBg: "bg-red-600",
    iconColor: "text-white",
    cardBg: "bg-slate-900/90 border-slate-800 hover:border-red-500/50",
  },
  {
    name: "xAssist (Twitter)",
    path: "/x-assist",
    icon: Twitter,
    metric: "Save 5+ Hours / Week",
    tagline: "Write Viral Threads in 2 Minutes",
    description: "Turn simple bullet thoughts into viral 8-part threads and punchy single posts that get real likes, retweets, and new followers.",
    features: ["Instant viral thread writer", "Curiosity hooks that stop the scroll", "Auto-repurpose from YouTube or notes", "Thread formatting ready to post"],
    iconBg: "bg-white text-black",
    iconColor: "text-black",
    cardBg: "bg-slate-900/90 border-slate-800 hover:border-sky-400/50",
  },
  {
    name: "LinkedIn Assist",
    path: "/linkedin-assist",
    icon: Linkedin,
    metric: "Save $2,500/mo on Ghostwriters",
    tagline: "Attract Inbound Clients & High-Paying Deals",
    description: "Create thought-leadership posts and founder stories that position you as an industry expert without sounding like corporate jargon.",
    features: ["Client-winning B2B frameworks", "Engaging founder story structures", "First-line hooks that expand 'see more'", "Authentic executive tone"],
    iconBg: "bg-[#0A66C2]",
    iconColor: "text-white",
    cardBg: "bg-slate-900/90 border-slate-800 hover:border-blue-400/50",
  },
  {
    name: "Instagram Assist",
    path: "/instagram-assist",
    icon: Instagram,
    metric: "Save 4+ Hours / Week",
    tagline: "Swipe-Worthy Carousels & Reels Hooks",
    description: "Generate slide-by-slide carousel copy, Reels scripts with 3-second audio hooks, and high-converting captions with 1 click.",
    features: ["Complete 5 to 10 slide carousel copy", "Reels scripts that keep people watching", "Captions optimized for saves & shares", "High-intent hashtag lists"],
    iconBg: "bg-gradient-to-tr from-[#FFDC80] via-[#F56040] to-[#C13584]",
    iconColor: "text-white",
    cardBg: "bg-slate-900/90 border-slate-800 hover:border-pink-400/50",
  },
  {
    name: "Pinterest Assist",
    path: "/pinterest-assist",
    icon: Pin,
    metric: "Passive Traffic 24/7",
    tagline: "Drive Free Evergreen Clicks to Your Site",
    description: "Rank your products, articles, and offers on Pinterest search with rich keywords and title formats that drive buyer traffic.",
    features: ["High-search pin titles & hooks", "SEO descriptions that rank for months", "Categorized board ideas", "Direct website traffic funnels"],
    iconBg: "bg-[#E60023]",
    iconColor: "text-white",
    cardBg: "bg-slate-900/90 border-slate-800 hover:border-red-400/50",
  },
  {
    name: "Content Calendar & Matrix",
    path: "/tools/scheduling-calendar",
    icon: Calendar,
    metric: "Plan 30 Days in 1 Hour",
    tagline: "Turn 1 Idea Into 5 Platform Assets",
    description: "Schedule your posts, manage all channels in one drag-and-drop board, and never worry about what to post tomorrow.",
    features: ["1-click auto-repurposing across 5 apps", "Visual drag-and-drop schedule board", "Optimal posting time suggestions", "Unified queue so you never miss a day"],
    iconBg: "bg-gradient-to-tr from-amber-500 to-orange-600",
    iconColor: "text-white",
    cardBg: "bg-slate-900/90 border-slate-800 hover:border-orange-400/50",
  },
];

const PlatformCards = () => {
  return (
    <section className="py-16">
      <div className="container mx-auto px-4 max-w-6xl">
        {/* DARK CONTAINER TO CREATE DISTINCT SECTION SEPARATION */}
        <div className="bg-slate-950 text-white rounded-3xl p-8 sm:p-12 md:p-14 border border-slate-800 shadow-2xl relative overflow-hidden">
          {/* Subtle Ambient Radial Lighting inside dark box */}
          <div className="absolute top-0 right-1/4 w-[450px] h-[300px] bg-[#5A54F9]/20 blur-[130px] rounded-full pointer-events-none" />
          <div className="absolute bottom-0 left-1/4 w-[350px] h-[250px] bg-purple-600/15 blur-[120px] rounded-full pointer-events-none" />

          {/* Header */}
          <div className="relative z-10 text-center mb-12 max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#5A54F9]/20 text-[#8b87fb] text-xs font-bold uppercase tracking-wider mb-4 border border-[#5A54F9]/30">
              <Sparkles className="w-3.5 h-3.5" />
              All 5 Major Platforms Included
            </div>
            <h2 className="font-heading font-extrabold text-3xl sm:text-4xl md:text-5xl mb-4 text-white tracking-tight">
              One Tool. <span className="text-[#8b87fb]">Every Social Platform.</span>
            </h2>
            <p className="text-slate-300 text-base sm:text-lg leading-relaxed">
              No need to pay for 5 different apps or hire a $4,000/month agency. Get dedicated tools built specifically to help you grow on each platform.
            </p>
          </div>

          {/* 6 Platform Grid */}
          <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {platforms.map((p) => (
              <Link
                key={p.path}
                to={p.path}
                className={`group rounded-2xl p-6 sm:p-7 border ${p.cardBg} transition-all duration-200 hover:-translate-y-1 hover:shadow-xl flex flex-col justify-between`}
              >
                <div>
                  {/* Top Row: Icon & Metric */}
                  <div className="flex items-center justify-between mb-5">
                    <div className={`w-11 h-11 rounded-xl ${p.iconBg} flex items-center justify-center shadow-md`}>
                      <p.icon className={`h-5 w-5 ${p.iconColor}`} />
                    </div>
                    <span className="text-[11px] font-bold text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 rounded-full">
                      {p.metric}
                    </span>
                  </div>

                  {/* Title & Tagline */}
                  <h3 className="font-heading font-bold text-lg text-white mb-1 group-hover:text-[#8b87fb] transition-colors">
                    {p.name}
                  </h3>
                  <div className="text-xs font-semibold text-slate-300 mb-3">{p.tagline}</div>
                  <p className="text-xs sm:text-sm text-slate-400 mb-5 leading-relaxed">
                    {p.description}
                  </p>

                  {/* Features */}
                  <div className="space-y-2 mb-6 pt-4 border-t border-slate-800">
                    {p.features.map((f) => (
                      <div key={f} className="text-xs text-slate-300 flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#5A54F9] shrink-0" />
                        <span>{f}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Bottom CTA Link */}
                <div className="pt-2 flex items-center justify-between text-xs font-bold text-[#8b87fb] group-hover:text-white transition-colors">
                  <span>Open Studio</span>
                  <span className="w-6 h-6 rounded-full bg-[#5A54F9]/20 group-hover:bg-[#5A54F9] group-hover:text-white flex items-center justify-center transition-all">
                    <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default PlatformCards;
