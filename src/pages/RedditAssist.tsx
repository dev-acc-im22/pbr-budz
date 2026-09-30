import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Link } from "react-router-dom";
import { Sparkles, ArrowRight, MessageSquare, TrendingUp, Users, ShieldCheck, Flame, Zap } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import RedditAssistTool from "./tools/RedditAssistTool";

const RedditIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.56 12 8 12.56 8 13.25c0 .69.56 1.25 1.25 1.25.69 0 1.25-.56 1.25-1.25 0-.69-.56-1.25-1.25-1.25zm5.5 0c-.69 0-1.25.56-1.25 1.25 0 .69.56 1.25 1.25 1.25.69 0 1.25-.56 1.25-1.25 0-.69-.56-1.25-1.25-1.25zm-5.465 3.99a.34.34 0 0 0-.256.495c.583.94 1.666 1.515 2.971 1.515 1.305 0 2.388-.575 2.97-1.515a.34.34 0 0 0-.584-.35c-.456.735-1.353 1.185-2.386 1.185-1.033 0-1.93-.45-2.386-1.185a.336.336 0 0 0-.329-.145z" />
  </svg>
);

const RedditAssist = () => {
  const { isAuthenticated } = useAuth();

  if (isAuthenticated) {
    return <RedditAssistTool />;
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />

      <main className="flex-1 pt-28 pb-20 px-4">
        <div className="container mx-auto max-w-4xl text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FF4500]/10 border border-[#FF4500]/20 text-[#FF4500] text-xs font-bold uppercase tracking-wider mb-6">
            <RedditIcon className="w-4 h-4" />
            Reddit Assist Access
          </div>

          <h1 className="font-heading font-extrabold text-4xl sm:text-6xl text-foreground tracking-tight mb-6">
            Master Organic Reddit Growth with <span className="text-[#FF4500]">High-Karma AI</span>
          </h1>

          <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
            Write authentic case studies, technical breakdowns, and AMAs that subreddits love. Zero spam triggers, pure value-first formatting.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-14">
            <Link
              to="/login"
              state={{ from: "/reddit-assist" }}
              className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-2xl bg-[#FF4500] hover:bg-[#e03d00] text-white font-bold text-base shadow-xl shadow-[#FF4500]/25 transition-all"
            >
              <Sparkles className="w-5 h-5" />
              <span>Unlock Reddit Assist</span>
              <ArrowRight className="w-5 h-5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
            <div className="bg-card border border-border p-6 rounded-2xl shadow-sm space-y-2">
              <div className="w-10 h-10 rounded-xl bg-[#FF4500]/10 text-[#FF4500] flex items-center justify-center font-bold">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="font-heading font-bold text-base text-foreground">Anti-Spam Filter Guard</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Formats your posts so moderators and community members view your content as authentic knowledge sharing.
              </p>
            </div>

            <div className="bg-card border border-border p-6 rounded-2xl shadow-sm space-y-2">
              <div className="w-10 h-10 rounded-xl bg-[#FF4500]/10 text-[#FF4500] flex items-center justify-center font-bold">
                <TrendingUp className="w-5 h-5" />
              </div>
              <h3 className="font-heading font-bold text-base text-foreground">Case Study Architect</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Turns numbers and milestones into narrative breakdowns with lessons learned and actionable advice.
              </p>
            </div>

            <div className="bg-card border border-border p-6 rounded-2xl shadow-sm space-y-2">
              <div className="w-10 h-10 rounded-xl bg-[#FF4500]/10 text-[#FF4500] flex items-center justify-center font-bold">
                <MessageSquare className="w-5 h-5" />
              </div>
              <h3 className="font-heading font-bold text-base text-foreground">First-Comment Strategy</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Pre-computes high-engagement reply hooks and FAQ replies to drive discussion and inbound curiosity.
              </p>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default RedditAssist;
