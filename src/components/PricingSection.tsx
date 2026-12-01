import { useState } from "react";
import { Check, X, Sparkles, ArrowRight, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";

const PricingSection = () => {
  const [isAnnual, setIsAnnual] = useState(true);

  const plans = [
    {
      name: "Starter",
      badge: "Free Trial",
      price: isAnnual ? "$15" : "$19",
      period: "/month",
      billingNote: isAnnual ? "Billed annually ($180/yr)" : "Billed monthly",
      description: "For individuals just getting started who want to test the power of AI content creation.",
      features: [
        { text: "Connect 2 social platforms", included: true },
        { text: "50 AI generations per month", included: true },
        { text: "YouTube & Twitter (X) assistance", included: true },
        { text: "Basic viral hook scoring", included: true },
        { text: "Your authentic voice training", included: false },
        { text: "1-Click multi-platform repurposing", included: false },
      ],
      cta: "Start 14-Day Free Trial",
      highlighted: false,
      buttonClass: "bg-slate-800 hover:bg-slate-700 text-white border border-slate-700",
    },
    {
      name: "Creator Pro",
      badge: "Most Popular",
      price: isAnnual ? "$24" : "$29",
      period: "/month",
      billingNote: isAnnual ? "Billed annually ($288/yr)" : "Billed monthly",
      description: "For creators and founders who want to publish daily and grow their audience on autopilot.",
      features: [
        { text: "All 5 platforms (YouTube, X, LinkedIn, IG, Pinterest)", included: true },
        { text: "Unlimited AI scripts, threads & posts", included: true },
        { text: "Authentic Voice Cloner (sounds 100% like you)", included: true },
        { text: "1-Click 5-Platform Repurposing", included: true },
        { text: "Instagram & LinkedIn Carousel Maker", included: true },
        { text: "Direct Scheduling & Best-Hour Queue", included: true },
      ],
      cta: "Start 14-Day Free Trial",
      highlighted: true,
      buttonClass: "bg-[#5A54F9] hover:bg-[#4842e8] text-white shadow-lg shadow-[#5A54F9]/40",
    },
    {
      name: "Agency & Team",
      badge: "Multiple Brands",
      price: isAnnual ? "$64" : "$79",
      period: "/month",
      billingNote: isAnnual ? "Billed annually ($768/yr)" : "Billed monthly",
      description: "For marketing agencies, ghostwriters, and teams managing multiple creator brands.",
      features: [
        { text: "Manage up to 10 brand workspaces", included: true },
        { text: "Everything in Creator Pro included", included: true },
        { text: "Unlimited voice profiles per client", included: true },
        { text: "Team collaboration & multi-seat login", included: true },
        { text: "Client approval & review workflows", included: true },
        { text: "Priority 24/7 VIP creator support", included: true },
      ],
      cta: "Start 14-Day Free Trial",
      highlighted: false,
      buttonClass: "bg-slate-800 hover:bg-slate-700 text-white border border-slate-700",
    },
  ];

  return (
    <section className="py-16">
      <div className="container mx-auto px-4 max-w-6xl">
        {/* DARK CONTAINER */}
        <div className="bg-slate-950 text-white rounded-3xl p-8 sm:p-12 md:p-14 border border-slate-800 shadow-2xl relative overflow-hidden">
          {/* Subtle Glow */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-[#5A54F9]/15 blur-[140px] rounded-full pointer-events-none" />

          <div className="relative z-10 text-center mb-12 max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#5A54F9]/20 text-[#8b87fb] text-xs font-bold uppercase tracking-wider mb-4 border border-[#5A54F9]/30">
              <Sparkles className="w-3.5 h-3.5" />
              Simple, Honest Pricing
            </div>
            <h2 className="font-heading font-extrabold text-3xl sm:text-4xl md:text-5xl mb-4 text-white tracking-tight">
              One Subscription. <span className="text-[#8b87fb]">Endless Content.</span>
            </h2>
            <p className="text-slate-300 text-base sm:text-lg leading-relaxed mb-8">
              Save thousands of dollars every month compared to hiring copywriters or paying for 5 separate apps.
            </p>

            {/* Annual vs Monthly Toggle */}
            <div className="inline-flex items-center gap-3 p-1.5 rounded-2xl bg-slate-900 border border-slate-800 shadow-sm">
              <button
                onClick={() => setIsAnnual(false)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  !isAnnual
                    ? "bg-slate-800 text-white shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Monthly
              </button>
              <button
                onClick={() => setIsAnnual(true)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  isAnnual
                    ? "bg-[#5A54F9] text-white shadow-md shadow-[#5A54F9]/30"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <span>Yearly (Save 20%)</span>
              </button>
            </div>
          </div>

          {/* 3 Pricing Cards Grid */}
          <div className="relative z-10 grid md:grid-cols-3 gap-6 items-stretch mb-10">
            {plans.map((plan) => (
              <div
                key={plan.name}
                className={`rounded-2xl p-7 flex flex-col justify-between transition-all duration-200 relative ${
                  plan.highlighted
                    ? "bg-slate-900 border-2 border-[#5A54F9] shadow-2xl shadow-[#5A54F9]/20"
                    : "bg-slate-900/80 border border-slate-800 hover:border-slate-700"
                }`}
              >
                {plan.highlighted && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-[#5A54F9] text-white text-[11px] font-extrabold tracking-wide uppercase shadow-md flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    {plan.badge}
                  </div>
                )}

                <div>
                  <div className="flex justify-between items-center mb-2">
                    <h3 className="font-heading font-extrabold text-xl text-white">{plan.name}</h3>
                    {!plan.highlighted && (
                      <span className="text-[10px] font-bold text-slate-400 bg-slate-800 px-2.5 py-1 rounded-full">
                        {plan.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mb-6 leading-relaxed">{plan.description}</p>

                  {/* Price */}
                  <div className="mb-6 pb-6 border-b border-slate-800">
                    <div className="flex items-baseline gap-1">
                      <span className="font-heading font-black text-4xl sm:text-5xl text-white">{plan.price}</span>
                      <span className="text-slate-400 text-sm font-semibold">{plan.period}</span>
                    </div>
                    <div className="text-xs text-[#8b87fb] font-medium mt-1">{plan.billingNote}</div>
                  </div>

                  {/* Features */}
                  <ul className="space-y-3 mb-8">
                    {plan.features.map((f) => (
                      <li key={f.text} className="flex items-start gap-3 text-xs leading-snug">
                        {f.included ? (
                          <div className="w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                            <Check className="h-3 w-3 stroke-[3]" />
                          </div>
                        ) : (
                          <div className="w-4 h-4 rounded-full bg-slate-800 text-slate-500 flex items-center justify-center shrink-0 mt-0.5">
                            <X className="h-3 w-3" />
                          </div>
                        )}
                        <span className={f.included ? "text-slate-200 font-medium" : "text-slate-500"}>
                          {f.text}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Button */}
                <Link
                  to="/create-account"
                  className={`w-full py-3.5 rounded-xl font-bold text-xs text-center flex items-center justify-center gap-2 transition-all ${plan.buttonClass}`}
                >
                  <span>{plan.cta}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            ))}
          </div>

          {/* Guarantee */}
          <div className="relative z-10 text-center flex items-center justify-center gap-2 text-xs text-slate-400 font-medium">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>14-day free trial on all plans • No credit card required to test • Cancel anytime</span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PricingSection;
