import React, { useState } from "react";
import Navbar from "@/components/Navbar";
import { 
  Instagram, PenTool, BarChart3, Lightbulb, 
  Repeat, Play, Plus, Trash2, Copy, 
  Sparkles, TrendingUp, Activity, MessageSquare, Loader2,
  Calendar, Clock, Target, Zap, Image as ImageIcon, Video,
  MessageCircle
} from "lucide-react";
import { motion } from "framer-motion";
import { useToast } from "@/components/ui/use-toast";
import { generateInstaCaptions, rewriteInstaCaption, simulateInstaAlgorithm, generateThreads, optimizeThreadHook, simulateThreadsAlgorithm, generateReelsScript, generateInstaCarousel, generateInstaSEO, generateStorySequence, generateContentPillars, generateDMAutomation, suggestAudioVibe, analyzeCompetitorPost } from "@/services/geminiService";
import { GuidedScheduleModal } from "@/components/scheduling/GuidedScheduleModal";
import { savePost } from "@/services/firebaseService";
import { useNavigate } from "react-router-dom";

const InstaAssistTool = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("writer");

  // Scheduler State
  const [showGuidedScheduler, setShowGuidedScheduler] = useState(false);
  const [schedulerContent, setSchedulerContent] = useState("");

  const handleOpenScheduler = (content: string) => {
    if (!content.trim()) return;
    setSchedulerContent(content);
    setShowGuidedScheduler(true);
  };

  const handleSaveDraftToCalendar = async (content: string) => {
    if (!content.trim()) return;
    try {
      await savePost({
        title: content.slice(0, 50) + (content.length > 50 ? "..." : ""),
        content: content,
        platform: "instagram",
        status: "draft",
        tags: ["Instagram Assist"],
      });
      toast({
        title: "Saved to Content Calendar!",
        description: "Your caption is saved in drafts and ready to schedule.",
      });
    } catch (err) {
      console.error(err);
      toast({ title: "Failed to save draft", variant: "destructive" });
    }
  };
  
  // Writer State
  const [postTopic, setPostTopic] = useState("");
  const [generatedCaptions, setGeneratedCaptions] = useState<{text: string, type: string}[]>([]);
  const [isGeneratingCaptions, setIsGeneratingCaptions] = useState(false);
  const [editorText, setEditorText] = useState("");
  const [isRewriting, setIsRewriting] = useState(false);

  // Simulator State
  const [simulatorText, setSimulatorText] = useState("");
  const [simulationResult, setSimulationResult] = useState<{score: number, reach: string, engagement: string, feedback: string} | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);

  // Threads State
  const [threadTopic, setThreadTopic] = useState("");
  const [generatedThreads, setGeneratedThreads] = useState<{text: string, type: string}[]>([]);
  const [isGeneratingThreads, setIsGeneratingThreads] = useState(false);
  const [threadHook, setThreadHook] = useState("");
  const [optimizedHook, setOptimizedHook] = useState("");
  const [isOptimizingHook, setIsOptimizingHook] = useState(false);
  const [threadSimResult, setThreadSimResult] = useState<{score: number, reach: string, engagement: string, feedback: string} | null>(null);
  const [isSimulatingThread, setIsSimulatingThread] = useState(false);

  // Reels State
  const [reelsTopic, setReelsTopic] = useState("");
  const [reelsScript, setReelsScript] = useState<{visual: string, audio: string}[]>([]);
  const [isGeneratingReels, setIsGeneratingReels] = useState(false);

  // Carousel State
  const [carouselTopic, setCarouselTopic] = useState("");
  const [carouselSlides, setCarouselSlides] = useState<{slideNumber: number, text: string, visualIdea: string}[]>([]);
  const [isGeneratingCarousel, setIsGeneratingCarousel] = useState(false);

  // SEO State
  const [seoTopic, setSeoTopic] = useState("");
  const [seoResult, setSeoResult] = useState<{keywords: string[], hashtags: string[], altTextIdea: string} | null>(null);
  const [isGeneratingSeo, setIsGeneratingSeo] = useState(false);

  // Story Sequence State
  const [storyTopic, setStoryTopic] = useState("");
  const [storySequence, setStorySequence] = useState<{slide: number, type: string, content: string, visual: string}[]>([]);
  const [isGeneratingStory, setIsGeneratingStory] = useState(false);

  // Content Pillars State
  const [pillarNiche, setPillarNiche] = useState("");
  const [contentPillars, setContentPillars] = useState<{pillar: string, description: string, ideas: string[]}[]>([]);
  const [isGeneratingPillars, setIsGeneratingPillars] = useState(false);

  // Audio Vibe State
  const [audioTopic, setAudioTopic] = useState("");
  const [audioVibe, setAudioVibe] = useState<{vibe: string, suggestion: string} | null>(null);
  const [isSuggestingAudio, setIsSuggestingAudio] = useState(false);

  // Competitor Analysis State
  const [competitorPost, setCompetitorPost] = useState("");
  const [competitorAnalysis, setCompetitorAnalysis] = useState<{analysis: string, recreationIdeas: string[]} | null>(null);
  const [isAnalyzingCompetitor, setIsAnalyzingCompetitor] = useState(false);

  // Scheduler State (Mock)
  const [scheduledPosts, setScheduledPosts] = useState([
    { text: "Behind the scenes of our latest project...", time: "Today, 5:00 PM", status: "Scheduled", type: "Reel" },
    { text: "5 tips for a better morning routine ☀️", time: "Tomorrow, 9:00 AM", status: "Scheduled", type: "Carousel" }
  ]);

  const handleGenerateCaptions = async () => {
    if (!postTopic) return;
    setIsGeneratingCaptions(true);
    try {
      const captions = await generateInstaCaptions(postTopic);
      setGeneratedCaptions(captions);
      toast({ title: "Captions Generated!", description: "Here are some ideas to get you started." });
    } catch (error) {
      toast({ title: "Error", description: "Failed to generate captions.", variant: "destructive" });
    } finally {
      setIsGeneratingCaptions(false);
    }
  };

  const handleRewrite = async (style: string) => {
    if (!editorText) return;
    setIsRewriting(true);
    try {
      const rewritten = await rewriteInstaCaption(editorText, style);
      setEditorText(rewritten);
      toast({ title: "Caption Rewritten!", description: `Applied style: ${style}` });
    } catch (error) {
      toast({ title: "Error", description: "Failed to rewrite caption.", variant: "destructive" });
    } finally {
      setIsRewriting(false);
    }
  };

  const handleSimulate = async () => {
    if (!simulatorText) return;
    setIsSimulating(true);
    try {
      const result = await simulateInstaAlgorithm(simulatorText);
      setSimulationResult(result);
      toast({ title: "Simulation Complete", description: "Algorithm analysis ready." });
    } catch (error) {
      toast({ title: "Error", description: "Failed to run simulation.", variant: "destructive" });
    } finally {
      setIsSimulating(false);
    }
  };

  const handleGenerateThreads = async () => {
    if (!threadTopic) return;
    setIsGeneratingThreads(true);
    try {
      const threads = await generateThreads(threadTopic);
      setGeneratedThreads(threads);
      toast({ title: "Threads Generated!", description: "Here are some thread ideas." });
    } catch (error) {
      toast({ title: "Error", description: "Failed to generate threads.", variant: "destructive" });
    } finally {
      setIsGeneratingThreads(false);
    }
  };

  const handleOptimizeHook = async () => {
    if (!threadHook) return;
    setIsOptimizingHook(true);
    try {
      const optimized = await optimizeThreadHook(threadHook);
      setOptimizedHook(optimized);
      toast({ title: "Hook Optimized!", description: "Your thread hook is now more engaging." });
    } catch (error) {
      toast({ title: "Error", description: "Failed to optimize hook.", variant: "destructive" });
    } finally {
      setIsOptimizingHook(false);
    }
  };

  const handleSimulateThread = async () => {
    if (!threadHook) return;
    setIsSimulatingThread(true);
    try {
      const result = await simulateThreadsAlgorithm(threadHook);
      setThreadSimResult(result);
      toast({ title: "Simulation Complete", description: "Algorithm analysis ready." });
    } catch (error) {
      toast({ title: "Error", description: "Failed to run simulation.", variant: "destructive" });
    } finally {
      setIsSimulatingThread(false);
    }
  };

  const handleGenerateReels = async () => {
    if (!reelsTopic) return;
    setIsGeneratingReels(true);
    try {
      const script = await generateReelsScript(reelsTopic);
      setReelsScript(script);
      toast({ title: "Reels Script Generated!" });
    } catch (error) {
      toast({ title: "Error", description: "Failed to generate script.", variant: "destructive" });
    } finally {
      setIsGeneratingReels(false);
    }
  };

  const handleGenerateCarousel = async () => {
    if (!carouselTopic) return;
    setIsGeneratingCarousel(true);
    try {
      const slides = await generateInstaCarousel(carouselTopic);
      setCarouselSlides(slides);
      toast({ title: "Carousel Outline Generated!" });
    } catch (error) {
      toast({ title: "Error", description: "Failed to generate carousel.", variant: "destructive" });
    } finally {
      setIsGeneratingCarousel(false);
    }
  };

  const handleGenerateSeo = async () => {
    if (!seoTopic) return;
    setIsGeneratingSeo(true);
    try {
      const seo = await generateInstaSEO(seoTopic);
      setSeoResult(seo);
      toast({ title: "SEO Strategy Generated!" });
    } catch (error) {
      toast({ title: "Error", description: "Failed to generate SEO.", variant: "destructive" });
    } finally {
      setIsGeneratingSeo(false);
    }
  };

  const handleGenerateStory = async () => {
    if (!storyTopic) return;
    setIsGeneratingStory(true);
    try {
      const sequence = await generateStorySequence(storyTopic);
      setStorySequence(sequence);
      toast({ title: "Story Sequence Generated!" });
    } catch (error) {
      toast({ title: "Error", description: "Failed to generate story sequence.", variant: "destructive" });
    } finally {
      setIsGeneratingStory(false);
    }
  };

  const handleGeneratePillars = async () => {
    if (!pillarNiche) return;
    setIsGeneratingPillars(true);
    try {
      const pillars = await generateContentPillars(pillarNiche);
      setContentPillars(pillars);
      toast({ title: "Content Pillars Generated!" });
    } catch (error) {
      toast({ title: "Error", description: "Failed to generate content pillars.", variant: "destructive" });
    } finally {
      setIsGeneratingPillars(false);
    }
  };

  const handleSuggestAudio = async () => {
    if (!audioTopic) return;
    setIsSuggestingAudio(true);
    try {
      const vibe = await suggestAudioVibe(audioTopic);
      setAudioVibe(vibe);
      toast({ title: "Audio Vibe Suggested!" });
    } catch (error) {
      toast({ title: "Error", description: "Failed to suggest audio vibe.", variant: "destructive" });
    } finally {
      setIsSuggestingAudio(false);
    }
  };

  const handleAnalyzeCompetitor = async () => {
    if (!competitorPost) return;
    setIsAnalyzingCompetitor(true);
    try {
      const analysis = await analyzeCompetitorPost(competitorPost);
      setCompetitorAnalysis(analysis);
      toast({ title: "Competitor Analysis Complete!" });
    } catch (error) {
      toast({ title: "Error", description: "Failed to analyze competitor post.", variant: "destructive" });
    } finally {
      setIsAnalyzingCompetitor(false);
    }
  };

  const renderContent = () => {
    switch (activeTab) {
      case "writer":
        return (
          <div className="space-y-6">
            <div className="glass p-6 rounded-2xl border border-border/50">
              <div className="bg-gradient-to-r from-amber-500/10 via-rose-500/10 to-pink-500/10 border border-rose-500/20 p-4 rounded-xl mb-4 flex items-center gap-3">
                <span className="bg-gradient-to-r from-[#f09433] via-[#dc2743] to-[#bc1888] text-white px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider shadow-xs">Step 1</span>
                <h2 className="text-lg font-bold flex items-center gap-2 text-foreground">
                  <PenTool className="w-5 h-5 text-rose-500" />
                  AI Caption Writer & Remixer
                </h2>
              </div>
              <p className="text-muted-foreground text-sm mb-4">
                Generate engaging Instagram captions with the right hashtags. Enter a topic to get started.
              </p>
              <div className="flex gap-3 mb-6">
                <input 
                  type="text" 
                  placeholder="What is your post or reel about?" 
                  className="flex-1 bg-background/50 border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                  value={postTopic}
                  onChange={(e) => setPostTopic(e.target.value)}
                />
                <button 
                  onClick={handleGenerateCaptions}
                  disabled={isGeneratingCaptions || !postTopic}
                  className="bg-gradient-to-r from-[#f09433] via-[#dc2743] to-[#bc1888] hover:opacity-95 text-white px-6 py-3 rounded-xl font-semibold text-sm transition-all shadow-sm shadow-rose-500/25 flex items-center gap-2 disabled:opacity-50"
                >
                  {isGeneratingCaptions ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  Generate
                </button>
              </div>

              {generatedCaptions.length > 0 && (
                <div className="grid md:grid-cols-2 gap-4 mb-8">
                  {generatedCaptions.map((caption, i) => (
                    <div key={i} className="p-4 rounded-xl bg-background/50 border border-border hover:border-rose-500/30 transition-colors group">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-xs font-bold text-rose-600 bg-rose-500/10 px-2 py-1 rounded-md">{caption.type}</span>
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1.5">
                          <button
                            onClick={() => handleSaveDraftToCalendar(caption.text)}
                            className="text-xs text-muted-foreground hover:text-rose-500 transition-all flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-rose-500/10"
                            title="Save as draft to Content Calendar"
                          >
                            <Calendar className="w-3 h-3" /> Save Draft
                          </button>
                          <button 
                            onClick={() => {
                              setEditorText(caption.text);
                              toast({ title: "Moved to Editor", description: "You can now edit or rewrite this caption." });
                            }}
                            className="text-xs text-muted-foreground hover:text-foreground transition-all flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-muted"
                          >
                            <PenTool className="w-3 h-3" /> Edit
                          </button>
                        </div>
                      </div>
                      <p className="text-sm line-clamp-4 whitespace-pre-wrap">{caption.text}</p>
                    </div>
                  ))}
                </div>
              )}

              <div className="border-t border-border/50 pt-6">
                <div className="bg-gradient-to-r from-amber-500/10 via-rose-500/10 to-pink-500/10 border border-rose-500/20 p-4 rounded-xl mb-4 flex items-center gap-3">
                  <span className="bg-gradient-to-r from-[#f09433] via-[#dc2743] to-[#bc1888] text-white px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider shadow-xs">Step 2</span>
                  <h3 className="text-lg font-bold flex items-center gap-2 text-foreground">
                    <Repeat className="w-5 h-5 text-rose-500" />
                    Editor & Remixer
                  </h3>
                </div>
                <div className="flex gap-2 mb-3">
                  <button onClick={() => handleRewrite("short")} disabled={isRewriting || !editorText} className="px-3 py-1.5 rounded-md bg-secondary text-xs font-medium hover:bg-secondary/80 transition-colors disabled:opacity-50">Short & Punchy</button>
                  <button onClick={() => handleRewrite("story")} disabled={isRewriting || !editorText} className="px-3 py-1.5 rounded-md bg-secondary text-xs font-medium hover:bg-secondary/80 transition-colors disabled:opacity-50">Story Mode</button>
                  <button onClick={() => handleRewrite("funny")} disabled={isRewriting || !editorText} className="px-3 py-1.5 rounded-md bg-secondary text-xs font-medium hover:bg-secondary/80 transition-colors disabled:opacity-50">Funny / Relatable</button>
                </div>
                <div className="relative">
                  {isRewriting && (
                    <div className="absolute inset-0 bg-background/50 backdrop-blur-sm flex items-center justify-center rounded-xl z-10">
                      <Loader2 className="w-6 h-6 animate-spin text-rose-500" />
                    </div>
                  )}
                  <textarea
                    value={editorText}
                    onChange={(e) => setEditorText(e.target.value)}
                    className="w-full h-48 bg-transparent border border-border/50 rounded-xl p-4 text-sm leading-relaxed resize-none focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                    placeholder="Paste a draft here to rewrite, or edit a generated caption..."
                  />
                </div>
                <div className="flex justify-end gap-2.5 mt-3">
                  <button 
                    onClick={() => handleOpenScheduler(editorText)}
                    disabled={!editorText}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-to-r from-[#f09433] via-[#dc2743] to-[#bc1888] hover:opacity-95 text-white text-sm font-semibold transition-all shadow-sm shadow-rose-500/20 disabled:opacity-50"
                  >
                    <Calendar className="h-4 w-4" />
                    Schedule in Calendar
                  </button>
                  <button 
                    onClick={() => {
                      navigator.clipboard.writeText(editorText);
                      toast({ title: "Copied!", description: "Caption copied to clipboard." });
                    }}
                    disabled={!editorText}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-secondary text-foreground text-sm font-medium hover:bg-secondary/80 transition-colors disabled:opacity-50"
                  >
                    <Copy className="h-4 w-4" />
                    Copy Caption
                  </button>
                </div>
              </div>
            </div>
          </div>
        );

      case "simulator":
        return (
          <div className="space-y-6">
            <div className="glass p-6 rounded-2xl border border-border/50">
              <h2 className="text-xl font-bold mb-2 flex items-center gap-2">
                <Target className="w-5 h-5 text-pink-500" />
                Algorithm Simulator
              </h2>
              <p className="text-muted-foreground text-sm mb-6">
                Test your caption against the Instagram algorithm. See predicted reach and get suggestions for improvement.
              </p>
              
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <textarea
                    value={simulatorText}
                    onChange={(e) => setSimulatorText(e.target.value)}
                    className="w-full h-40 bg-background/50 border border-border rounded-xl p-4 text-sm leading-relaxed resize-none focus:outline-none focus:ring-2 focus:ring-pink-500/40 mb-4"
                    placeholder="Paste your caption here to test it against the algorithm..."
                  />
                  <button 
                    onClick={handleSimulate}
                    disabled={isSimulating || !simulatorText}
                    className="w-full bg-gradient-to-r from-[#f09433] via-[#dc2743] to-[#bc1888] hover:opacity-95 text-white px-6 py-3 rounded-xl font-semibold text-sm transition-all shadow-sm shadow-rose-500/25 flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isSimulating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                    Run Simulation
                  </button>
                </div>

                <div className="bg-secondary/30 rounded-xl p-6 border border-border/50 flex flex-col justify-center">
                  {simulationResult ? (
                    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
                      <div className="text-center">
                        <div className="text-4xl font-black text-rose-500 mb-1">{simulationResult.score}/100</div>
                        <div className="text-xs text-muted-foreground uppercase tracking-wider font-bold">Algorithmic Score</div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="bg-background/50 p-3 rounded-lg text-center border border-border/50">
                          <div className="text-lg font-bold">{simulationResult.reach}</div>
                          <div className="text-xs text-muted-foreground">Est. Reach</div>
                        </div>
                        <div className="bg-background/50 p-3 rounded-lg text-center border border-border/50">
                          <div className="text-lg font-bold">{simulationResult.engagement}</div>
                          <div className="text-xs text-muted-foreground">Est. Engagement</div>
                        </div>
                      </div>
                      <div className="bg-rose-500/10 text-rose-500 p-3 rounded-lg text-sm flex items-start gap-2">
                        <Lightbulb className="w-4 h-4 shrink-0 mt-0.5" />
                        <p>{simulationResult.feedback}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center text-muted-foreground flex flex-col items-center">
                      <Target className="w-12 h-12 mb-3 opacity-20" />
                      <p className="text-sm">Run a simulation to see predicted performance metrics.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );

      case "threads":
        return (
          <div className="space-y-6">
            <div className="glass p-6 rounded-2xl border border-border/50">
              <h2 className="text-xl font-bold mb-2 flex items-center gap-2">
                <MessageCircle className="w-5 h-5 text-rose-500" />
                Threads Assist
              </h2>
              <p className="text-muted-foreground text-sm mb-6">
                Generate viral-style threads, optimize your hooks, and simulate engagement.
              </p>
              
              <div className="space-y-6">
                {/* Thread Generator */}
                <div className="bg-background/50 p-4 rounded-xl border border-border">
                  <h3 className="text-sm font-bold mb-3">Generate Threads</h3>
                  <div className="flex gap-3">
                    <input 
                      type="text" 
                      placeholder="What is your thread about?" 
                      className="flex-1 bg-background border border-border rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                      value={threadTopic}
                      onChange={(e) => setThreadTopic(e.target.value)}
                    />
                    <button 
                      onClick={handleGenerateThreads}
                      disabled={isGeneratingThreads || !threadTopic}
                      className="bg-gradient-to-r from-[#f09433] via-[#dc2743] to-[#bc1888] hover:opacity-95 text-white px-4 py-2 rounded-xl font-semibold text-sm transition-all shadow-sm shadow-rose-500/25 flex items-center gap-2 disabled:opacity-50"
                    >
                      {isGeneratingThreads ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                      Generate
                    </button>
                  </div>
                  {generatedThreads.length > 0 && (
                    <div className="mt-4 space-y-3">
                      {generatedThreads.map((thread, i) => (
                        <div key={i} className="p-3 rounded-lg bg-background border border-border text-sm whitespace-pre-wrap">
                          <span className="text-xs font-bold text-rose-500 block mb-1">{thread.type}</span>
                          {thread.text}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Hook Optimizer & Simulator */}
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="bg-background/50 p-4 rounded-xl border border-border">
                    <h3 className="text-sm font-bold mb-3">Optimize Hook</h3>
                    <textarea
                      value={threadHook}
                      onChange={(e) => setThreadHook(e.target.value)}
                      className="w-full h-24 bg-background border border-border rounded-xl p-3 text-sm mb-3 focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                      placeholder="Paste your thread hook here..."
                    />
                    <button 
                      onClick={handleOptimizeHook}
                      disabled={isOptimizingHook || !threadHook}
                      className="w-full bg-secondary hover:bg-secondary/80 text-secondary-foreground px-4 py-2 rounded-xl font-medium text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50 mb-2"
                    >
                      {isOptimizingHook ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                      Optimize Hook
                    </button>
                    {optimizedHook && (
                      <div className="p-3 rounded-lg bg-rose-500/10 text-rose-500 text-sm mt-2">
                        {optimizedHook}
                      </div>
                    )}
                  </div>

                  <div className="bg-background/50 p-4 rounded-xl border border-border">
                    <h3 className="text-sm font-bold mb-3">Simulate Algorithm</h3>
                    <button 
                      onClick={handleSimulateThread}
                      disabled={isSimulatingThread || !threadHook}
                      className="w-full bg-secondary hover:bg-secondary/80 text-secondary-foreground px-4 py-2 rounded-xl font-medium text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50 mb-4"
                    >
                      {isSimulatingThread ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                      Run Simulation
                    </button>
                    {threadSimResult && (
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between"><span>Score:</span> <span className="font-bold text-rose-500">{threadSimResult.score}/100</span></div>
                        <div className="flex justify-between"><span>Reach:</span> <span>{threadSimResult.reach}</span></div>
                        <div className="flex justify-between"><span>Engagement:</span> <span>{threadSimResult.engagement}</span></div>
                        <p className="text-xs text-muted-foreground mt-2">{threadSimResult.feedback}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      case "scheduler":
        return (
          <div className="space-y-6">
            <div className="glass p-6 rounded-2xl border border-border/50">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-bold mb-1 flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-rose-500" />
                    Smart Scheduler
                  </h2>
                  <p className="text-muted-foreground text-sm">
                    Post at the perfect time. AI determines when your followers are most active.
                  </p>
                </div>
                <button 
                  onClick={() => handleOpenScheduler("New Instagram Post")}
                  className="bg-gradient-to-r from-[#f09433] via-[#dc2743] to-[#bc1888] hover:opacity-95 text-white px-4 py-2 rounded-lg font-semibold text-sm transition-all shadow-sm shadow-rose-500/25 flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  New Post
                </button>
              </div>

              <div className="space-y-3">
                {scheduledPosts.map((post, i) => (
                  <div key={i} className="p-4 rounded-xl bg-background/50 border border-border flex items-center justify-between group">
                    <div className="flex-1 pr-4">
                      <div className="flex items-center gap-2 mb-1">
                        {post.type === "Reel" ? <Video className="w-4 h-4 text-rose-500" /> : <ImageIcon className="w-4 h-4 text-amber-500" />}
                        <p className="text-sm font-medium truncate">{post.text}</p>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {post.time}</span>
                        <span className="text-rose-600 dark:text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded-full font-medium">{post.status}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button className="p-2 text-muted-foreground hover:text-foreground transition-colors rounded-md hover:bg-secondary">
                        <PenTool className="w-4 h-4" />
                      </button>
                      <button className="p-2 text-muted-foreground hover:text-destructive transition-colors rounded-md hover:bg-secondary">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      case "reels":
        return (
          <div className="space-y-6">
            <div className="glass p-6 rounded-2xl border border-border/50">
              <h2 className="text-xl font-bold mb-2 flex items-center gap-2">
                <Video className="w-5 h-5 text-rose-500" />
                Reels Script Generator
              </h2>
              <p className="text-muted-foreground text-sm mb-6">
                Generate highly engaging short-form video scripts with hooks, visual cues, and audio suggestions.
              </p>
              
              <div className="flex gap-3 mb-6">
                <input 
                  type="text" 
                  placeholder="What is your Reel about?" 
                  className="flex-1 bg-background/50 border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                  value={reelsTopic}
                  onChange={(e) => setReelsTopic(e.target.value)}
                />
                <button 
                  onClick={handleGenerateReels}
                  disabled={isGeneratingReels || !reelsTopic}
                  className="bg-gradient-to-r from-[#f09433] via-[#dc2743] to-[#bc1888] hover:opacity-95 text-white px-6 py-3 rounded-xl font-semibold text-sm transition-all shadow-sm shadow-rose-500/25 flex items-center gap-2 disabled:opacity-50"
                >
                  {isGeneratingReels ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  Generate Script
                </button>
              </div>

              {reelsScript.length > 0 && (
                <div className="space-y-4">
                  {reelsScript.map((part, i) => (
                    <div key={i} className="p-4 rounded-xl bg-background/50 border border-border flex flex-col md:flex-row gap-4">
                      <div className="flex-1">
                        <span className="text-xs font-bold text-rose-500 uppercase tracking-wider mb-1 block">Visual Action</span>
                        <p className="text-sm">{part.visual}</p>
                      </div>
                      <div className="flex-1">
                        <span className="text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider mb-1 block">Audio / Script</span>
                        <p className="text-sm font-medium">"{part.audio}"</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );

      case "carousel":
        return (
          <div className="space-y-6">
            <div className="glass p-6 rounded-2xl border border-border/50">
              <h2 className="text-xl font-bold mb-2 flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-rose-500" />
                Carousel Builder
              </h2>
              <p className="text-muted-foreground text-sm mb-6">
                Plan out a 5-8 slide educational or storytelling carousel to maximize saves and shares.
              </p>
              
              <div className="flex gap-3 mb-6">
                <input 
                  type="text" 
                  placeholder="What is your carousel topic?" 
                  className="flex-1 bg-background/50 border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                  value={carouselTopic}
                  onChange={(e) => setCarouselTopic(e.target.value)}
                />
                <button 
                  onClick={handleGenerateCarousel}
                  disabled={isGeneratingCarousel || !carouselTopic}
                  className="bg-gradient-to-r from-[#f09433] via-[#dc2743] to-[#bc1888] hover:opacity-95 text-white px-6 py-3 rounded-xl font-semibold text-sm transition-all shadow-sm shadow-rose-500/25 flex items-center gap-2 disabled:opacity-50"
                >
                  {isGeneratingCarousel ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  Build Outline
                </button>
              </div>

              {carouselSlides.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {carouselSlides.map((slide, i) => (
                    <div key={i} className="p-4 rounded-xl bg-background/50 border border-border relative">
                      <div className="absolute -top-3 -left-3 w-8 h-8 bg-gradient-to-r from-[#f09433] via-[#dc2743] to-[#bc1888] text-white rounded-full flex items-center justify-center font-bold text-sm shadow-md">
                        {slide.slideNumber}
                      </div>
                      <div className="mt-2 space-y-3">
                        <div>
                          <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1 block">Slide Text</span>
                          <p className="text-sm font-medium">{slide.text}</p>
                        </div>
                        <div className="pt-3 border-t border-border/50">
                          <span className="text-xs font-bold text-rose-500 uppercase tracking-wider mb-1 block">Visual Idea</span>
                          <p className="text-xs text-muted-foreground">{slide.visualIdea}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );

      case "seo":
        return (
          <div className="space-y-6">
            <div className="glass p-6 rounded-2xl border border-border/50">
              <h2 className="text-xl font-bold mb-2 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-rose-500" />
                IG SEO & Hashtags
              </h2>
              <p className="text-muted-foreground text-sm mb-6">
                Optimize your posts for the Instagram Explore page with targeted keywords, alt text, and hashtags.
              </p>
              
              <div className="flex gap-3 mb-6">
                <input 
                  type="text" 
                  placeholder="Describe your post content..." 
                  className="flex-1 bg-background/50 border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                  value={seoTopic}
                  onChange={(e) => setSeoTopic(e.target.value)}
                />
                <button 
                  onClick={handleGenerateSeo}
                  disabled={isGeneratingSeo || !seoTopic}
                  className="bg-gradient-to-r from-[#f09433] via-[#dc2743] to-[#bc1888] hover:opacity-95 text-white px-6 py-3 rounded-xl font-semibold text-sm transition-all shadow-sm shadow-rose-500/25 flex items-center gap-2 disabled:opacity-50"
                >
                  {isGeneratingSeo ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  Optimize
                </button>
              </div>

              {seoResult && (
                <div className="space-y-6">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-background/50 border border-border">
                      <h3 className="text-sm font-bold mb-3 flex items-center gap-2">
                        <Target className="w-4 h-4 text-rose-500" />
                        Target Keywords
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {seoResult.keywords.map((kw, i) => (
                          <span key={i} className="px-2.5 py-1 rounded-md bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-medium border border-rose-500/20">
                            {kw}
                          </span>
                        ))}
                      </div>
                      <p className="text-xs text-muted-foreground mt-3">Include these naturally in your caption and on-screen text.</p>
                    </div>
                    
                    <div className="p-4 rounded-xl bg-background/50 border border-border">
                      <h3 className="text-sm font-bold mb-3 flex items-center gap-2">
                        <ImageIcon className="w-4 h-4 text-rose-500" />
                        Alt Text Suggestion
                      </h3>
                      <p className="text-sm bg-secondary/50 p-3 rounded-lg border border-border/50">
                        {seoResult.altTextIdea}
                      </p>
                      <p className="text-xs text-muted-foreground mt-3">Add this in Advanced Settings &gt; Write Alt Text.</p>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-background/50 border border-border">
                    <div className="flex justify-between items-center mb-3">
                      <h3 className="text-sm font-bold flex items-center gap-2">
                        <Activity className="w-4 h-4 text-pink-500" />
                        Hashtag Strategy
                      </h3>
                      <button 
                        onClick={() => {
                          navigator.clipboard.writeText(seoResult.hashtags.join(" "));
                          toast({ title: "Copied!", description: "Hashtags copied to clipboard." });
                        }}
                        className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
                      >
                        <Copy className="w-3 h-3" /> Copy All
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {seoResult.hashtags.map((tag, i) => (
                        <span key={i} className="text-sm text-muted-foreground hover:text-pink-500 cursor-pointer transition-colors">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        );

      case "story":
        return (
          <div className="space-y-6">
            <div className="glass p-6 rounded-2xl border border-border/50">
              <h2 className="text-xl font-bold mb-2 flex items-center gap-2">
                <Play className="w-5 h-5 text-rose-500" />
                Story Sequence Architect
              </h2>
              <p className="text-muted-foreground text-sm mb-6">
                Build a 4-part story arc to maximize retention and conversions.
              </p>
              
              <div className="flex gap-3 mb-6">
                <input 
                  type="text" 
                  placeholder="What is your story about?" 
                  className="flex-1 bg-background/50 border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                  value={storyTopic}
                  onChange={(e) => setStoryTopic(e.target.value)}
                />
                <button 
                  onClick={handleGenerateStory}
                  disabled={isGeneratingStory || !storyTopic}
                  className="bg-gradient-to-r from-[#f09433] via-[#dc2743] to-[#bc1888] hover:opacity-95 text-white px-6 py-3 rounded-xl font-semibold text-sm transition-all shadow-sm shadow-rose-500/25 flex items-center gap-2 disabled:opacity-50"
                >
                  {isGeneratingStory ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  Generate Sequence
                </button>
              </div>

              {storySequence.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {storySequence.map((slide, i) => (
                    <div key={i} className="p-4 rounded-xl bg-background/50 border border-border relative">
                      <div className="absolute -top-3 -left-3 w-8 h-8 bg-gradient-to-r from-[#f09433] via-[#dc2743] to-[#bc1888] text-white rounded-full flex items-center justify-center font-bold text-sm shadow-md">
                        {slide.slide}
                      </div>
                      <div className="mt-2 space-y-3">
                        <div>
                          <span className="text-xs font-bold text-rose-500 uppercase tracking-wider mb-1 block">{slide.type}</span>
                          <p className="text-sm font-medium">{slide.content}</p>
                        </div>
                        <div className="pt-3 border-t border-border/50">
                          <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1 block">Visual Idea</span>
                          <p className="text-xs text-muted-foreground">{slide.visual}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );

      case "pillars":
        return (
          <div className="space-y-6">
            <div className="glass p-6 rounded-2xl border border-border/50">
              <h2 className="text-xl font-bold mb-2 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-rose-500" />
                Content Pillar Matrix
              </h2>
              <p className="text-muted-foreground text-sm mb-6">
                Define your core content pillars and get specific post ideas for your niche.
              </p>
              
              <div className="flex gap-3 mb-6">
                <input 
                  type="text" 
                  placeholder="What is your niche? (e.g., Fitness Coach)" 
                  className="flex-1 bg-background/50 border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                  value={pillarNiche}
                  onChange={(e) => setPillarNiche(e.target.value)}
                />
                <button 
                  onClick={handleGeneratePillars}
                  disabled={isGeneratingPillars || !pillarNiche}
                  className="bg-gradient-to-r from-[#f09433] via-[#dc2743] to-[#bc1888] hover:opacity-95 text-white px-6 py-3 rounded-xl font-semibold text-sm transition-all shadow-sm shadow-rose-500/25 flex items-center gap-2 disabled:opacity-50"
                >
                  {isGeneratingPillars ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  Generate Pillars
                </button>
              </div>

              {contentPillars.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {contentPillars.map((pillar, i) => (
                    <div key={i} className="p-4 rounded-xl bg-background/50 border border-border">
                      <h3 className="text-lg font-bold text-rose-500 mb-1">{pillar.pillar}</h3>
                      <p className="text-sm text-muted-foreground mb-4">{pillar.description}</p>
                      <div className="space-y-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-foreground">Post Ideas:</span>
                        <ul className="list-disc list-inside text-sm space-y-1">
                          {pillar.ideas.map((idea, j) => (
                            <li key={j} className="text-muted-foreground">{idea}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );

      case "audio":
        return (
          <div className="space-y-6">
            <div className="glass p-6 rounded-2xl border border-border/50">
              <h2 className="text-xl font-bold mb-2 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-rose-500" />
                Audio Vibe Matcher
              </h2>
              <p className="text-muted-foreground text-sm mb-6">
                Find the perfect audio vibe for your Reel based on your topic.
              </p>
              
              <div className="flex gap-3 mb-6">
                <input 
                  type="text" 
                  placeholder="What is your Reel about?" 
                  className="flex-1 bg-background/50 border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                  value={audioTopic}
                  onChange={(e) => setAudioTopic(e.target.value)}
                />
                <button 
                  onClick={handleSuggestAudio}
                  disabled={isSuggestingAudio || !audioTopic}
                  className="bg-gradient-to-r from-[#f09433] via-[#dc2743] to-[#bc1888] hover:opacity-95 text-white px-6 py-3 rounded-xl font-semibold text-sm transition-all shadow-sm shadow-rose-500/25 flex items-center gap-2 disabled:opacity-50"
                >
                  {isSuggestingAudio ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  Suggest Vibe
                </button>
              </div>

              {audioVibe && (
                <div className="p-6 rounded-xl bg-rose-500/10 border border-rose-500/20 text-center">
                  <h3 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-[#f09433] via-[#dc2743] to-[#bc1888] mb-2">
                    {audioVibe.vibe}
                  </h3>
                  <p className="text-sm text-foreground font-medium">{audioVibe.suggestion}</p>
                </div>
              )}
            </div>
          </div>
        );

      case "competitor":
        return (
          <div className="space-y-6">
            <div className="glass p-6 rounded-2xl border border-border/50">
              <h2 className="text-xl font-bold mb-2 flex items-center gap-2">
                <Activity className="w-5 h-5 text-rose-500" />
                Competitor Analysis
              </h2>
              <p className="text-muted-foreground text-sm mb-6">
                Break down a viral post and learn how to recreate its success.
              </p>
              
              <div className="space-y-4 mb-6">
                <textarea
                  value={competitorPost}
                  onChange={(e) => setCompetitorPost(e.target.value)}
                  className="w-full h-32 bg-background/50 border border-border rounded-xl p-4 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                  placeholder="Paste the text or description of a competitor's viral post here..."
                />
                <button 
                  onClick={handleAnalyzeCompetitor}
                  disabled={isAnalyzingCompetitor || !competitorPost}
                  className="w-full bg-gradient-to-r from-[#f09433] via-[#dc2743] to-[#bc1888] hover:opacity-95 text-white px-6 py-3 rounded-xl font-semibold text-sm transition-all shadow-sm shadow-rose-500/25 flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isAnalyzingCompetitor ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  Analyze Post
                </button>
              </div>

              {competitorAnalysis && (
                <div className="space-y-6">
                  <div className="p-4 rounded-xl bg-background/50 border border-border">
                    <h3 className="text-sm font-bold mb-2 text-rose-500">Why it works</h3>
                    <p className="text-sm whitespace-pre-wrap">{competitorAnalysis.analysis}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-background/50 border border-border">
                    <h3 className="text-sm font-bold mb-3 text-rose-600 dark:text-rose-400">How to recreate it</h3>
                    <ul className="space-y-2">
                      {competitorAnalysis.recreationIdeas.map((idea, i) => (
                        <li key={i} className="text-sm flex gap-2">
                          <span className="text-rose-500 font-bold">{i + 1}.</span>
                          <span>{idea}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      
      <div className="flex-1 flex pt-20">
        {/* Sidebar */}
        <aside className="w-72 border-r border-border/50 bg-card/30 hidden md:flex flex-col shrink-0">
          <div className="p-6">
            <div className="flex items-center gap-2.5 font-heading font-bold text-lg mb-8">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#f09433] via-[#dc2743] to-[#bc1888] flex items-center justify-center text-white shadow-sm shadow-rose-500/20">
                <Instagram className="w-5 h-5" />
              </div>
              <span>Insta Assist</span>
            </div>
            
            <nav className="space-y-1.5">
              {[
                { id: "writer", icon: PenTool, label: "AI Caption Writer" },
                { id: "reels", icon: Video, label: "Reels Script Gen" },
                { id: "carousel", icon: ImageIcon, label: "Carousel Builder" },
                { id: "story", icon: Play, label: "Story Architect" },
                { id: "pillars", icon: BarChart3, label: "Content Pillars" },
                { id: "audio", icon: Sparkles, label: "Audio Vibe Matcher" },
                { id: "competitor", icon: Activity, label: "Competitor Analysis" },
                { id: "seo", icon: TrendingUp, label: "IG SEO & Hashtags" },
                { id: "threads", icon: MessageCircle, label: "Threads Assist" },
                { id: "simulator", icon: Target, label: "Algorithm Simulator" },
                { id: "scheduler", icon: Calendar, label: "Smart Scheduler" },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
                    activeTab === item.id 
                      ? "bg-gradient-to-r from-[#f09433] via-[#dc2743] to-[#bc1888] text-white font-semibold shadow-sm shadow-rose-500/25 border border-transparent" 
                      : "bg-transparent text-muted-foreground hover:bg-secondary hover:text-foreground border border-transparent"
                  }`}
                >
                  <item.icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              ))}
            </nav>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-6 md:p-8 overflow-y-auto">
          <div className="max-w-4xl mx-auto">
            {renderContent()}
          </div>
        </main>
      </div>

      {/* Guided Multi-Step Scheduler Modal */}
      <GuidedScheduleModal
        isOpen={showGuidedScheduler}
        onClose={() => setShowGuidedScheduler(false)}
        initialPlatform="instagram"
        initialContent={schedulerContent}
        initialStep={2} // Direct to Date selection
        onScheduled={() => {
          setShowGuidedScheduler(false);
          toast({
            title: "Scheduled Successfully!",
            description: "Your post is queued in the Content Calendar.",
          });
        }}
      />
    </div>
  );
};

export default InstaAssistTool;
