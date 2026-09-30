import { useState } from "react";
import { XCircle, CheckCircle2, Clock, DollarSign, Sparkles, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

const oldWay = [
  "Spending 4+ hours every day staring at a blank screen wondering what to write",
  "Paying $3,000 to $5,000/month to ghostwriters or marketing agencies",
  "Generic ChatGPT outputs that sound like a robot wrote them",
  "Zero idea if your hook will get views before you hit post",
  "Manually re-writing the same idea 5 different times for every platform",
  "Constant creator burnout and missing posting schedules",
];

const newWay = [
  "Write an entire week of high-converting content in under 30 minutes",
  "Save over $3,500/month on copywriters, designers, and tool subscriptions",
  "AI that trains on your exact writing voice so you sound 100% authentic",
  "Instant viral score predictor so you know your post will perform before posting",
  "1-click repurposing that turns 1 thought into 5 platform-native posts",
  "Post consistently every day without feeling overwhelmed or exhausted",
];

const OldVsNewSection = () => {
  const [postsPerWeek, setPostsPerWeek] = useState(8);

  // Time & Cost calculations
  const hoursSavedPerMonth = Math.round(postsPerWeek * 3.5 * 4.2);
  const dollarsSavedPerMonth = Math.round(hoursSavedPerMonth * 50);

  return (
    <section className="py-16">
      <div className="container mx-auto px-4 max-w-6xl">
        {/* LIGHT CONTAINER TO CREATE CLEAR SECTION SEPARATION */}
        <div className="bg-slate-50 dark:bg-slate-900/60 rounded-3xl p-8 sm:p-12 border border-slate-200 dark:border-slate-800 shadow-md">
          <div className="text-center mb-12 max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#5A54F9]/10 text-[#5A54F9] text-xs font-bold uppercase tracking-wider mb-4 border border-[#5A54F9]/20">
              <Sparkles className="w-3.5 h-3.5" />
              Why Creators Switch to BrandPilot
            </div>
            <h2 className="font-heading font-extrabold text-3xl sm:text-4xl md:text-5xl mb-4 text-slate-900 dark:text-white tracking-tight">
              Work Less. <span className="text-[#5A54F9]">Grow 10x Faster.</span>
            </h2>
            <p className="text-slate-600 dark:text-slate-300 text-base sm:text-lg leading-relaxed">
              See the direct difference between doing everything the hard, slow way versus using an automated personal branding system.
            </p>
          </div>

          {/* Side-by-Side Comparison */}
          <div className="grid md:grid-cols-2 gap-8 mb-12">
            {/* Old Way */}
            <div className="bg-white dark:bg-slate-950 rounded-2xl p-7 border border-red-200 dark:border-red-950/60 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-900/40 text-red-600 flex items-center justify-center font-bold">
                      <XCircle className="h-5 w-5 stroke-[2.5]" />
                    </div>
                    <div>
                      <h3 className="font-heading font-bold text-base sm:text-lg text-slate-900 dark:text-white">The Slow Traditional Way</h3>
                      <p className="text-xs text-red-500 font-medium">4+ hours per post • High burnout</p>
                    </div>
                  </div>
                </div>

                <ul className="space-y-3.5 mb-6">
                  {oldWay.map((item) => (
                    <li key={item} className="flex items-start gap-3 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-snug">
                      <XCircle className="h-4 w-4 text-red-500 stroke-[2.5] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-100 dark:border-red-900/50 text-center">
                <span className="text-xs font-bold text-red-600 dark:text-red-400">Result: Slow follower growth & wasted weekends</span>
              </div>
            </div>

            {/* New Way - BrandPilot */}
            <div className="bg-white dark:bg-slate-950 rounded-2xl p-7 border-2 border-[#5A54F9]/60 shadow-lg shadow-[#5A54F9]/10 flex flex-col justify-between relative overflow-hidden">
              <div>
                <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#5A54F9] text-white flex items-center justify-center font-bold shadow-md shadow-[#5A54F9]/30">
                      <CheckCircle2 className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-heading font-bold text-base sm:text-lg text-slate-900 dark:text-white">The BrandPilot Way</h3>
                      <p className="text-xs text-[#5A54F9] font-semibold">&lt; 3 mins per post • 10x output</p>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#5A54F9]/15 text-[#5A54F9]">
                    Recommended
                  </span>
                </div>

                <ul className="space-y-3.5 mb-6">
                  {newWay.map((item) => (
                    <li key={item} className="flex items-start gap-3 text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-snug font-medium">
                      <CheckCircle2 className="h-4 w-4 text-[#5A54F9] stroke-[2.5] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-3.5 rounded-xl bg-[#5A54F9]/10 border border-[#5A54F9]/30 text-center">
                <span className="text-xs font-bold text-[#5A54F9]">Result: Fast growth, strong personal authority, and freedom</span>
              </div>
            </div>
          </div>

          {/* Interactive Creator Time & Money Saved Calculator */}
          <div className="bg-white dark:bg-slate-950 rounded-2xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-md">
            <div className="flex flex-col md:flex-row items-center justify-between gap-8">
              <div className="w-full md:w-1/2 space-y-4">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5A54F9] bg-[#5A54F9]/10 px-3 py-1 rounded-full">
                  <Clock className="w-3.5 h-3.5" />
                  Your Estimated Savings
                </div>
                <h4 className="font-heading font-bold text-xl sm:text-2xl text-slate-900 dark:text-white">
                  How many posts do you plan to publish per week?
                </h4>
                <div>
                  <div className="flex justify-between items-center text-sm font-bold text-slate-800 dark:text-slate-200 mb-2">
                    <span>Weekly Post Goal:</span>
                    <span className="text-[#5A54F9] text-base font-black">{postsPerWeek} posts / week</span>
                  </div>
                  <input
                    type="range"
                    min="2"
                    max="30"
                    value={postsPerWeek}
                    onChange={(e) => setPostsPerWeek(parseInt(e.target.value))}
                    className="w-full accent-[#5A54F9] cursor-pointer h-2 bg-slate-200 dark:bg-slate-800 rounded-lg"
                  />
                  <div className="flex justify-between text-xs text-slate-500 mt-1.5 font-medium">
                    <span>2 posts/wk</span>
                    <span>15 posts/wk</span>
                    <span>30+ posts/wk</span>
                  </div>
                </div>
              </div>

              <div className="w-full md:w-1/2 grid grid-cols-2 gap-4">
                <div className="bg-slate-50 dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 text-center">
                  <div className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Time Saved</div>
                  <div className="text-3xl sm:text-4xl font-heading font-black text-[#5A54F9] mb-1">
                    {hoursSavedPerMonth} <span className="text-base font-normal">hrs</span>
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium">Saved every month</div>
                </div>

                <div className="bg-slate-50 dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 text-center">
                  <div className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Money Saved</div>
                  <div className="text-3xl sm:text-4xl font-heading font-black text-emerald-600 dark:text-emerald-400 mb-1">
                    ${dollarsSavedPerMonth.toLocaleString()}
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium">vs hiring ghostwriters</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default OldVsNewSection;
