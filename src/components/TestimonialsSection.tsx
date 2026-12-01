import { Star, CheckCircle2, Youtube, Twitter, Linkedin, Instagram } from "lucide-react";

const testimonials = [
  {
    name: "Sarah Chen",
    handle: "@sarahchencreates",
    role: "YouTube Creator",
    followers: "540K Subscribers",
    metric: "Saved 8 hrs/video • 2x Views",
    quote: "I used to spend entire weekends writing and re-writing YouTube scripts. With BrandPilot, I get retention hooks and structured script outlines in 5 minutes. My video click-through rate doubled in our first month.",
    icon: Youtube,
    iconColor: "text-red-600",
    avatarBg: "bg-red-500 text-white",
    initials: "SC",
  },
  {
    name: "Marcus Williams",
    handle: "@marcustechai",
    role: "Founder & Creator",
    followers: "125K on X",
    metric: "+90K Followers in 4 Months",
    quote: "The Twitter thread generator is insane. It takes one bullet thought and turns it into a high-converting thread with hooks that stop the scroll. I went from spending 15 hours a week writing to just 30 minutes.",
    icon: Twitter,
    iconColor: "text-sky-500",
    avatarBg: "bg-blue-600 text-white",
    initials: "MW",
  },
  {
    name: "Priya Sharma",
    handle: "@priyasharma_b2b",
    role: "B2B Agency Founder",
    followers: "85K on LinkedIn",
    metric: "$28,000 in Inbound Deals",
    quote: "Most AI writes fluffy robotic garbage that ruins your reputation. BrandPilot actually sounds like me. I've signed multiple high-ticket consulting clients who found me directly from my viral LinkedIn posts.",
    icon: Linkedin,
    iconColor: "text-blue-600",
    avatarBg: "bg-emerald-600 text-white",
    initials: "PS",
  },
  {
    name: "Elena Rostova",
    handle: "@elenacreative",
    role: "Visual Brand Designer",
    followers: "310K on Instagram",
    metric: "Saved $3,000/mo on Copywriters",
    quote: "The carousel generator writes slide-by-slide copy with perfect hook pacing. We stopped paying freelance copywriters and our Instagram save rates are at an all-time high.",
    icon: Instagram,
    iconColor: "text-pink-600",
    avatarBg: "bg-purple-600 text-white",
    initials: "ER",
  },
];

const TestimonialsSection = () => {
  return (
    <section className="py-16 bg-gradient-to-r from-[#2D1B4E] via-[#170D2B] to-[#050608]">
      <div className="container mx-auto px-4 max-w-6xl">
        {/* LIGHT GRAY CONTAINER */}
        <div className="bg-[#ECEFF3] dark:bg-slate-900/60 rounded-3xl p-8 sm:p-12 border border-slate-200/90 dark:border-slate-800 shadow-xl">
          <div className="text-center mb-12 max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#5A54F9]/10 text-[#5A54F9] text-xs font-bold uppercase tracking-wider mb-4 border border-[#5A54F9]/20">
              <Star className="w-3.5 h-3.5 fill-current" />
              Real Creator Stories
            </div>
            <h2 className="font-heading font-extrabold text-3xl sm:text-4xl md:text-5xl mb-4 text-slate-900 dark:text-white tracking-tight">
              Real Creators. <span className="text-[#5A54F9]">Real Results.</span>
            </h2>
            <p className="text-slate-600 dark:text-slate-300 text-base sm:text-lg leading-relaxed">
              Here is what happens when you stop wasting hours guessing and start using an automated content system.
            </p>
          </div>

          {/* Testimonials 2x2 Grid */}
          <div className="grid md:grid-cols-2 gap-6">
            {testimonials.map((t) => {
              const IconComponent = t.icon;
              return (
                <div
                  key={t.name}
                  className="bg-white dark:bg-slate-950 rounded-2xl p-7 border border-slate-200 dark:border-slate-800 shadow-sm hover:border-[#5A54F9]/40 transition-all flex flex-col justify-between"
                >
                  <div>
                    {/* Stars & Metric Pill */}
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center text-amber-500">
                        {[...Array(5)].map((_, starI) => (
                          <Star key={starI} className="w-4 h-4 fill-current" />
                        ))}
                      </div>
                      <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-3 py-1 rounded-full">
                        {t.metric}
                      </span>
                    </div>

                    {/* Quote */}
                    <p className="text-sm sm:text-base text-slate-700 dark:text-slate-200 leading-relaxed mb-6 font-medium">
                      "{t.quote}"
                    </p>
                  </div>

                  {/* Creator Info */}
                  <div className="flex items-center justify-between pt-5 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full ${t.avatarBg} font-bold text-xs flex items-center justify-center shadow-sm`}>
                        {t.initials}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5 font-heading font-bold text-sm text-slate-900 dark:text-white">
                          <span>{t.name}</span>
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#5A54F9]" />
                        </div>
                        <div className="text-xs text-slate-500 font-medium">{t.role} • {t.followers}</div>
                      </div>
                    </div>

                    <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800">
                      <IconComponent className={`w-4 h-4 ${t.iconColor}`} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default TestimonialsSection;
