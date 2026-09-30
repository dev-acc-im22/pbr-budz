import React, { useState, useEffect, useMemo } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Link, useNavigate } from "react-router-dom";
import {
  Calendar,
  Clock,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Check,
  Search,
  Plus,
  CalendarCheck,
  Zap,
  Sun,
  Sunset,
  Moon,
  Share2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import {
  Post,
  savePost,
  subscribeToAllPosts,
} from "@/services/firebaseService";
import {
  ConnectedChannel,
  SocialPlatformId,
  defaultChannels,
  getConnectedChannels,
} from "@/services/socialChannelsService";
import {
  LinkedInIcon,
  XIcon,
  InstagramIcon,
  YouTubeIcon,
  PinterestIcon,
  RedditIcon,
} from "@/components/channels/ChannelIcons";
import { toast } from "sonner";

export const SchedulePage: React.FC = () => {
  const navigate = useNavigate();

  // Wizard Step: 1 = Content, 2 = Platforms, 3 = Timing, 4 = Review, 5 = Success
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4 | 5>(1);

  // Data
  const [allPosts, setAllPosts] = useState<Post[]>([]);
  const [channels, setChannels] = useState<ConnectedChannel[]>(defaultChannels);

  // Step 1: Content State
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [platformFilter, setPlatformFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isCustomMode, setIsCustomMode] = useState(false);
  const [customTitle, setCustomTitle] = useState("");
  const [customContent, setCustomContent] = useState("");

  // Step 2: Platforms State
  const [selectedPlatforms, setSelectedPlatforms] = useState<SocialPlatformId[]>(["linkedin"]);
  const [isContentPreviewExpanded, setIsContentPreviewExpanded] = useState<boolean>(false);

  // Step 3: Date, Time & Queue Strategy State
  const [timingType, setTimingType] = useState<"preset" | "custom">("preset");
  const [selectedPresetIndex, setSelectedPresetIndex] = useState<number>(0);
  const [customDate, setCustomDate] = useState<string>(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split("T")[0];
  });
  const [customTime, setCustomTime] = useState<string>("08:15");
  const [autoFirstComment, setAutoFirstComment] = useState<boolean>(true);
  const [firstCommentText, setFirstCommentText] = useState<string>(
    "🔗 Read the full framework & breakdown here: https://brandpilot.ai/playbook"
  );
  const [isEvergreenQueue, setIsEvergreenQueue] = useState<boolean>(false);
  const [evergreenDays, setEvergreenDays] = useState<number>(60);

  // Submission State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [scheduledPostResult, setScheduledPostResult] = useState<Post | null>(null);

  // Subscribe to all posts from BrandPilot
  useEffect(() => {
    const unsub = subscribeToAllPosts((posts) => {
      setAllPosts(posts);
      setSelectedPost((prev) => prev || (posts.length > 0 ? posts[0] : null));
    });
    setChannels(getConnectedChannels());
    return () => unsub();
  }, []);

  // AI-recommended peak timing presets
  const peakTimingPresets = [
    {
      title: "Morning Commute",
      timeLabel: "Tomorrow · 8:15 AM",
      icon: Sun,
      color: "text-amber-500 bg-amber-500/10",
      targetNote: "Peak executive reading window",
      dateOffset: 1,
      time: "08:15",
    },
    {
      title: "Midday Surge",
      timeLabel: "Tomorrow · 12:30 PM",
      icon: Sun,
      color: "text-emerald-500 bg-emerald-500/10",
      targetNote: "High mobile scroll & thread engagement",
      dateOffset: 1,
      time: "12:30",
    },
    {
      title: "Evening Prime",
      timeLabel: "Tomorrow · 6:45 PM",
      icon: Sunset,
      color: "text-indigo-500 bg-indigo-500/10",
      targetNote: "Deep reading & bookmarking window",
      dateOffset: 1,
      time: "18:45",
    },
    {
      title: "Night Owl Recap",
      timeLabel: "Tomorrow · 9:15 PM",
      icon: Moon,
      color: "text-purple-500 bg-purple-500/10",
      targetNote: "Global tech & creator communities",
      dateOffset: 1,
      time: "21:15",
    },
  ];

  // Helper to get active scheduled Date object
  const getCalculatedScheduledDate = (): Date => {
    if (timingType === "preset") {
      const preset = peakTimingPresets[selectedPresetIndex];
      const d = new Date();
      d.setDate(d.getDate() + preset.dateOffset);
      const [h, m] = preset.time.split(":").map(Number);
      d.setHours(h, m, 0, 0);
      return d;
    } else {
      const [year, month, day] = customDate.split("-").map(Number);
      const [hours, minutes] = customTime.split(":").map(Number);
      const d = new Date(year, month - 1, day, hours, minutes, 0, 0);
      return d;
    }
  };

  // Toggle platform selection
  const togglePlatform = (id: SocialPlatformId) => {
    setSelectedPlatforms((prev) => {
      if (prev.includes(id)) {
        if (prev.length === 1) {
          toast.error("Keep at least one platform selected");
          return prev;
        }
        return prev.filter((p) => p !== id);
      } else {
        return [...prev, id];
      }
    });
  };

  const handleSelectAllPlatforms = () => {
    if (selectedPlatforms.length === channels.length) {
      setSelectedPlatforms(["linkedin"]);
    } else {
      setSelectedPlatforms(channels.map((c) => c.id));
    }
  };

  // Filter posts
  const filteredPosts = useMemo(() => {
    return allPosts.filter((post) => {
      const matchesPlatform = platformFilter === "all" || post.platform === platformFilter;
      const matchesSearch =
        !searchQuery ||
        post.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        post.content?.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesPlatform && matchesSearch;
    });
  }, [allPosts, platformFilter, searchQuery]);

  // Handle selecting content item and advancing directly to Select Target Platform screen
  const handleSelectContentAndProceed = (post: Post) => {
    setSelectedPost(post);
    if (post.platform && channels.some((c) => c.id === post.platform)) {
      setSelectedPlatforms([post.platform as SocialPlatformId]);
    }
    setCurrentStep(2);
  };

  // Effective content & title
  const effectiveTitle = isCustomMode
    ? customTitle || "Scheduled Post"
    : selectedPost?.title || "BrandPilot AI Post";
  const effectiveContent = isCustomMode
    ? customContent
    : selectedPost?.content || "";

  // Render Platform SVG icon
  const renderPlatformIcon = (platform: string, size = 18, className = "") => {
    switch (platform) {
      case "linkedin":
        return <LinkedInIcon size={size} className={className} />;
      case "x":
        return <XIcon size={size} className={className} />;
      case "instagram":
        return <InstagramIcon size={size} className={className} />;
      case "youtube":
        return <YouTubeIcon size={size} className={className} />;
      case "pinterest":
        return <PinterestIcon size={size} className={className} />;
      case "reddit":
        return <RedditIcon size={size} className={className} />;
      default:
        return <Sparkles className={`w-4 h-4 text-indigo-500 ${className}`} />;
    }
  };

  // Handle scheduling submission
  const handleConfirmSchedule = async (publishImmediately: boolean = false) => {
    if (!effectiveContent.trim()) {
      toast.error("Please select or write content to schedule.");
      setCurrentStep(1);
      return;
    }

    if (selectedPlatforms.length === 0) {
      toast.error("Please select at least one target platform.");
      setCurrentStep(2);
      return;
    }

    setIsSubmitting(true);
    const targetScheduledDate = getCalculatedScheduledDate();

    try {
      const primaryPlatform = selectedPlatforms[0];
      const channelInfo = channels.find((c) => c.id === primaryPlatform);

      const postToSave: Omit<Post, "id" | "authorUID" | "createdAt"> = {
        title: effectiveTitle,
        content: effectiveContent,
        platform: primaryPlatform,
        status: publishImmediately ? "published" : "scheduled",
        scheduledDate: publishImmediately ? null : targetScheduledDate,
        publishedAt: publishImmediately ? new Date() : null,
        firstComment: autoFirstComment ? firstCommentText : undefined,
        autoFirstComment: autoFirstComment,
        isEvergreen: isEvergreenQueue,
        evergreenDays: isEvergreenQueue ? evergreenDays : undefined,
        tags: selectedPost?.tags || ["BrandPilot", "Scheduled"],
        viralityScore: selectedPost?.viralityScore || 92,
        profileName: channelInfo?.displayName || "Alex Vance",
        profileHandle: channelInfo?.handle || "@alexvance",
        profileAvatar: channelInfo?.avatarUrl,
      };

      const result = await savePost(postToSave);

      // Multi-channel syndication
      if (selectedPlatforms.length > 1) {
        for (let i = 1; i < selectedPlatforms.length; i++) {
          const secondaryPlatform = selectedPlatforms[i];
          const secChannel = channels.find((c) => c.id === secondaryPlatform);
          await savePost({
            ...postToSave,
            platform: secondaryPlatform,
            profileName: secChannel?.displayName || "Creator",
            profileHandle: secChannel?.handle || "@creator",
            profileAvatar: secChannel?.avatarUrl,
          });
        }
      }

      const completedPost: Post = {
        ...postToSave,
        id: result.id,
        authorUID: "user",
        createdAt: new Date(),
      };

      setScheduledPostResult(completedPost);

      if (publishImmediately) {
        toast.success("Post published instantly across selected channels!");
      } else {
        toast.success(
          `Scheduled across ${selectedPlatforms.length} platform${
            selectedPlatforms.length > 1 ? "s" : ""
          }!`
        );
      }

      setCurrentStep(5);
    } catch (err) {
      console.error("Error scheduling post:", err);
      toast.error("Failed to schedule post.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col antialiased selection:bg-indigo-500/20">
      <Navbar />

      <main className="flex-1 pt-20 pb-16 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto w-full flex flex-col">
        {/* Top Header Boxed Strip */}
        <div className="mb-6 p-4 sm:p-5 rounded-2xl bg-card border border-border/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500/20 via-purple-500/20 to-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-500 shadow-2xs shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-bold tracking-tight text-foreground font-heading">
                  Schedule Content
                </h1>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                  Multi-Channel
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Select your BrandPilot creation, pick target platforms, and queue for optimal engagement.
              </p>
            </div>
          </div>

          {/* Stepper inside the strip */}
          {currentStep !== 5 && (
            <div className="flex items-center gap-1 sm:gap-2 bg-muted/40 p-1.5 rounded-xl border border-border/60 text-xs shrink-0 self-start md:self-auto">
              {[
                { num: 1, label: "Content" },
                { num: 2, label: "Platforms" },
                { num: 3, label: "Timing" },
                { num: 4, label: "Confirm" },
              ].map((step, idx) => {
                const isActive = currentStep === step.num;
                const isDone = currentStep > step.num;

                return (
                  <button
                    key={step.num}
                    type="button"
                    onClick={() => {
                      if (isDone || isActive) setCurrentStep(step.num as 1 | 2 | 3 | 4);
                    }}
                    disabled={!isDone && !isActive}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-all ${
                      isActive
                        ? "bg-background text-foreground shadow-xs font-bold ring-1 ring-border/50"
                        : isDone
                        ? "text-foreground hover:bg-background/50 cursor-pointer"
                        : "text-muted-foreground/50 cursor-not-allowed"
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold ${
                        isActive
                          ? "bg-indigo-600 text-white"
                          : isDone
                          ? "bg-emerald-500 text-white"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {isDone ? <Check className="w-2.5 h-2.5" /> : step.num}
                    </span>
                    <span className="text-xs">{step.label}</span>
                    {idx < 3 && <span className="text-muted-foreground/30 ml-0.5">/</span>}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* STEP 1: Select Content (Containerized Boxed Section) */}
        {currentStep === 1 && (
          <div className="bg-card border border-border/80 rounded-2xl sm:rounded-3xl p-6 sm:p-7 shadow-sm space-y-4 animate-in fade-in-50 duration-200">
            {/* Segmented Selector & Search */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-1 bg-muted/40 rounded-xl border border-border/50 text-xs">
                <button
                  type="button"
                  onClick={() => setIsCustomMode(false)}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                    !isCustomMode
                      ? "bg-background text-foreground shadow-xs font-bold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  AI Creations ({allPosts.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsCustomMode(true);
                    if (!customTitle && selectedPost) {
                      setCustomTitle(selectedPost.title);
                      setCustomContent(selectedPost.content);
                    }
                  }}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${
                    isCustomMode
                      ? "bg-background text-foreground shadow-xs font-bold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Plus className="w-3 h-3" />
                  <span>Write Fresh</span>
                </button>
              </div>

              {!isCustomMode && (
                <div className="relative min-w-[220px]">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search creations..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 bg-card border border-border/60 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500/50"
                  />
                </div>
              )}
            </div>

            {/* Platform Filter Icon Strip (Unboxed icons, quiet) */}
            {!isCustomMode && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
                <button
                  type="button"
                  onClick={() => setPlatformFilter("all")}
                  className={`px-2.5 py-1 rounded-lg transition-colors font-medium ${
                    platformFilter === "all"
                      ? "bg-foreground text-background font-bold"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                  }`}
                >
                  All Channels
                </button>

                {[
                  { id: "linkedin", label: "LinkedIn" },
                  { id: "x", label: "X" },
                  { id: "instagram", label: "Instagram" },
                  { id: "youtube", label: "YouTube" },
                  { id: "pinterest", label: "Pinterest" },
                  { id: "reddit", label: "Reddit" },
                ].map((p) => {
                  const isActive = platformFilter === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPlatformFilter(p.id)}
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-colors font-medium ${
                        isActive
                          ? "bg-foreground text-background font-bold"
                          : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                      }`}
                    >
                      {renderPlatformIcon(p.id, 14)}
                      <span>{p.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Content Cards List */}
            {!isCustomMode ? (
              <div className="space-y-3">
                {filteredPosts.length === 0 ? (
                  <div className="py-12 text-center text-muted-foreground text-xs">
                    No posts found matching the filter.
                  </div>
                ) : (
                  filteredPosts.map((post) => {
                    const isSelected = selectedPost?.id === post.id;

                    return (
                      <div
                        key={post.id}
                        onClick={() => handleSelectContentAndProceed(post)}
                        className={`group p-4 rounded-xl border transition-all cursor-pointer text-left ${
                          isSelected
                            ? "bg-indigo-50/50 dark:bg-indigo-950/20 border-indigo-500/80 shadow-xs ring-1 ring-indigo-500/30"
                            : "bg-card border-border/50 hover:border-indigo-500/50 hover:shadow-xs hover:bg-muted/10"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3 mb-1.5">
                          <div className="flex items-center gap-2 min-w-0">
                            {renderPlatformIcon(post.platform, 16)}
                            <span className="text-xs font-bold text-foreground truncate">
                              {post.title}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 group-hover:translate-x-0.5 transition-transform">
                              <span>Select & Continue</span>
                              <ArrowRight className="w-3 h-3" />
                            </span>
                            <div
                              className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                                isSelected
                                  ? "bg-indigo-600 border-indigo-600 text-white"
                                  : "border-border/70 group-hover:border-indigo-500"
                              }`}
                            >
                              {isSelected ? <Check className="w-2.5 h-2.5" /> : <ArrowRight className="w-2.5 h-2.5 text-muted-foreground group-hover:text-indigo-600 sm:hidden" />}
                            </div>
                          </div>
                        </div>

                        <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed">
                          {post.content}
                        </p>

                        {/* Quiet Unboxed Metadata */}
                        <div className="flex items-center justify-between mt-2 pt-2 border-t border-border/30 text-[11px] text-muted-foreground">
                          <div className="flex items-center gap-2">
                            <span className="capitalize">{post.platform}</span>
                            <span aria-hidden="true">·</span>
                            <span>{post.content.length} chars</span>
                            {post.viralityScore && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                                  {post.viralityScore}% score
                                </span>
                              </>
                            )}
                          </div>
                          <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium sm:hidden">
                            Tap to continue →
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            ) : (
              /* Write Fresh Editor */
              <div className="bg-card border border-border/60 rounded-xl p-5 space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Post Title / Headline
                  </label>
                  <input
                    type="text"
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder="e.g. 5 Growth Frameworks We Tested"
                    className="w-full px-3.5 py-2 bg-background border border-border/70 rounded-lg text-xs font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500/50"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-foreground">
                      Post Content
                    </label>
                    <span className="text-[11px] text-muted-foreground font-mono">
                      {customContent.length} chars
                    </span>
                  </div>
                  <textarea
                    rows={9}
                    value={customContent}
                    onChange={(e) => setCustomContent(e.target.value)}
                    placeholder="Write your high-impact post here with line breaks and clear takeaways..."
                    className="w-full p-3.5 bg-background border border-border/70 rounded-lg text-xs leading-relaxed focus:outline-none focus:ring-1 focus:ring-indigo-500/50"
                  />
                </div>
              </div>
            )}

            {/* Step 1 Advance Button */}
            <div className="pt-4 border-t border-border/40 flex items-center justify-between">
              <div className="text-xs text-muted-foreground">
                Selected: <span className="font-semibold text-foreground">{effectiveTitle}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!effectiveContent.trim()) {
                    toast.error("Please select or write content.");
                    return;
                  }
                  setCurrentStep(2);
                }}
                className="py-2.5 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <span>Select Target Platforms</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Target Platforms Screen with Top Scheduled Content Strip and Containerized Platform Selection */}
        {currentStep === 2 && (
          <div className="space-y-5 animate-in fade-in-50 duration-200">
            {/* 1. TOP SECTION: Boxed Scheduled Content Strip */}
            <div className="bg-card dark:bg-zinc-900/90 border border-border/80 rounded-2xl p-4 sm:p-5 shadow-xs relative overflow-hidden group">
              {/* Subtle top decorative accent strip */}
              <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-500/20" />

              <div className="flex flex-col gap-3">
                {/* Strip Top Row: Tag, Word/Char Counts, Virality Score, and Actions */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    {/* Platform Tag / Icon */}
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 text-[11px] font-bold tracking-wide uppercase">
                      {renderPlatformIcon(selectedPost?.platform || "linkedin", 14)}
                      <span>Scheduled Content</span>
                    </div>

                    {/* Metadata Badges */}
                    <span className="text-xs text-muted-foreground font-mono">
                      {effectiveContent.length} chars
                    </span>
                    <span className="text-muted-foreground/40 text-xs">·</span>
                    <span className="text-xs text-muted-foreground">
                      {effectiveContent.split(/\s+/).filter(Boolean).length} words
                    </span>

                    {selectedPost?.viralityScore && (
                      <>
                        <span className="text-muted-foreground/40 text-xs">·</span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                          <Zap className="w-3 h-3 text-emerald-500" />
                          <span>{selectedPost.viralityScore}% Virality Score</span>
                        </span>
                      </>
                    )}
                  </div>

                  {/* Actions: Change Content + Expand/Collapse Snippet */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsContentPreviewExpanded(!isContentPreviewExpanded)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs text-muted-foreground hover:text-foreground font-medium transition-colors cursor-pointer"
                    >
                      <span>{isContentPreviewExpanded ? "Less preview" : "Full preview"}</span>
                      {isContentPreviewExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setCurrentStep(1)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-background hover:bg-muted text-xs font-semibold text-indigo-600 dark:text-indigo-400 border border-border/80 shadow-2xs transition-all hover:border-indigo-500/40 cursor-pointer"
                    >
                      <ArrowLeft className="w-3 h-3" />
                      <span>Change Content</span>
                    </button>
                  </div>
                </div>

                {/* Post Title */}
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-foreground font-heading tracking-tight leading-snug">
                    {effectiveTitle}
                  </h3>
                </div>

                {/* Post Content Excerpt */}
                <div className="relative rounded-xl bg-muted/30 dark:bg-zinc-800/40 border border-border/50 p-3 sm:p-3.5">
                  <p
                    className={`text-xs text-foreground/80 leading-relaxed font-normal whitespace-pre-line ${
                      isContentPreviewExpanded ? "" : "line-clamp-2"
                    }`}
                  >
                    {effectiveContent}
                  </p>
                </div>
              </div>
            </div>

            {/* 2. SECOND SECTION: Containerized Target Platforms Section */}
            <div className="bg-card dark:bg-zinc-900/90 border border-border/80 rounded-2xl sm:rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
              {/* Container Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/40">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-xs border border-indigo-500/20">
                      <Share2 className="w-3.5 h-3.5" />
                    </div>
                    <h2 className="text-base sm:text-lg font-bold text-foreground font-heading tracking-tight">
                      Select Target Platforms
                    </h2>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Choose one or more channels to syndicate and format your post across simultaneously.
                  </p>
                </div>

                <div className="flex items-center gap-3 self-start sm:self-auto">
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                    {selectedPlatforms.length} of {channels.length} Selected
                  </span>
                  <button
                    type="button"
                    onClick={handleSelectAllPlatforms}
                    className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 hover:underline cursor-pointer"
                  >
                    {selectedPlatforms.length === channels.length ? "Reset Selection" : "Select All Channels"}
                  </button>
                </div>
              </div>

              {/* Aesthetic Visual Platform Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {channels.map((channel) => {
                  const isSelected = selectedPlatforms.includes(channel.id);
                  const charCount = effectiveContent.length;
                  const isOverLimit = charCount > channel.charLimit;
                  const percent = Math.min(100, Math.round((charCount / channel.charLimit) * 100));

                  // Platform-specific aesthetic styles
                  const platformStyles: Record<
                    SocialPlatformId,
                    {
                      selectedCard: string;
                      accentDot: string;
                      badgeBg: string;
                      formatLabel: string;
                    }
                  > = {
                    linkedin: {
                      selectedCard:
                        "border-[#0a66c2]/80 bg-gradient-to-b from-[#0a66c2]/[0.06] to-background ring-1 ring-[#0a66c2]/30 shadow-md",
                      accentDot: "bg-[#0a66c2]",
                      badgeBg: "bg-[#0a66c2]/10 text-[#0a66c2] border-[#0a66c2]/20",
                      formatLabel: "Article & Post",
                    },
                    x: {
                      selectedCard:
                        "border-zinc-700 dark:border-zinc-400 bg-gradient-to-b from-zinc-500/[0.08] to-background ring-1 ring-zinc-500/30 shadow-md",
                      accentDot: "bg-zinc-800 dark:bg-zinc-200",
                      badgeBg: "bg-zinc-500/10 text-zinc-700 dark:text-zinc-300 border-zinc-500/20",
                      formatLabel: "Thread / Tweet",
                    },
                    instagram: {
                      selectedCard:
                        "border-[#e1306c]/80 bg-gradient-to-b from-[#e1306c]/[0.06] to-background ring-1 ring-[#e1306c]/30 shadow-md",
                      accentDot: "bg-[#e1306c]",
                      badgeBg: "bg-[#e1306c]/10 text-[#e1306c] border-[#e1306c]/20",
                      formatLabel: "Caption & Carousel",
                    },
                    youtube: {
                      selectedCard:
                        "border-[#ef4444]/80 bg-gradient-to-b from-[#ef4444]/[0.06] to-background ring-1 ring-[#ef4444]/30 shadow-md",
                      accentDot: "bg-[#ef4444]",
                      badgeBg: "bg-[#ef4444]/10 text-[#ef4444] border-[#ef4444]/20",
                      formatLabel: "Community Post",
                    },
                    pinterest: {
                      selectedCard:
                        "border-[#bd081c]/80 bg-gradient-to-b from-[#bd081c]/[0.06] to-background ring-1 ring-[#bd081c]/30 shadow-md",
                      accentDot: "bg-[#bd081c]",
                      badgeBg: "bg-[#bd081c]/10 text-[#bd081c] border-[#bd081c]/20",
                      formatLabel: "Idea Pin & Board",
                    },
                    reddit: {
                      selectedCard:
                        "border-[#ff4500]/80 bg-gradient-to-b from-[#ff4500]/[0.06] to-background ring-1 ring-[#ff4500]/30 shadow-md",
                      accentDot: "bg-[#ff4500]",
                      badgeBg: "bg-[#ff4500]/10 text-[#ff4500] border-[#ff4500]/20",
                      formatLabel: "Subreddit Discussion",
                    },
                  };

                  const currentStyle = platformStyles[channel.id];

                  return (
                    <div
                      key={channel.id}
                      onClick={() => togglePlatform(channel.id)}
                      className={`relative p-5 rounded-2xl border transition-all duration-200 cursor-pointer flex flex-col justify-between overflow-hidden group select-none ${
                        isSelected
                          ? currentStyle.selectedCard
                          : "bg-muted/15 border-border/60 opacity-80 hover:opacity-100 hover:bg-background hover:border-border hover:shadow-xs hover:-translate-y-0.5"
                      }`}
                    >
                      <div>
                        {/* Top: Icon, Account Details, Checkbox */}
                        <div className="flex items-start justify-between gap-3 mb-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-11 h-11 rounded-xl bg-card border border-border/70 flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-105 transition-transform">
                              {renderPlatformIcon(channel.id, 24)}
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-sm text-foreground flex items-center gap-1.5 truncate">
                                <span>{channel.name}</span>
                                <span
                                  className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block shrink-0"
                                  title="Account Connected & Verified"
                                />
                              </div>
                              <div className="text-[11px] text-muted-foreground truncate">
                                {channel.handle}
                              </div>
                            </div>
                          </div>

                          {/* Aesthetic Custom Checkbox */}
                          <div
                            className={`w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 transition-all ${
                              isSelected
                                ? "bg-indigo-600 border-indigo-600 text-white shadow-2xs scale-105"
                                : "border-border/80 group-hover:border-indigo-400 bg-background"
                            }`}
                          >
                            {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                          </div>
                        </div>

                        {/* Format Tag & Follower Count */}
                        <div className="flex items-center justify-between text-[11px] mb-3 pt-1">
                          <span className={`px-2 py-0.5 rounded-md font-semibold ${currentStyle.badgeBg}`}>
                            {currentStyle.formatLabel}
                          </span>
                          <span className="text-muted-foreground font-medium">
                            {channel.followerCount}
                          </span>
                        </div>

                        {/* Real-Time Capacity Gauge */}
                        <div className="space-y-1.5 pt-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-muted-foreground">Capacity</span>
                            <span
                              className={`font-mono font-semibold ${
                                isOverLimit && channel.id !== "x"
                                  ? "text-red-500"
                                  : "text-foreground"
                              }`}
                            >
                              {charCount} / {channel.charLimit}
                            </span>
                          </div>

                          <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                isOverLimit && channel.id !== "x"
                                  ? "bg-red-500"
                                  : percent > 85
                                  ? "bg-amber-500"
                                  : "bg-emerald-500"
                              }`}
                              style={{ width: `${percent}%` }}
                            />
                          </div>

                          {/* Character limit feedback or Auto-thread note */}
                          {isOverLimit ? (
                            channel.id === "x" ? (
                              <p className="text-[10px] text-indigo-600 dark:text-indigo-400 font-medium pt-0.5 flex items-center gap-1">
                                <Sparkles className="w-2.5 h-2.5" />
                                <span>Auto-thread enabled ({Math.ceil(charCount / 280)} tweets)</span>
                              </p>
                            ) : (
                              <p className="text-[10px] text-red-500 font-medium pt-0.5">
                                Exceeds {channel.charLimit} char limit
                              </p>
                            )
                          ) : (
                            <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium pt-0.5 flex items-center gap-1">
                              <span>✓ Fits platform limit</span>
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Best time hint */}
                      {channel.peakSlots && channel.peakSlots.length > 0 && (
                        <div className="mt-3 pt-2.5 border-t border-border/30 flex items-center justify-between text-[10px] text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3 text-muted-foreground/70" />
                            <span>Peak: {channel.peakSlots[0].time}</span>
                          </span>
                          <span className={isSelected ? "text-indigo-600 dark:text-indigo-400 font-bold" : ""}>
                            {isSelected ? "Queued" : "Click to select"}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Syndication Intelligence Banner */}
              <div className="p-3.5 rounded-xl bg-muted/30 border border-border/60 flex items-center gap-3 text-xs text-muted-foreground">
                <div className="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <span className="font-semibold text-foreground">Intelligent Channel Adaptation: </span>
                  Line breaks, hashtags, and formatting are tailored for each chosen social channel to maximize algorithm engagement.
                </div>
              </div>

              {/* Bottom Container Navigation */}
              <div className="flex items-center justify-between pt-4 border-t border-border/40">
                <button
                  type="button"
                  onClick={() => setCurrentStep(1)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Content</span>
                </button>

                <div className="flex items-center gap-3">
                  <span className="text-xs text-muted-foreground hidden sm:inline">
                    {selectedPlatforms.length} platform{selectedPlatforms.length > 1 ? "s" : ""} selected
                  </span>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(3)}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-indigo-500/20 transition-all cursor-pointer hover:shadow-lg"
                  >
                    <span>Proceed to Publishing Time</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: Timing & Strategy (Containerized Boxed Section) */}
        {currentStep === 3 && (
          <div className="bg-card border border-border/80 rounded-2xl sm:rounded-3xl p-6 sm:p-8 shadow-sm space-y-6 animate-in fade-in-50 duration-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border/30">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-foreground font-heading">
                  Publishing Time & Strategy
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Choose an AI peak engagement slot or specify an exact custom schedule.
                </p>
              </div>

              {/* Toggle Mode */}
              <div className="flex items-center gap-1 p-1 bg-muted/40 rounded-xl border border-border/50 text-xs shrink-0">
                <button
                  type="button"
                  onClick={() => setTimingType("preset")}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                    timingType === "preset"
                      ? "bg-background text-foreground shadow-xs font-bold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  AI Recommended
                </button>
                <button
                  type="button"
                  onClick={() => setTimingType("custom")}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                    timingType === "custom"
                      ? "bg-background text-foreground shadow-xs font-bold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Custom Time
                </button>
              </div>
            </div>

            {/* Time Slots Visual Grid */}
            {timingType === "preset" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {peakTimingPresets.map((preset, idx) => {
                  const isSelected = selectedPresetIndex === idx;
                  const IconComp = preset.icon;

                  return (
                    <div
                      key={preset.title}
                      onClick={() => setSelectedPresetIndex(idx)}
                      className={`p-4 rounded-xl border transition-all cursor-pointer flex items-start justify-between ${
                        isSelected
                          ? "bg-card border-indigo-500 shadow-xs ring-1 ring-indigo-500/20"
                          : "bg-muted/15 border-border/50 hover:bg-card"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${preset.color}`}>
                          <IconComp className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-bold text-xs text-foreground">
                            {preset.title}
                          </div>
                          <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 mt-0.5">
                            {preset.timeLabel}
                          </div>
                          <div className="text-[11px] text-muted-foreground mt-1">
                            {preset.targetNote}
                          </div>
                        </div>
                      </div>

                      <div
                        className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                          isSelected
                            ? "bg-indigo-600 border-indigo-600 text-white"
                            : "border-border/70"
                        }`}
                      >
                        {isSelected && <Check className="w-2.5 h-2.5" />}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-card border border-border/60 rounded-xl p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-foreground mb-1">
                      Publish Date
                    </label>
                    <input
                      type="date"
                      value={customDate}
                      onChange={(e) => setCustomDate(e.target.value)}
                      className="w-full px-3.5 py-2 bg-background border border-border/70 rounded-lg text-xs font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500/50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-foreground mb-1">
                      Publish Time
                    </label>
                    <input
                      type="time"
                      value={customTime}
                      onChange={(e) => setCustomTime(e.target.value)}
                      className="w-full px-3.5 py-2 bg-background border border-border/70 rounded-lg text-xs font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500/50"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Quiet Strategy Checkboxes */}
            <div className="pt-2 border-t border-border/30 space-y-3">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoFirstComment}
                  onChange={(e) => setAutoFirstComment(e.target.checked)}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 mt-0.5"
                />
                <div>
                  <div className="text-xs font-semibold text-foreground">
                    Auto First Comment (30s after post)
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    Drops resources or external links in the first comment to avoid algorithm penalty.
                  </div>
                  {autoFirstComment && (
                    <input
                      type="text"
                      value={firstCommentText}
                      onChange={(e) => setFirstCommentText(e.target.value)}
                      className="mt-2 w-full px-3 py-1.5 bg-card border border-border/60 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500/50"
                    />
                  )}
                </div>
              </label>

              <label className="flex items-start gap-3 cursor-pointer pt-2">
                <input
                  type="checkbox"
                  checked={isEvergreenQueue}
                  onChange={(e) => setIsEvergreenQueue(e.target.checked)}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 mt-0.5"
                />
                <div>
                  <div className="text-xs font-semibold text-foreground">
                    Evergreen Queue Recycling (60 days)
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    Automatically remixes fresh hooks with Gemini and re-queues if this post performs well.
                  </div>
                </div>
              </label>
            </div>

            {/* Navigation Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-border/40">
              <button
                type="button"
                onClick={() => setCurrentStep(2)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>

              <button
                type="button"
                onClick={() => setCurrentStep(4)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-xs transition-colors cursor-pointer"
              >
                <span>Review & Confirm</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: Review & Confirm (Clean, Uncluttered Summary Card) */}
        {currentStep === 4 && (
          <div className="max-w-2xl mx-auto w-full space-y-5 animate-in fade-in-50 duration-200 text-left">
            <div>
              <h2 className="text-lg font-bold text-foreground font-heading">
                Confirm Post Schedule
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Review your delivery parameters before adding to the publishing queue.
              </p>
            </div>

            {/* Clean Review Summary Card */}
            <div className="bg-card border border-border/70 rounded-xl p-5 space-y-4 shadow-xs">
              {/* Post Title & Snippet */}
              <div>
                <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1">
                  Post Content
                </span>
                <div className="text-xs font-bold text-foreground mb-1.5">{effectiveTitle}</div>
                <div className="text-xs text-muted-foreground leading-relaxed whitespace-pre-line bg-muted/20 p-3 rounded-lg border border-border/40 max-h-48 overflow-y-auto">
                  {effectiveContent}
                </div>
              </div>

              {/* Delivery Details Grid */}
              <div className="pt-3 border-t border-border/30 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-muted-foreground block mb-1">Target Networks</span>
                  <div className="flex items-center gap-2 flex-wrap">
                    {selectedPlatforms.map((p) => (
                      <span key={p} className="flex items-center gap-1 text-xs font-medium text-foreground">
                        {renderPlatformIcon(p, 16)}
                        <span className="capitalize">{p}</span>
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-muted-foreground block mb-1">Scheduled Time</span>
                  <div className="flex items-center gap-1.5 font-medium text-foreground">
                    <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                    <span>
                      {getCalculatedScheduledDate().toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                      })}{" "}
                      at{" "}
                      {getCalculatedScheduledDate().toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                </div>
              </div>

              {/* Extra Automation Options */}
              {(autoFirstComment || isEvergreenQueue) && (
                <div className="pt-3 border-t border-border/30 text-[11px] text-muted-foreground space-y-1">
                  {autoFirstComment && (
                    <div>
                      <span className="font-semibold text-foreground">Auto 1st Comment: </span>
                      <span>{firstCommentText}</span>
                    </div>
                  )}
                  {isEvergreenQueue && (
                    <div>
                      <span className="font-semibold text-foreground">Evergreen Queue: </span>
                      <span>Active (Remix & recycle in {evergreenDays} days)</span>
                    </div>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-3 border-t border-border/30 space-y-2">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleConfirmSchedule(false)}
                  className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <CalendarCheck className="w-4 h-4" />
                  <span>Confirm & Schedule Post</span>
                </button>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleConfirmSchedule(true)}
                  className="w-full py-2 px-3 rounded-xl border border-border hover:bg-muted text-xs text-foreground transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Zap className="w-3.5 h-3.5 text-amber-500" />
                  <span>Publish Immediately Now</span>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setCurrentStep(3)}
              className="w-full py-2 text-xs text-muted-foreground hover:text-foreground text-center"
            >
              ← Back to timing
            </button>
          </div>
        )}

        {/* STEP 5: Success State */}
        {currentStep === 5 && (
          <div className="max-w-md mx-auto py-12 text-center space-y-4 animate-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>

            <div>
              <h2 className="text-xl font-bold text-foreground font-heading">
                Content Scheduled
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                Your post will publish automatically across {selectedPlatforms.length} platform
                {selectedPlatforms.length > 1 ? "s" : ""}.
              </p>
            </div>

            <div className="flex items-center justify-center gap-2 pt-2">
              <Link
                to="/tools/scheduling-calendar"
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold shadow-xs"
              >
                View in Calendar
              </Link>
              <button
                type="button"
                onClick={() => {
                  setCurrentStep(1);
                  setIsCustomMode(false);
                  setCustomTitle("");
                  setCustomContent("");
                }}
                className="px-4 py-2 rounded-xl border border-border text-xs font-semibold hover:bg-muted"
              >
                Schedule Another
              </button>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default SchedulePage;
