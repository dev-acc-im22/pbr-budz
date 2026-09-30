import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { 
  CheckCircle2, 
  Sparkles, 
  Zap, 
  Linkedin, 
  Instagram, 
  Twitter, 
  Youtube, 
  FileText, 
  Mic, 
  Repeat, 
  MessageSquare, 
  Layers, 
  HelpCircle, 
  ChevronDown, 
  ShieldCheck, 
  Clock, 
  ArrowRight,
  Pin,
  Bot
} from "lucide-react";

const Pricing = () => {
  const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">("annual");
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const handleSelectPlan = (tierName: string) => {
    if (!isAuthenticated) {
      navigate("/create-account");
      return;
    }

    if (tierName === "Pro Creator") {
      toast.info("You are already active on the Pro Creator plan!");
      navigate("/settings");
    } else if (tierName === "Agency / Team") {
      toast.success("Upgraded to Agency & Team plan! Invoices updated.");
      navigate("/settings");
    } else {
      toast.info("Starter plan active.");
    }
  };

  const appHighlights = [
    {
      name: "LinkedIn Assist",
      description: "Viral hooks, text expanders, article generator, and algorithm feed simulator.",
      icon: Linkedin,
      color: "text-blue-500",
      bgColor: "bg-blue-500/10 border-blue-500/20",
    },
    {
      name: "Instagram Assist",
      description: "Authentic gradient aesthetic, caption hooks, reel scripts, and hashtag clusters.",
      icon: Instagram,
      color: "text-pink-500",
      bgColor: "bg-pink-500/10 border-pink-500/20",
    },
    {
      name: "xAssist (Twitter)",
      description: "Thread builders, viral tweet remixer, character length check, and schedule slotting.",
      icon: Twitter,
      color: "text-sky-400",
      bgColor: "bg-sky-500/10 border-sky-500/20",
    },
    {
      name: "YouTube Assist",
      description: "CTR-optimized titles, video chapter timestamps, full video scripts, and community posts.",
      icon: Youtube,
      color: "text-red-500",
      bgColor: "bg-red-500/10 border-red-500/20",
    },
    {
      name: "Pinterest Assist",
      description: "Rich SEO descriptions, board keyword targeting, and image pin scheduling.",
      icon: Pin,
      color: "text-rose-500",
      bgColor: "bg-rose-500/10 border-rose-500/20",
    },
    {
      name: "Reddit Assist",
      description: "AMA structuring, high-karma case study templates, and anti-self-promotion rules.",
      icon: Bot,
      color: "text-orange-500",
      bgColor: "bg-orange-500/10 border-orange-500/20",
    },
  ];

  const faqs = [
    {
      q: "Can I switch between monthly and annual plans anytime?",
      a: "Yes! You can upgrade, downgrade, or switch billing cadences anytime from your Account Settings. Any unused prorated balance will automatically be credited to your account.",
    },
    {
      q: "Which social media channels can I connect?",
      a: "BrandPilot supports LinkedIn, Instagram, X (Twitter), YouTube, Pinterest, and Reddit. You can connect and manage multiple channels simultaneously in our unified calendar.",
    },
    {
      q: "What is the Smart Peak Window Scheduling feature?",
      a: "Smart Peak Window Scheduling analyzes your followers' activity patterns and platform algorithm dynamics to recommend the highest-engagement publishing windows for your content.",
    },
    {
      q: "Is there a free trial for Pro Creator?",
      a: "Yes! All new accounts get a 14-day free trial with full access to all 6 assist tools, the interactive scheduling calendar, and unlimited AI generations.",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 flex flex-col">
      <Navbar />

      <main className="flex-1 pt-28 pb-20 container mx-auto px-4 max-w-6xl">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 text-xs font-bold uppercase tracking-wider mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            Transparent Pricing Plans
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-4">
            Scale your audience across <span className="bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 bg-clip-text text-transparent">all 6 platforms</span>
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-zinc-400 leading-relaxed">
            One AI subscription to write, repurpose, schedule, and analyze content for LinkedIn, Instagram, X, YouTube, Pinterest, and Reddit.
          </p>

          {/* Billing Cadence Toggle */}
          <div className="flex items-center justify-center gap-3 mt-8">
            <span className={`text-xs font-semibold ${billingCycle === "monthly" ? "text-slate-900 dark:text-white" : "text-slate-500 dark:text-zinc-500"}`}>
              Monthly Billing
            </span>
            <button
              type="button"
              onClick={() => setBillingCycle(billingCycle === "monthly" ? "annual" : "monthly")}
              className="w-14 h-7 rounded-full bg-indigo-600 dark:bg-indigo-600 relative transition-colors focus:outline-none"
            >
              <div
                className={`w-5 h-5 rounded-full bg-white transition-transform absolute top-1 ${
                  billingCycle === "annual" ? "left-8" : "left-1"
                }`}
              />
            </button>
            <div className="flex items-center gap-1.5">
              <span className={`text-xs font-semibold ${billingCycle === "annual" ? "text-slate-900 dark:text-white" : "text-slate-500 dark:text-zinc-500"}`}>
                Annual Billing
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                Save 20%
              </span>
            </div>
          </div>
        </div>

        {/* Pricing Cards Grid */}
        <div className="grid md:grid-cols-3 gap-6 mb-20">
          {/* 1. Starter Tier */}
          <div className="bg-white dark:bg-zinc-900/60 rounded-3xl p-7 border border-slate-200 dark:border-white/10 flex flex-col justify-between shadow-xs">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Starter</h3>
                <span className="text-xs font-semibold text-slate-500 dark:text-zinc-400 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-white/5">
                  Free Forever
                </span>
              </div>
              <p className="text-slate-500 dark:text-zinc-400 text-xs mb-6">
                For aspiring creators exploring AI content generation and draft writing.
              </p>

              <div className="mb-6">
                <span className="text-4xl font-extrabold text-slate-900 dark:text-white">$0</span>
                <span className="text-slate-500 dark:text-zinc-400 text-xs ml-1">/ month</span>
              </div>

              <ul className="space-y-3 mb-8 text-xs text-slate-700 dark:text-zinc-300">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>15 AI generations per month</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>LinkedIn & X Assist draft access</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Standard content calendar view</span>
                </li>
                <li className="flex items-center gap-2.5 text-slate-400 dark:text-zinc-500">
                  <CheckCircle2 className="w-4 h-4 text-slate-300 dark:text-zinc-700 shrink-0" />
                  <span>Automated multi-channel scheduling</span>
                </li>
              </ul>
            </div>

            <button
              onClick={() => handleSelectPlan("Starter")}
              className="w-full py-3 rounded-xl border border-slate-300 dark:border-white/15 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-800 dark:text-zinc-200 font-bold text-xs transition-colors"
            >
              Get Started Free
            </button>
          </div>

          {/* 2. Pro Creator Tier (Highlighted) */}
          <div className="bg-gradient-to-b from-indigo-900/90 to-zinc-950 rounded-3xl p-7 border-2 border-indigo-500 text-white flex flex-col justify-between shadow-2xl shadow-indigo-500/20 relative">
            <div className="absolute -top-3 right-6">
              <span className="bg-indigo-600 text-white text-[10px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider shadow-md">
                Most Popular
              </span>
            </div>

            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <span>Pro Creator</span>
                  <Sparkles className="w-4 h-4 text-indigo-300" />
                </h3>
              </div>
              <p className="text-zinc-300 text-xs mb-6">
                Complete operating system for founders, marketers, and active creators.
              </p>

              <div className="mb-6">
                <span className="text-4xl font-extrabold text-white">
                  ${billingCycle === "annual" ? "23" : "29"}
                </span>
                <span className="text-zinc-400 text-xs ml-1">/ month</span>
                {billingCycle === "annual" && (
                  <span className="block text-[11px] text-indigo-300 mt-1">Billed annually ($276/yr)</span>
                )}
              </div>

              <ul className="space-y-3 mb-8 text-xs text-zinc-200">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span><strong>Unlimited</strong> AI content generations</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>All 6 Assist tools (LinkedIn, IG, X, YT, Pin, Reddit)</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Automated First-Comment sequencing</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Algorithm viral hook simulation</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Voice-to-Post & Carousel Maker studio</span>
                </li>
              </ul>
            </div>

            <button
              onClick={() => handleSelectPlan("Pro Creator")}
              className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-lg shadow-indigo-600/40 transition-all flex items-center justify-center gap-2"
            >
              <span>{isAuthenticated ? "Current Pro Plan" : "Start 14-Day Free Trial"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* 3. Agency & Team Tier */}
          <div className="bg-white dark:bg-zinc-900/60 rounded-3xl p-7 border border-slate-200 dark:border-white/10 flex flex-col justify-between shadow-xs">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Agency / Team</h3>
                <span className="text-xs font-semibold text-purple-600 dark:text-purple-400 px-2.5 py-0.5 rounded-full bg-purple-500/10 border border-purple-500/20">
                  Multi-Account
                </span>
              </div>
              <p className="text-slate-500 dark:text-zinc-400 text-xs mb-6">
                Designed for marketing agencies, content teams, and client management.
              </p>

              <div className="mb-6">
                <span className="text-4xl font-extrabold text-slate-900 dark:text-white">
                  ${billingCycle === "annual" ? "63" : "79"}
                </span>
                <span className="text-slate-500 dark:text-zinc-400 text-xs ml-1">/ month</span>
                {billingCycle === "annual" && (
                  <span className="block text-[11px] text-purple-500 dark:text-purple-400 mt-1">Billed annually ($756/yr)</span>
                )}
              </div>

              <ul className="space-y-3 mb-8 text-xs text-slate-700 dark:text-zinc-300">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Everything in Pro Creator</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Up to 10 brand workspaces & client profiles</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Multi-team member collaboration</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Dedicated priority AI API throughput</span>
                </li>
              </ul>
            </div>

            <button
              onClick={() => handleSelectPlan("Agency / Team")}
              className="w-full py-3 rounded-xl border border-slate-300 dark:border-white/15 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-800 dark:text-zinc-200 font-bold text-xs transition-colors"
            >
              Upgrade to Agency
            </button>
          </div>
        </div>

        {/* Feature Highlights Grid */}
        <div className="mb-20">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-2">
              Every channel optimized by purpose-built AI
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400">
              No cookie-cutter prompts. Each platform assist tool adheres strictly to genuine format nuances.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {appHighlights.map((app) => (
              <div
                key={app.name}
                className="p-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-zinc-900/50 flex flex-col justify-between"
              >
                <div>
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3.5 border ${app.bgColor}`}>
                    <app.icon className={`w-5 h-5 ${app.color}`} />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">{app.name}</h3>
                  <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
                    {app.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* FAQ Accordion */}
        <div className="max-w-3xl mx-auto mb-16">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Frequently Asked Questions</h2>
            <p className="text-xs text-slate-600 dark:text-zinc-400">
              Need more details? Here are answers to common questions about BrandPilot plans.
            </p>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, index) => {
              const isOpen = openFaq === index;
              return (
                <div
                  key={faq.q}
                  className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-zinc-900/50 overflow-hidden"
                >
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : index)}
                    className="w-full p-4 text-left flex items-center justify-between gap-4 text-xs font-bold text-slate-900 dark:text-white"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-500 dark:text-zinc-400 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-4 text-xs text-slate-600 dark:text-zinc-400 leading-relaxed border-t border-slate-100 dark:border-white/5 pt-3">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom CTA Banner */}
        <div className="rounded-3xl p-8 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white text-center relative overflow-hidden shadow-xl shadow-indigo-500/20">
          <h2 className="text-2xl sm:text-3xl font-extrabold mb-3">
            Ready to supercharge your multi-platform content?
          </h2>
          <p className="text-xs sm:text-sm text-indigo-100 max-w-xl mx-auto mb-6">
            Join founders and marketing teams scaling engagement across LinkedIn, Instagram, X, YouTube, Pinterest, and Reddit.
          </p>
          <div className="flex items-center justify-center gap-3">
            <Link
              to={isAuthenticated ? "/settings" : "/create-account"}
              className="px-6 py-3 rounded-xl bg-white text-zinc-950 font-bold text-xs hover:bg-zinc-100 shadow-md transition-all"
            >
              {isAuthenticated ? "Manage Your Settings" : "Get Started Now"}
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Pricing;
