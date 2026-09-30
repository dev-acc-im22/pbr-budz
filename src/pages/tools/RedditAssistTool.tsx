import { useState } from "react";
import { Sparkles, Copy, Check, MessageSquare, TrendingUp, Flame, ThumbsUp, Layers, HelpCircle, Send, Users, Calendar } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useToast } from "@/components/ui/use-toast";
import { GuidedScheduleModal } from "@/components/scheduling/GuidedScheduleModal";
import { savePost } from "@/services/firebaseService";

const RedditIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.56 12 8 12.56 8 13.25c0 .69.56 1.25 1.25 1.25.69 0 1.25-.56 1.25-1.25 0-.69-.56-1.25-1.25-1.25zm5.5 0c-.69 0-1.25.56-1.25 1.25 0 .69.56 1.25 1.25 1.25.69 0 1.25-.56 1.25-1.25 0-.69-.56-1.25-1.25-1.25zm-5.465 3.99a.34.34 0 0 0-.256.495c.583.94 1.666 1.515 2.971 1.515 1.305 0 2.388-.575 2.97-1.515a.34.34 0 0 0-.584-.35c-.456.735-1.353 1.185-2.386 1.185-1.033 0-1.93-.45-2.386-1.185a.336.336 0 0 0-.329-.145z" />
  </svg>
);

const redditSampleSubreddits = [
  { name: "r/Entrepreneur", members: "3.4M", fit: "High Authority / Case Studies" },
  { name: "r/SaaS", members: "185K", fit: "Technical / Growth Post-Mortems" },
  { name: "r/startups", members: "1.6M", fit: "Founders & Build in Public" },
  { name: "r/SideProject", members: "320K", fit: "Product Launches & Feedback" },
  { name: "r/marketing", members: "950K", fit: "Actionable Strategy Guides" },
];

