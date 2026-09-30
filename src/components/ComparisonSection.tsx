import { Check, X, Sparkles, Zap, Info } from "lucide-react";

const features = [
  {
    name: "Trained for YouTube, X, LinkedIn, IG & Pinterest",
    description: "Generates content tailored to each platform's unique algorithm",
    brandpilot: true,
    chatgpt: false,
    hootsuite: false,
    agency: true,
  },
  {
    name: "Learns & Replicates Your Authentic Voice",
    description: "Sounds 100% like you instead of generic robotic paragraphs",
    brandpilot: true,
    chatgpt: false,
    hootsuite: false,
    agency: false,
  },
  {
    name: "Predicts Viral Score Before You Post",
    description: "Tells you if your hook is strong enough to get high retention",
    brandpilot: true,
    chatgpt: false,
    hootsuite: false,
    agency: false,
  },
  {
    name: "1-Click Repurposing to 5 Formats",
    description: "Turns 1 idea into scripts, threads, carousels, and pins instantly",
    brandpilot: true,
    chatgpt: false,
    hootsuite: false,
    agency: true,
  },
  {
    name: "Visual Carousel Slide Creator",
    description: "Builds high-save multi-slide PDF & image carousels",
    brandpilot: true,
    chatgpt: false,
    hootsuite: false,
    agency: true,
  },
  {
    name: "Direct Scheduling & Best-Hour Queue",
    description: "Posts when your audience is most active",
    brandpilot: true,
    chatgpt: false,
    hootsuite: true,
    agency: false,
  },
  {
    name: "Real Monthly Cost to Compete",
    description: "Actual monthly investment needed to match full capabilities",
    brandpilot: "$29 / mo",
    chatgpt: "$295+ / mo",
    hootsuite: "$99+ / mo",
    agency: "$4,500+ / mo",
    isCostRow: true,
  },
];

