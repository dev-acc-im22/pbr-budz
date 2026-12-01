import {
  Brain,
  Share2,
  Clock,
  Sparkles,
  TrendingUp,
  LayoutTemplate,
  Search,
} from "lucide-react";

const features = [
  {
    icon: Brain,
    title: "Your Exact Voice",
    description:
      "Trained on your past posts to match your tone, rhythm, and phrasing—never generic or robotic.",
    iconColor: "text-[#5A54F9]",
    iconBg: "bg-[#5A54F9]/10 border border-[#5A54F9]/20",
  },
  {
    icon: TrendingUp,
    title: "Viral Hook Predictor",
    description:
      "Score every headline and opening line before publishing so weak hooks never go live.",
    iconColor: "text-emerald-600",
    iconBg: "bg-emerald-50 border border-emerald-200/70",
  },
  {
    icon: Share2,
    title: "1-Click Repurposing",
    description:
      "Turn one video link, transcript, or note into X threads, LinkedIn posts, carousels, and Pins.",
    iconColor: "text-purple-600",
    iconBg: "bg-purple-50 border border-purple-200/70",
  },
  {
    icon: LayoutTemplate,
    title: "Carousel Slide Builder",
    description:
      "Generate swipeable LinkedIn and Instagram carousels complete with slide copy and CTAs.",
    iconColor: "text-pink-600",
    iconBg: "bg-pink-50 border border-pink-200/70",
  },
  {
    icon: Clock,
    title: "Best-Time Scheduling",
    description:
      "Queue posts directly to your calendar at the peak hours your audience is online.",
    iconColor: "text-amber-600",
    iconBg: "bg-amber-50 border border-amber-200/70",
  },
  {
    icon: Search,
    title: "Trend & Hook Explorer",
    description:
      "Spot rising topics in your niche and pull proven viral hook formats in seconds.",
    iconColor: "text-sky-600",
    iconBg: "bg-sky-50 border border-sky-200/70",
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

          <div className="relative z-10 text-center mb-12 max-w-2xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#5A54F9]/20 text-[#8b87fb] text-xs font-bold uppercase tracking-wider mb-4 border border-[#5A54F9]/30">
              <Sparkles className="w-3.5 h-3.5" />
              Creator Superpowers
            </div>
            <h2 className="font-heading font-extrabold text-3xl sm:text-4xl md:text-5xl mb-4 text-white tracking-tight">
              Everything You Need to{" "}
              <span className="text-[#8b87fb]">Dominate Social Media</span>
            </h2>
            <p className="text-slate-300 text-base sm:text-lg leading-relaxed">
              Simple, focused tools that help you write better content in a fraction of the time.
            </p>
          </div>

          {/* 6 Feature Grid (Refined, Airy Light-Mode Cards) */}
          <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <div
                key={i}
                className="bg-white text-slate-900 rounded-2xl p-7 sm:p-8 border border-slate-200/90 hover:border-[#5A54F9]/50 shadow-[0_14px_34px_-12px_rgba(0,0,0,0.45)] hover:-translate-y-0.5 transition-all duration-200"
              >
                <div
                  className={`w-11 h-11 rounded-xl ${f.iconBg} ${f.iconColor} flex items-center justify-center mb-5`}
                >
                  <f.icon className="w-5 h-5" />
                </div>

                <h3 className="font-heading font-bold text-[18px] text-slate-950 tracking-[-0.01em] mb-2.5">
                  {f.title}
                </h3>

                <p className="text-sm text-slate-600 leading-[1.6]">
                  {f.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
