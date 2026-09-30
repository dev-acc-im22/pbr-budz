import { 
  Brain, 
  Share2, 
  Clock, 
  Sparkles, 
  Flame, 
  TrendingUp,
  LayoutTemplate,
  Layers,
  Search
} from "lucide-react";

const features = [
  {
    icon: Brain,
    title: "AI That Sounds Exactly Like You",
    badge: "Authentic Voice",
    description: "Paste in a few of your best posts. Our AI learns your writing rhythm, catchphrases, tone, and perspective so your audience never suspects an AI wrote it.",
    takeaway: "No generic robotic text • 100% authentic feel",
    iconColor: "text-[#8b87fb]",
    iconBg: "bg-[#5A54F9]/20",
  },
  {
    icon: TrendingUp,
    title: "Viral Hook Predictor",
    badge: "Stop Guessing",
    description: "Get an instant score on how likely your headline or opening line will stop people from scrolling. Fix weak hooks before you post.",
    takeaway: "3x higher click-through rates on videos and threads",
    iconColor: "text-emerald-400",
    iconBg: "bg-emerald-500/20",
  },
  {
    icon: Share2,
    title: "1-Click Multi-Platform Repurposing",
    badge: "Save 10+ Hours",
    description: "Drop in 1 YouTube video link, podcast transcript, or article idea. Instantly turn it into a Twitter thread, a LinkedIn post, an Instagram carousel, and a Pin.",
    takeaway: "1 master thought → 5 platform-ready posts",
    iconColor: "text-purple-400",
    iconBg: "bg-purple-500/20",
  },
  {
    icon: LayoutTemplate,
    title: "Slide Carousel Generator",
    badge: "No Design Skills Needed",
    description: "Generate beautiful, swipe-worthy visual carousels for LinkedIn and Instagram with ready-to-use slide copy, headlines, and call-to-actions.",
    takeaway: "Get 4x more saves and bookmark shares",
    iconColor: "text-pink-400",
    iconBg: "bg-pink-500/20",
  },
  {
    icon: Clock,
    title: "Best-Time Auto Scheduling",
    badge: "Maximum Reach",
    description: "Schedule your posts directly to the calendar. Our system tells you the exact prime hours when your specific followers are online and active.",
    takeaway: "Post at peak engagement windows automatically",
    iconColor: "text-amber-400",
    iconBg: "bg-amber-500/20",
  },
  {
    icon: Search,
    title: "Competitor & Trend Explorer",
    badge: "Never Run Out of Ideas",
    description: "Search any niche or industry topic to see what is trending right now. Get fresh hook ideas and viral frameworks proven to get attention.",
    takeaway: "100+ fresh content ideas generated in 60 seconds",
    iconColor: "text-sky-400",
    iconBg: "bg-sky-500/20",
  },
];

const FeaturesSection = () => {
  return (
    <section id="features" className="py-16">
      <div className="container mx-auto px-4 max-w-6xl">
        {/* DARK CONTAINER */}
        <div className="bg-slate-950 text-white rounded-3xl p-8 sm:p-12 md:p-14 border border-slate-800 shadow-2xl relative overflow-hidden">
          {/* Subtle Ambient Radial Lighting */}
          <div className="absolute top-1/4 left-1/3 w-[500px] h-[300px] bg-[#5A54F9]/20 blur-[140px] rounded-full pointer-events-none" />

          <div className="relative z-10 text-center mb-12 max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#5A54F9]/20 text-[#8b87fb] text-xs font-bold uppercase tracking-wider mb-4 border border-[#5A54F9]/30">
              <Sparkles className="w-3.5 h-3.5" />
              Creator Superpowers
            </div>
            <h2 className="font-heading font-extrabold text-3xl sm:text-4xl md:text-5xl mb-4 text-white tracking-tight">
              Everything You Need to <span className="text-[#8b87fb]">Dominate Social Media</span>
            </h2>
            <p className="text-slate-300 text-base sm:text-lg leading-relaxed">
              No complicated prompt engineering. Just simple, powerful tools that help you write better content in a fraction of the time.
            </p>
          </div>

          {/* 6 Feature Grid */}
          <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <div
                key={i}
                className="bg-slate-900/90 rounded-2xl p-6 sm:p-7 border border-slate-800 hover:border-slate-700 transition-all duration-200 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className={`w-11 h-11 rounded-xl ${f.iconBg} ${f.iconColor} flex items-center justify-center font-bold`}>
                      <f.icon className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-bold text-slate-300 bg-slate-800 border border-slate-700 px-2.5 py-1 rounded-full">
                      {f.badge}
                    </span>
                  </div>

                  <h3 className="font-heading font-bold text-lg text-white mb-2">
                    {f.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-400 mb-5 leading-relaxed">
                    {f.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-800 text-xs font-semibold text-[#8b87fb] flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>{f.takeaway}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