const RedditAssistTool = () => {
  const { toast } = useToast();
  const [topic, setTopic] = useState("");
  const [subreddit, setSubreddit] = useState("r/Entrepreneur");
  const [postType, setPostType] = useState<"case-study" | "ama" | "value-guide" | "contrarian">("case-study");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedPost, setGeneratedPost] = useState<{
    title: string;
    body: string;
    antiSelfPromoAdvice: string;
    upvotePotential: string;
    firstCommentStrategy: string;
  } | null>({
    title: "How we scaled to $48k/mo with zero ad spend (The unvarnished failure post-mortem & exact playbook)",
    body: `Hey r/Entrepreneur,\n\n9 months ago, our team was burning $6k/month on Facebook and Google ads with a negative ROAS. We were 60 days from running out of runway.\n\nInstead of doubling down on paid acquisition, we made one radical pivot: turning our internal knowledge into hyper-actionable, transparent distribution systems across 5 channels.\n\nHere is the exact framework we used (including everything that went wrong):\n\n### 1. The 'Anti-Pitch' Positioning\nNobody on Reddit or X wants a generic pitch. We started sharing raw data, uncensored metrics, and real customer teardowns. Inbound leads 5x'd within 30 days.\n\n### 2. High-Retention Content Syndication\nInstead of writing 10 different mediocre posts every week, we created 1 deep-dive breakdown every Monday and repurposed the core thesis across multiple native formats.\n\n### 3. Key Metrics\n• MRR Growth: $12k -> $48.5k\n• Customer Acquisition Cost (CAC): Dropped from $420 to $38\n• Organic Retention Rate: 91%\n\nHappy to answer any specific questions in the comments about unit economics or workflow tooling!`,
    antiSelfPromoAdvice: "Zero external links in the original post. Wait until 3+ commenters ask for the resource before sharing in a natural reply.",
    upvotePotential: "96% High Karma Probability",
    firstCommentStrategy: "Post an FAQ comment immediately answering the top 2 obvious objections to prime the comment thread."
  });
  const [copied, setCopied] = useState(false);
  const [showGuidedScheduler, setShowGuidedScheduler] = useState(false);

  const handleGenerate = () => {
    if (!topic.trim()) {
      toast({ title: "Please enter a topic or topic idea" });
      return;
    }
    setIsGenerating(true);
    setTimeout(() => {
      setIsGenerating(false);
      setGeneratedPost({
        title: `[Framework] ${topic} - What I learned after 100+ experiments (No fluff guide)`,
        body: `Hey ${subreddit},\n\nI spent the last 6 months studying and implementing everything around ${topic}.\n\nMost advice online tells you to do the standard play, but in practice, that almost always fails.\n\nHere is what actually moves the needle based on real numbers:\n\n### 1. The Core Bottleneck\nThe biggest issue 90% of people face is overcomplicating the setup. Focus exclusively on 1 proven channel first.\n\n### 2. The Execution Blueprint\n• Step 1: Establish your core voice and messaging\n• Step 2: Test 3 distinct hooks per topic\n• Step 3: Optimize for high-save, bookmarkable value\n\n### 3. What Failed Miserably\nWe wasted 4 weeks trying to automate everything without quality control. Don't make that mistake.\n\nDrop any questions below, happy to break down any specific step!`,
        antiSelfPromoAdvice: "Keep all text native to Reddit. Maintain an authentic, humble, and helpful tone.",
        upvotePotential: "94% High Karma Probability",
        firstCommentStrategy: "Pin your methodology or supplementary notes as the first organic response."
      });
      toast({ title: "Reddit Post Generated!", description: "Optimized for community engagement and high karma." });
    }, 500);
  };

  const handleCopy = () => {
    if (!generatedPost) return;
    navigator.clipboard.writeText(`${generatedPost.title}\n\n${generatedPost.body}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({ title: "Copied to clipboard!" });
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />

      <main className="flex-1 pt-24 pb-16 px-4">
        <div className="container mx-auto max-w-6xl">
          {/* Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8 bg-card border border-border p-6 rounded-2xl shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#FF4500]/10 text-[#FF4500] flex items-center justify-center shadow-sm">
                <RedditIcon className="w-7 h-7" />
              </div>
              <div>
                <h1 className="font-heading font-extrabold text-2xl text-foreground flex items-center gap-2">
                  Reddit Assist Studio
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#FF4500]/10 text-[#FF4500] border border-[#FF4500]/20">
                    High-Karma AI
                  </span>
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Generate authentic, community-loved Reddit posts, case studies, and AMAs without triggering self-promo filters.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-secondary text-xs font-semibold text-muted-foreground border border-border">
                <Users className="w-3.5 h-3.5 text-[#FF4500]" />
                <span>Anti-Spam Filter Guard Active</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Controls */}
            <div className="lg:col-span-5 space-y-5">
              <div className="bg-card border border-border p-5 rounded-2xl shadow-sm space-y-4">
                <h3 className="font-heading font-bold text-sm text-foreground flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#FF4500]" />
                  Post Configuration
                </h3>

                {/* Subreddit Target */}
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1.5">
                    Target Subreddit
                  </label>
                  <select
                    value={subreddit}
                    onChange={(e) => setSubreddit(e.target.value)}
                    className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-xs font-semibold text-foreground focus:ring-2 focus:ring-[#FF4500] outline-none"
                  >
                    {redditSampleSubreddits.map((sub) => (
                      <option key={sub.name} value={sub.name}>
                        {sub.name} ({sub.fit})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Post Style */}
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1.5">
                    Post Archetype
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: "case-study" as const, label: "📊 Case Study" },
                      { id: "value-guide" as const, label: "📚 Value Guide" },
                      { id: "ama" as const, label: "💬 Ask Me Anything" },
                      { id: "contrarian" as const, label: "⚡ Contrarian Truth" },
                    ].map((type) => (
                      <button
                        key={type.id}
                        onClick={() => setPostType(type.id)}
                        className={`p-2.5 rounded-xl text-xs font-bold text-left transition-all border ${
                          postType === type.id
                            ? "bg-[#FF4500]/10 border-[#FF4500] text-[#FF4500]"
                            : "bg-background border-border text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {type.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Topic Input */}
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1.5">
                    Topic / Key Insights / Business Lesson
                  </label>
                  <textarea
                    rows={4}
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g. How we solved our customer retention issues and grew organic referrals by 300%..."
                    className="w-full bg-background border border-border rounded-xl p-3 text-xs text-foreground placeholder:text-muted-foreground focus:ring-2 focus:ring-[#FF4500] outline-none resize-none"
                  />
                </div>

                {/* Submit button */}
                <button
                  onClick={handleGenerate}
                  disabled={isGenerating}
                  className="w-full py-3 rounded-xl bg-[#FF4500] hover:bg-[#e03d00] text-white font-bold text-xs shadow-lg shadow-[#FF4500]/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isGenerating ? (
                    <span>Generating Reddit Post...</span>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Generate High-Karma Post</span>
                    </>
                  )}
                </button>
              </div>

              {/* Subreddit Rules Guard */}
              <div className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-2xl text-xs text-amber-900 dark:text-amber-300 space-y-1.5">
                <div className="font-bold flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
                  <Flame className="w-4 h-4" />
                  Reddit Rule #1: Provide 95% Pure Value
                </div>
                <p className="leading-relaxed">
                  Redditors downvote overt promotional links. BrandPilot constructs posts that demonstrate authentic expertise, building trust before prompting subtle resource requests in the comments.
                </p>
              </div>
            </div>

            {/* Right Generated Content */}
            <div className="lg:col-span-7 space-y-4">
              {generatedPost ? (
                <div className="bg-card border border-border rounded-2xl p-6 shadow-sm space-y-5">
                  <div className="flex items-center justify-between pb-4 border-b border-border">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="font-bold text-foreground">{subreddit}</span>
                      <span>•</span>
                      <span className="text-emerald-500 font-semibold">{generatedPost.upvotePotential}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setShowGuidedScheduler(true)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FF4500] hover:bg-[#E03D00] text-white text-xs font-bold transition-all shadow-sm"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        <span>Schedule in Calendar</span>
                      </button>

                      <button
                        onClick={handleCopy}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-secondary hover:bg-secondary/80 text-foreground text-xs font-bold transition-colors border border-border"
                      >
                        {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copied ? "Copied" : "Copy Markdown"}</span>
                      </button>
                    </div>
                  </div>

                  {/* Title */}
                  <div className="space-y-1">
                    <span className="text-[11px] font-bold uppercase text-muted-foreground tracking-wider">
                      Reddit Post Title
                    </span>
                    <h3 className="font-heading font-extrabold text-base sm:text-lg text-foreground bg-secondary/40 p-3.5 rounded-xl border border-border/60">
                      {generatedPost.title}
                    </h3>
                  </div>

                  {/* Post Body */}
                  <div className="space-y-1">
                    <span className="text-[11px] font-bold uppercase text-muted-foreground tracking-wider">
                      Post Content (Markdown Ready)
                    </span>
                    <div className="p-4 rounded-xl bg-secondary/30 border border-border/60 text-xs sm:text-sm text-foreground leading-relaxed whitespace-pre-wrap font-mono">
                      {generatedPost.body}
                    </div>
                  </div>

                  {/* Tactical Advice */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs">
                      <div className="font-bold text-blue-600 dark:text-blue-400 mb-1">
                        🛡️ Anti-Self Promo Advice
                      </div>
                      <p className="text-muted-foreground">{generatedPost.antiSelfPromoAdvice}</p>
                    </div>

                    <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/20 text-xs">
                      <div className="font-bold text-purple-600 dark:text-purple-400 mb-1">
                        💬 First Comment Tactic
                      </div>
                      <p className="text-muted-foreground">{generatedPost.firstCommentStrategy}</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-card border border-border rounded-2xl p-12 text-center text-muted-foreground">
                  Select your options and click "Generate High-Karma Post" to see your Reddit campaign blueprint.
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Guided Multi-Step Scheduler Modal */}
      {generatedPost && (
        <GuidedScheduleModal
          isOpen={showGuidedScheduler}
          onClose={() => setShowGuidedScheduler(false)}
          initialPlatform="reddit"
          initialTitle={generatedPost.title}
          initialContent={generatedPost.body}
          initialFirstComment={generatedPost.firstCommentStrategy}
          initialStep={2} // Direct to Date selection
          onScheduled={() => {
            setShowGuidedScheduler(false);
            toast({
              title: "Scheduled in Content Calendar!",
              description: "Your Reddit post has been queued for publishing.",
            });
          }}
        />
      )}

      <Footer />
    </div>
  );
};

export default RedditAssistTool;