const ComparisonSection = () => {
  return (
    <section className="py-16">
      <div className="container mx-auto px-4 max-w-6xl">
        {/* DARK CONTAINER */}
        <div className="bg-slate-950 text-white rounded-3xl p-8 sm:p-12 md:p-14 border border-slate-800 shadow-2xl relative overflow-hidden">
          {/* Subtle Ambient Radial Lighting */}
          <div className="absolute top-0 right-1/3 w-[450px] h-[250px] bg-[#5A54F9]/20 blur-[130px] rounded-full pointer-events-none" />

          <div className="relative z-10 text-center mb-12 max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#5A54F9]/20 text-[#8b87fb] text-xs font-bold uppercase tracking-wider mb-4 border border-[#5A54F9]/30">
              <Sparkles className="w-3.5 h-3.5" />
              Direct Comparison
            </div>
            <h2 className="font-heading font-extrabold text-3xl sm:text-4xl md:text-5xl mb-4 text-white tracking-tight">
              Why Creators Choose <span className="text-[#8b87fb]">BrandPilot AI</span>
            </h2>
            <p className="text-slate-300 text-base sm:text-lg leading-relaxed">
              To match BrandPilot's built-in features with ChatGPT or Claude, you would need to buy 4-5 extra subscriptions and spend hours pasting between tabs.
            </p>
          </div>

          {/* Table Container */}
          <div className="relative z-10 rounded-2xl border border-slate-800 overflow-hidden bg-slate-900/90 shadow-xl mb-6">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-900">
                    <th className="py-5 px-6 font-heading font-bold text-xs sm:text-sm text-slate-300 w-[36%]">
                      Feature & Capability
                    </th>
                    <th className="py-5 px-5 font-heading font-extrabold text-xs sm:text-sm text-[#8b87fb] text-center bg-[#5A54F9]/20 border-x border-[#5A54F9]/30 w-[22%]">
                      <div className="flex items-center justify-center gap-1.5">
                        <Zap className="w-4 h-4 text-[#8b87fb]" />
                        BrandPilot AI
                      </div>
                    </th>
                    <th className="py-5 px-4 font-heading font-semibold text-xs text-slate-400 text-center w-[16%]">
                      <div>ChatGPT / Claude</div>
                      <div className="text-[10px] font-normal text-slate-400">(+ Needed Tool Stack)</div>
                    </th>
                    <th className="py-5 px-4 font-heading font-semibold text-xs text-slate-400 text-center w-[13%]">
                      Buffer / Hootsuite
                    </th>
                    <th className="py-5 px-4 font-heading font-semibold text-xs text-slate-400 text-center w-[13%]">
                      B2B Agency
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {features.map((item, idx) => {
                    if (item.isCostRow) {
                      return (
                        <tr key={item.name} className="border-t-2 border-[#5A54F9]/40 bg-slate-900">
                          <td className="py-5 px-6 font-heading font-bold text-sm text-white">
                            <div>{item.name}</div>
                            <div className="text-xs text-slate-400 font-normal">{item.description}</div>
                          </td>
                          <td className="py-5 px-5 text-center font-heading font-black text-base sm:text-xl text-[#8b87fb] bg-[#5A54F9]/25 border-x border-[#5A54F9]/30">
                            <div>{item.brandpilot}</div>
                            <div className="text-[10px] font-semibold text-emerald-400">All-in-one inclusive</div>
                          </td>
                          <td className="py-5 px-4 text-center bg-red-950/20">
                            <div className="font-heading font-black text-sm sm:text-base text-red-500">{item.chatgpt}</div>
                            <div className="text-[10px] text-red-400/90 font-medium">$20 AI + $275 in 4 tools</div>
                          </td>
                          <td className="py-5 px-4 text-center">
                            <div className="font-heading font-black text-sm sm:text-base text-red-500">{item.hootsuite}</div>
                            <div className="text-[10px] text-red-400/80 font-medium">Scheduler only</div>
                          </td>
                          <td className="py-5 px-4 text-center">
                            <div className="font-heading font-black text-sm sm:text-base text-red-500">{item.agency}</div>
                            <div className="text-[10px] text-red-400/80 font-medium">Monthly retainer</div>
                          </td>
                        </tr>
                      );
                    }

                    return (
                      <tr
                        key={item.name}
                        className={`border-b border-slate-800/80 hover:bg-slate-800/40 transition-colors ${
                          idx % 2 === 0 ? "bg-transparent" : "bg-slate-900/40"
                        }`}
                      >
                        <td className="py-4 px-6">
                          <div className="font-heading font-bold text-xs sm:text-sm text-white">{item.name}</div>
                          <div className="text-xs text-slate-400 mt-0.5">{item.description}</div>
                        </td>

                        {/* BrandPilot Column */}
                        <td className="py-4 px-5 text-center bg-[#5A54F9]/10 border-x border-[#5A54F9]/30">
                          <div className="w-7 h-7 rounded-full bg-[#5A54F9] text-white flex items-center justify-center mx-auto shadow-sm">
                            <Check className="h-4 w-4 stroke-[2.5]" />
                          </div>
                        </td>

                        {/* Generic AI + Stack */}
                        <td className="py-4 px-4 text-center">
                          {item.chatgpt ? (
                            <Check className="h-5 w-5 text-emerald-400 stroke-[2.5] mx-auto" />
                          ) : (
                            <X className="h-5 w-5 text-red-500 stroke-[2.5] mx-auto" />
                          )}
                        </td>

                        {/* Legacy Scheduler */}
                        <td className="py-4 px-4 text-center">
                          {item.hootsuite ? (
                            <Check className="h-5 w-5 text-emerald-400 stroke-[2.5] mx-auto" />
                          ) : (
                            <X className="h-5 w-5 text-red-500 stroke-[2.5] mx-auto" />
                          )}
                        </td>

                        {/* Agency */}
                        <td className="py-4 px-4 text-center">
                          {item.agency ? (
                            <Check className="h-5 w-5 text-emerald-400 stroke-[2.5] mx-auto" />
                          ) : (
                            <X className="h-5 w-5 text-red-500 stroke-[2.5] mx-auto" />
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Value Breakdown Explainer */}
          <div className="relative z-10 p-4 sm:p-5 rounded-2xl bg-slate-900/60 border border-slate-800 text-xs text-slate-300 flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-[#5A54F9]/20 text-[#8b87fb] flex items-center justify-center shrink-0">
              <Info className="w-4 h-4" />
            </div>
            <div className="leading-relaxed">
              <strong className="text-white font-semibold">How the $295+/mo cost is calculated:</strong> Using raw ChatGPT/Claude ($20) requires paying separately for YouTube SEO tools ($49/mo), Twitter/LinkedIn formatters ($65/mo), Carousel design software ($15/mo), and cross-network schedulers ($99/mo) — plus hours of manual work. BrandPilot gives you all of these in one unified $29/mo system.
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ComparisonSection;
