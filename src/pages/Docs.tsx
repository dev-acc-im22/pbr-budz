import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  Calendar,
  Clock,
  Zap,
  CheckCircle2,
  ChevronRight,
  Sparkles,
  MessageSquare,
  ArrowRight,
  BookOpen,
  Share2,
  ExternalLink,
  Layers,
  Send,
  HelpCircle,
  Copy,
  Check,
  Search,
  Sliders,
  AlertCircle,
  ShieldCheck,
  Compass,
} from "lucide-react";
import { toast } from "sonner";

interface Section {
  id: string;
  title: string;
  badge?: string;
}

const sections: Section[] = [
  { id: "overview", title: "Overview & Architecture" },
  { id: "step-1-setup", title: "1. Profile & Channel Setup" },
  { id: "step-2-compose", title: "2. Composing & Formatting" },
  { id: "step-3-schedule", title: "3. Calendar Scheduling" },
  { id: "step-4-dispatch", title: "4. Automated Publishing Engine" },
  { id: "best-practices", title: "Timing & Algorithmic Tips" },
  { id: "faq", title: "Frequently Asked Questions" },
];

export default function Docs() {
  const [activeSection, setActiveSection] = useState("overview");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const handleScroll = () => {
      const scrollPosition = window.scrollY + 160;
      for (const section of sections) {
        const el = document.getElementById(section.id);
        if (el) {
          const top = el.offsetTop;
          const height = el.offsetHeight;
          if (scrollPosition >= top && scrollPosition < top + height) {
            setActiveSection(section.id);
            break;
          }
        }
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      const yOffset = -90;
      const y = el.getBoundingClientRect().top + window.pageYOffset + yOffset;
      window.scrollTo({ top: y, behavior: "smooth" });
      setActiveSection(id);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(id);
    toast.success("Copied snippet to clipboard");
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col selection:bg-[#5A54F9]/20 selection:text-[#5A54F9]">
      <Navbar />

      {/* Docs Header / Hero Banner */}
      <div className="pt-28 pb-12 px-4 border-b border-border/60 bg-linear-to-b from-secondary/40 to-background relative overflow-hidden">
        <div className="container mx-auto max-w-6xl">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground mb-4">
            <Link to="/" className="hover:text-foreground transition-colors">Home</Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-foreground">Docs</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#5A54F9] font-bold">Content Scheduling Guide</span>
          </div>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3 max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#5A54F9]/10 border border-[#5A54F9]/20 text-[#5A54F9] text-xs font-bold">
                <BookOpen className="w-3.5 h-3.5" />
                <span>BrandPilot AI Official Guide</span>
                <span className="text-muted-foreground">•</span>
                <span>5 Min Read</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-heading font-black tracking-tight text-foreground leading-[1.15]">
                How to Schedule & Automate Content in BrandPilot AI
              </h1>
              <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
                Learn how to build a high-frequency personal brand workflow: write platform-native hooks, drag-and-drop posts onto peak engagement slots, and let the 24/7 background publishing engine deliver directly to LinkedIn.
              </p>
            </div>

            {/* Quick Action Button to Open Calendar */}
            <div className="shrink-0 flex flex-wrap gap-2.5">
              <Link
                to="/tools/scheduling-calendar"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#5A54F9] hover:bg-[#4a44f0] text-white font-bold text-xs sm:text-sm shadow-md shadow-[#5A54F9]/25 hover:shadow-lg transition-all"
              >
                <Calendar className="w-4 h-4" />
                <span>Open Content Calendar</span>
              </Link>
              <Link
                to="/linkedin-assist"
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-secondary hover:bg-secondary/80 border border-border text-foreground font-semibold text-xs sm:text-sm transition-all"
              >
                <Sparkles className="w-4 h-4 text-blue-500" />
                <span>LinkedIn Assist</span>
              </Link>
            </div>
          </div>

          {/* Quick Key Takeaway Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-8 pt-6 border-t border-border/50 text-xs">
            <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-background border border-border/60">
              <Clock className="w-4 h-4 text-emerald-500 shrink-0" />
              <div>
                <span className="font-bold block text-foreground">60s Background Cron</span>
                <span className="text-muted-foreground text-[11px]">Server-side automation</span>
              </div>
            </div>
            <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-background border border-border/60">
              <Clock className="w-4 h-4 text-blue-500 shrink-0" />
              <div>
                <span className="font-bold block text-foreground">Peak Window Optimization</span>
                <span className="text-muted-foreground text-[11px]">Maximize algorithmic reach</span>
              </div>
            </div>
            <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-background border border-border/60">
              <Zap className="w-4 h-4 text-amber-500 shrink-0" />
              <div>
                <span className="font-bold block text-foreground">Live + Sandbox Mode</span>
                <span className="text-muted-foreground text-[11px]">Zero-risk test staging</span>
              </div>
            </div>
            <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-background border border-border/60">
              <ShieldCheck className="w-4 h-4 text-indigo-500 shrink-0" />
              <div>
                <span className="font-bold block text-foreground">Cloud Sync & Persistence</span>
                <span className="text-muted-foreground text-[11px]">Cross-device schedule</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Layout */}
      <div className="container mx-auto max-w-6xl px-4 py-10 flex-1">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Left Sticky Table of Contents Sidebar */}
          <aside className="lg:col-span-4 xl:col-span-3">
            <div className="sticky top-24 space-y-4">
              <div className="p-4 rounded-2xl bg-card border border-border/70 shadow-xs">
                <div className="flex items-center justify-between mb-3 pb-2 border-b border-border/50">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5 text-[#5A54F9]" /> Table of Contents
                  </span>
                </div>

                <nav className="space-y-1">
                  {sections.map((section) => {
                    const isActive = activeSection === section.id;
                    return (
                      <button
                        key={section.id}
                        onClick={() => scrollTo(section.id)}
                        className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition-all ${
                          isActive
                            ? "bg-[#5A54F9]/10 text-[#5A54F9] font-bold shadow-2xs border border-[#5A54F9]/20"
                            : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
                        }`}
                      >
                        <span className="truncate">{section.title}</span>
                        {section.badge && (
                          <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 font-bold ml-1.5 shrink-0">
                            {section.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              </div>

              {/* Quick Jump Callout Card */}
              <div className="p-4 rounded-2xl bg-linear-to-br from-indigo-500/10 via-purple-500/5 to-transparent border border-indigo-500/20 text-xs space-y-3">
                <div className="flex items-center gap-2 font-bold text-indigo-600 dark:text-indigo-400">
                  <Sparkles className="w-4 h-4" />
                  <span>Interactive Engine Ready</span>
                </div>
                <p className="text-muted-foreground leading-relaxed">
                  You can test content scheduling right away with either mock drafts or real live LinkedIn credentials.
                </p>
                <Link
                  to="/tools/scheduling-calendar"
                  className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition-colors shadow-xs"
                >
                  <span>Launch Calendar Studio</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </aside>

          {/* Right Main Article Body */}
          <main className="lg:col-span-8 xl:col-span-9 space-y-16">
            {/* Section 1: Overview & Architecture */}
            <section id="overview" className="scroll-mt-24 space-y-5">
              <div className="border-b border-border/60 pb-4">
                <span className="text-xs font-bold uppercase tracking-wider text-[#5A54F9]">System Foundation</span>
                <h2 className="text-2xl sm:text-3xl font-heading font-black text-foreground mt-1">
                  Overview & Scheduling Architecture
                </h2>
              </div>

              <p className="text-muted-foreground leading-relaxed text-sm sm:text-base">
                BrandPilot AI combines a visual drag-and-drop planning calendar with an autonomous background publishing engine. Unlike tools that merely remind you via push notifications to post manually on your phone, BrandPilot AI holds direct server-side scheduling queues that talk to social platforms via their official developer APIs.
              </p>

              {/* Architecture Diagram Card */}
              <div className="p-5 sm:p-6 rounded-2xl bg-secondary/40 border border-border space-y-4">
                <h3 className="font-heading font-bold text-sm text-foreground flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#5A54F9]" /> The 4-Layer Scheduling Pipeline
                </h3>
                <div className="grid sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-background border border-border/80 space-y-1.5">
                    <span className="text-[10px] font-black uppercase text-indigo-500 block">Layer 1: Ideate</span>
                    <h4 className="font-bold text-foreground">AI Assist / Composer</h4>
                    <p className="text-muted-foreground text-[11px] leading-snug">Generate hooks, format bold headers, optimize virality scores.</p>
                  </div>
                  <div className="p-3 rounded-xl bg-background border border-border/80 space-y-1.5">
                    <span className="text-[10px] font-black uppercase text-blue-500 block">Layer 2: Staging</span>
                    <h4 className="font-bold text-foreground">Content Calendar</h4>
                    <p className="text-muted-foreground text-[11px] leading-snug">Drag & drop cards onto date/hour slots with custom timezones.</p>
                  </div>
                  <div className="p-3 rounded-xl bg-background border border-border/80 space-y-1.5">
                    <span className="text-[10px] font-black uppercase text-amber-500 block">Layer 3: Engine</span>
                    <h4 className="font-bold text-foreground">Server Cron Queue</h4>
                    <p className="text-muted-foreground text-[11px] leading-snug">Automated 1-minute ticker inspects due posts and initiates handshake.</p>
                  </div>
                  <div className="p-3 rounded-xl bg-background border border-border/80 space-y-1.5">
                    <span className="text-[10px] font-black uppercase text-emerald-500 block">Layer 4: Delivery</span>
                    <h4 className="font-bold text-foreground">Platform Publisher</h4>
                    <p className="text-muted-foreground text-[11px] leading-snug">Creates UGC post, auto-posts 1st comment, records live URL.</p>
                  </div>
                </div>
              </div>
            </section>

            {/* Section 2: Step 1 Profile & Channel Setup */}
            <section id="step-1-setup" className="scroll-mt-24 space-y-5">
              <div className="border-b border-border/60 pb-4">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-600">Step 1 of 4</span>
                <h2 className="text-2xl sm:text-3xl font-heading font-black text-foreground mt-1">
                  Connecting Profiles & Setting Up Credentials
                </h2>
              </div>

              <p className="text-muted-foreground leading-relaxed text-sm sm:text-base">
                Before posts can be dispatched onto live feeds, BrandPilot AI needs to know who is authoring the post. You have two flexible modes:
              </p>

              <div className="grid md:grid-cols-2 gap-4">
                {/* Sandbox Card */}
                <div className="p-5 rounded-2xl bg-amber-500/5 border border-amber-500/20 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-600 uppercase tracking-wider flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5" /> Interactive Sandbox Mode
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300">Default</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Zero setup required. The publishing engine validates character limits, hook lengths, and comment formatting, and simulates instantaneous delivery with simulated live URLs. Ideal for staging and testing your workflow.
                  </p>
                </div>

                {/* Live Mode Card */}
                <div className="p-5 rounded-2xl bg-blue-500/5 border border-blue-500/20 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-blue-600 uppercase tracking-wider flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Live Production Mode
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300">Production</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Connects directly to the official LinkedIn UGC Post API (<code className="text-[11px] bg-secondary px-1 py-0.5 rounded">v2/ugcPosts</code>). Simply supply your LinkedIn OAuth Access Token and Author URN (e.g. <code className="text-[11px] bg-secondary px-1 py-0.5 rounded">urn:li:person:XXXXX</code>).
                  </p>
                </div>
              </div>

              {/* How to configure credentials */}
              <div className="p-5 rounded-2xl bg-card border border-border/80 space-y-3">
                <h4 className="font-bold text-sm text-foreground flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-[#5A54F9]" /> Configuring Your Credentials in 30 Seconds
                </h4>
                <ol className="list-decimal list-inside space-y-2 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  <li>Navigate to the <strong>Content Calendar</strong> (<code className="text-xs bg-secondary px-1 py-0.5 rounded">/tools/scheduling-calendar</code>).</li>
                  <li>Click the <strong>Publishing Engine</strong> button in the top right header (marked by the glowing green indicator).</li>
                  <li>Click the <strong>LinkedIn Credentials</strong> tab inside the modal.</li>
                  <li>Enter your Personal Access Token or toggle <strong>Simulated Sandbox Mode</strong> if testing without API keys.</li>
                  <li>Click <strong>Test Connection</strong> to run an instant validation ping against LinkedIn's userinfo endpoint.</li>
                </ol>
              </div>
            </section>

            {/* Section 3: Step 2 Composing & Formatting */}
            <section id="step-2-compose" className="scroll-mt-24 space-y-5">
              <div className="border-b border-border/60 pb-4">
                <span className="text-xs font-bold uppercase tracking-wider text-purple-600">Step 2 of 4</span>
                <h2 className="text-2xl sm:text-3xl font-heading font-black text-foreground mt-1">
                  Composing & Formatting Viral Posts
                </h2>
              </div>

              <p className="text-muted-foreground leading-relaxed text-sm sm:text-base">
                Great scheduling starts with scroll-stopping formatting. BrandPilot AI gives you built-in AI generators, tone switchers, and unicode typography tools right in the composer.
              </p>

              <div className="space-y-3 text-xs sm:text-sm">
                <div className="p-4 rounded-xl bg-background border border-border space-y-2">
                  <h4 className="font-bold text-foreground flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-purple-500" /> 1. Generate & Rewrite with Gemini AI
                  </h4>
                  <p className="text-muted-foreground leading-relaxed">
                    Type a quick topic or rough thought (e.g., <em>"How we automated our customer onboarding"</em>) and click <strong>Generate Post</strong>. Choose from 4 high-performing styles: Storytelling, Contrarian, Bullet Breakdown, or Metric Case Study.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-background border border-border space-y-2">
                  <h4 className="font-bold text-foreground flex items-center gap-2">
                    <span className="font-serif font-black px-1.5 py-0.5 rounded bg-secondary text-foreground text-xs">B / I</span> 2. Native Unicode Formatting
                  </h4>
                  <p className="text-muted-foreground leading-relaxed">
                    Highlight key text and tap <strong>Bold</strong> or <em>Italic</em>. Because LinkedIn doesn't natively support markdown asterisks, BrandPilot AI dynamically translates your selected phrases into UTF-8 mathematical bold characters that render cleanly in the LinkedIn mobile feed.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-background border border-border space-y-2">
                  <h4 className="font-bold text-foreground flex items-center gap-2">
                    <Clock className="w-4 h-4 text-emerald-500" /> 3. Select Timing with Peak Engagement Windows
                  </h4>
                  <p className="text-muted-foreground leading-relaxed">
                    Once your post is ready, tap <strong>Schedule Post</strong> or <strong>Publish</strong>. When choosing publish options, select from high-engagement timing presets or pick a custom slot to align with peak algorithm activity.
                  </p>
                </div>
              </div>
            </section>

            {/* Section 4: Step 3 Calendar Scheduling */}
            <section id="step-3-schedule" className="scroll-mt-24 space-y-5">
              <div className="border-b border-border/60 pb-4">
                <span className="text-xs font-bold uppercase tracking-wider text-orange-600">Step 3 of 4</span>
                <h2 className="text-2xl sm:text-3xl font-heading font-black text-foreground mt-1">
                  Scheduling onto the Content Calendar
                </h2>
              </div>

              <p className="text-muted-foreground leading-relaxed text-sm sm:text-base">
                There are two fast ways to schedule content onto your visual calendar:
              </p>

              {/* Method A & B */}
              <div className="grid md:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl bg-card border border-border space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="h-6 w-6 rounded-full bg-[#5A54F9]/10 text-[#5A54F9] text-xs font-black flex items-center justify-center">A</span>
                    <h4 className="font-bold text-sm text-foreground">Direct from the Composer Modal</h4>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    When editing in the composer, click <strong>Schedule Post</strong>. BrandPilot AI immediately suggests peak engagement times:
                  </p>
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-xs p-2 rounded-lg bg-secondary/50">
                      <span className="font-semibold text-foreground">Morning Momentum</span>
                      <span className="text-muted-foreground font-mono">08:00 AM</span>
                    </div>
                    <div className="flex items-center justify-between text-xs p-2 rounded-lg bg-secondary/50">
                      <span className="font-semibold text-foreground">Lunch Break Peak</span>
                      <span className="text-muted-foreground font-mono">12:30 PM</span>
                    </div>
                    <div className="flex items-center justify-between text-xs p-2 rounded-lg bg-secondary/50">
                      <span className="font-semibold text-foreground">Evening Catch-up</span>
                      <span className="text-muted-foreground font-mono">05:30 PM</span>
                    </div>
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-card border border-border space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="h-6 w-6 rounded-full bg-emerald-500/10 text-emerald-600 text-xs font-black flex items-center justify-center">B</span>
                    <h4 className="font-bold text-sm text-foreground">Drag & Drop from Drafts Sidebar</h4>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Prefer batch planning on Sundays? Save all your ideas as <strong>Drafts</strong>. Then open the Content Calendar:
                  </p>
                  <ul className="text-xs text-muted-foreground space-y-2 list-disc list-inside leading-relaxed pt-1">
                    <li>Locate your drafts in the left sidebar drawer.</li>
                    <li>Drag any post card and drop it onto any calendar day or specific time bucket.</li>
                    <li>The card automatically converts to <strong>Scheduled</strong> and syncs with the background publishing server.</li>
                    <li>Need to change dates? Simply drag the card to a new slot!</li>
                  </ul>
                </div>
              </div>

              {/* Timezone Tip */}
              <div className="p-4 rounded-xl bg-secondary/50 border border-border/80 flex items-start gap-3 text-xs">
                <Clock className="w-4 h-4 text-[#5A54F9] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <span className="font-bold text-foreground">Custom Timezone & Daily Slots</span>
                  <p className="text-muted-foreground leading-relaxed">
                    Click <strong>Calendar Settings</strong> on the top right of the calendar to set your primary audience timezone (e.g., EST, GMT, IST) and customize which daily hours are rendered.
                  </p>
                </div>
              </div>
            </section>

            {/* Section 5: Step 4 Automated Publishing Engine */}
            <section id="step-4-dispatch" className="scroll-mt-24 space-y-5">
              <div className="border-b border-border/60 pb-4">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">Step 4 of 4</span>
                <h2 className="text-2xl sm:text-3xl font-heading font-black text-foreground mt-1">
                  Automated Publishing Engine & Lifecycle
                </h2>
              </div>

              <p className="text-muted-foreground leading-relaxed text-sm sm:text-base">
                Once a post is scheduled, you don't need to keep your browser tab open. The BrandPilot AI background daemon handles the heavy lifting.
              </p>

              {/* Lifecycle states */}
              <div className="space-y-3">
                <h3 className="font-heading font-bold text-sm text-foreground">Understanding Post Status Badges</h3>
                <div className="grid sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl border border-blue-200 bg-blue-50/40 dark:bg-blue-950/20 dark:border-blue-900/50 space-y-1">
                    <div className="flex items-center gap-1.5 text-blue-700 dark:text-blue-400 font-bold">
                      <Clock className="w-3.5 h-3.5" /> Scheduled
                    </div>
                    <p className="text-muted-foreground text-[11px] leading-relaxed">
                      Queued safely in Firestore and in the server memory queue. Scheduled date is in the future.
                    </p>
                  </div>

                  <div className="p-3 rounded-xl border border-amber-200 bg-amber-50/40 dark:bg-amber-950/20 dark:border-amber-900/50 space-y-1">
                    <div className="flex items-center gap-1.5 text-amber-700 dark:text-amber-400 font-bold">
                      <Zap className="w-3.5 h-3.5" /> Pushing
                    </div>
                    <p className="text-muted-foreground text-[11px] leading-relaxed">
                      Scheduled time has arrived. Server is currently contacting LinkedIn API and authenticating the payload.
                    </p>
                  </div>

                  <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/40 dark:bg-emerald-950/20 dark:border-emerald-900/50 space-y-1">
                    <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Published
                    </div>
                    <p className="text-muted-foreground text-[11px] leading-relaxed">
                      Post is live! Card displays a green "View on LinkedIn" button that takes you straight to the post.
                    </p>
                  </div>

                  <div className="p-3 rounded-xl border border-rose-200 bg-rose-50/40 dark:bg-rose-950/20 dark:border-rose-900/50 space-y-1">
                    <div className="flex items-center gap-1.5 text-rose-700 dark:text-rose-400 font-bold">
                      <AlertCircle className="w-3.5 h-3.5" /> Failed
                    </div>
                    <p className="text-muted-foreground text-[11px] leading-relaxed">
                      API reported an expired token or permissions error. Exact error message is recorded with 1-click retry.
                    </p>
                  </div>
                </div>
              </div>

              {/* Push Now feature */}
              <div className="p-5 rounded-2xl bg-indigo-50/40 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-900/50 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-indigo-900 dark:text-indigo-300 flex items-center gap-2">
                    <Send className="w-4 h-4 text-indigo-600" /> Bypassing the Schedule: Instant "Push Now"
                  </h4>
                  <span className="text-[10px] uppercase font-bold bg-indigo-200 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-200 px-2 py-0.5 rounded-full">Pro Feature</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Have breaking news or an urgent company announcement? You don't have to wait for a timer. Hover over any post on the calendar or in your drafts list and click the <strong>Push Now</strong> button. The engine immediately handles validation and dispatches the post within 2 seconds.
                </p>
              </div>
            </section>

            {/* Section 6: Best Practices & Timing */}
            <section id="best-practices" className="scroll-mt-24 space-y-5">
              <div className="border-b border-border/60 pb-4">
                <span className="text-xs font-bold uppercase tracking-wider text-[#5A54F9]">Best Practices</span>
                <h2 className="text-2xl sm:text-3xl font-heading font-black text-foreground mt-1">
                  Peak Timing & Algorithmic Tips
                </h2>
              </div>

              <div className="grid sm:grid-cols-3 gap-4 text-xs">
                <div className="p-4 rounded-2xl bg-card border border-border space-y-2">
                  <div className="flex items-center gap-1.5 text-foreground font-bold">
                    <Clock className="w-4 h-4 text-blue-500" /> Tuesday - Thursday
                  </div>
                  <p className="text-muted-foreground leading-relaxed">
                    Highest B2B engagement occurs Tuesday through Thursday mornings (7:45 AM - 8:30 AM local time of your primary audience).
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-card border border-border space-y-2">
                  <div className="flex items-center gap-1.5 text-foreground font-bold">
                    <Zap className="w-4 h-4 text-amber-500" /> The First 60 Minutes
                  </div>
                  <p className="text-muted-foreground leading-relaxed">
                    When your scheduled post fires, monitor the feed and reply to the first 3-5 commenters. Early velocity signals quality to the distribution feed.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-card border border-border space-y-2">
                  <div className="flex items-center gap-1.5 text-foreground font-bold">
                    <Layers className="w-4 h-4 text-emerald-500" /> Spacing Cadence
                  </div>
                  <p className="text-muted-foreground leading-relaxed">
                    Never schedule posts within 4 hours of each other on the same channel; posting too frequently cannibalizes impressions of the earlier post.
                  </p>
                </div>
              </div>
            </section>

            {/* Section 8: FAQ */}
            <section id="faq" className="scroll-mt-24 space-y-5">
              <div className="border-b border-border/60 pb-4">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Support & FAQs</span>
                <h2 className="text-2xl sm:text-3xl font-heading font-black text-foreground mt-1">
                  Frequently Asked Questions
                </h2>
              </div>

              <div className="space-y-3">
                <details className="group p-4 rounded-xl bg-card border border-border transition-all">
                  <summary className="font-bold text-xs sm:text-sm text-foreground cursor-pointer flex items-center justify-between">
                    <span>Do I need to leave my computer on for scheduled posts to publish?</span>
                    <ChevronRight className="w-4 h-4 transition-transform group-open:rotate-90 text-muted-foreground" />
                  </summary>
                  <p className="mt-3 text-xs text-muted-foreground leading-relaxed">
                    No! BrandPilot AI uses an autonomous server-side scheduler running on a continuous 60-second cron interval. Once you drag or save a post to the calendar, the server manages the queue independently of your device state.
                  </p>
                </details>

                <details className="group p-4 rounded-xl bg-card border border-border transition-all">
                  <summary className="font-bold text-xs sm:text-sm text-foreground cursor-pointer flex items-center justify-between">
                    <span>How can I tell if my post was published in Sandbox vs Live mode?</span>
                    <ChevronRight className="w-4 h-4 transition-transform group-open:rotate-90 text-muted-foreground" />
                  </summary>
                  <p className="mt-3 text-xs text-muted-foreground leading-relaxed">
                    Open the <strong>Publishing Engine</strong> modal from the calendar header. The status card shows your active mode. In Sandbox mode, dispatches are marked with a purple "Simulated" tag and simulate payload checks. In Live mode, posts are tagged "Live Dispatched" and contain direct LinkedIn post permalinks.
                  </p>
                </details>

                <details className="group p-4 rounded-xl bg-card border border-border transition-all">
                  <summary className="font-bold text-xs sm:text-sm text-foreground cursor-pointer flex items-center justify-between">
                    <span>Can I reschedule or cancel a post before it goes live?</span>
                    <ChevronRight className="w-4 h-4 transition-transform group-open:rotate-90 text-muted-foreground" />
                  </summary>
                  <p className="mt-3 text-xs text-muted-foreground leading-relaxed">
                    Yes. On the Content Calendar, simply drag the post to another day/time, or click the trash can icon on the card to revert it back to your Drafts list.
                  </p>
                </details>

                <details className="group p-4 rounded-xl bg-card border border-border transition-all">
                  <summary className="font-bold text-xs sm:text-sm text-foreground cursor-pointer flex items-center justify-between">
                    <span>Can I schedule content to platforms other than LinkedIn?</span>
                    <ChevronRight className="w-4 h-4 transition-transform group-open:rotate-90 text-muted-foreground" />
                  </summary>
                  <p className="mt-3 text-xs text-muted-foreground leading-relaxed">
                    Yes! The Content Calendar supports scheduling for LinkedIn, YouTube, X (Twitter), and Instagram. The platform filter bar allows you to view all platforms combined or filter down to a single channel.
                  </p>
                </details>
              </div>
            </section>

            {/* Bottom Call to Action */}
            <div className="p-8 rounded-3xl bg-linear-to-r from-[#5A54F9]/15 via-purple-500/10 to-transparent border border-[#5A54F9]/30 flex flex-col sm:flex-row items-center justify-between gap-6">
              <div className="space-y-2 text-center sm:text-left">
                <h3 className="text-xl font-heading font-black text-foreground">
                  Ready to schedule your next week of content?
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Launch the Content Calendar now to plan, organize, and automate your multi-channel personal brand.
                </p>
              </div>

              <Link
                to="/tools/scheduling-calendar"
                className="shrink-0 px-6 py-3.5 rounded-xl bg-[#5A54F9] hover:bg-[#4741e2] text-white font-bold text-xs sm:text-sm shadow-md shadow-[#5A54F9]/20 transition-all flex items-center gap-2"
              >
                <Calendar className="w-4 h-4" />
                <span>Go to Content Calendar</span>
              </Link>
            </div>
          </main>
        </div>
      </div>

      <Footer />
    </div>
  );
}
