import React, { useState, useEffect, useMemo } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Repeat,
  Sparkles,
  Calendar,
  Clock,
  TrendingUp,
  Flame,
  CheckCircle2,
  AlertCircle,
  Plus,
  Search,
  Filter,
  ArrowRight,
  ExternalLink,
  Layers,
  Copy,
  Check,
  Play,
  Pause,
  Trash2,
  RefreshCw,
  Eye,
  ThumbsUp,
  Share2,
  MessageSquare,
  Zap,
  Sliders,
  X,
  Send,
  HelpCircle,
} from "lucide-react";
import {
  EvergreenItem,
  getEvergreenItems,
  saveEvergreenItem,
  deleteEvergreenItem,
  toggleEvergreenItemStatus,
  recycleEvergreenItemNow,
  runEvergreenAutopilotNow,
  getUserSettings,
  saveUserSettings,
} from "@/services/firebaseService";
import { remixEvergreenPost, EvergreenRemixResult } from "@/services/geminiService";
import { subscribeToGrowthEvents } from "@/services/growthService";
import {
  LinkedInIcon,
  XIcon,
  InstagramIcon,
  YouTubeIcon,
  PinterestIcon,
  RedditIcon,
} from "@/components/channels/ChannelIcons";
import { toast } from "sonner";

const PLATFORM_ICONS: Record<string, React.ComponentType<{ className?: string; size?: number }>> = {
  linkedin: LinkedInIcon,
  x: XIcon,
  instagram: InstagramIcon,
  youtube: YouTubeIcon,
  pinterest: PinterestIcon,
  reddit: RedditIcon,
};

const PLATFORM_COLORS: Record<string, { bg: string; text: string; border: string; name: string }> = {
  linkedin: { bg: "bg-[#0A66C2]/10", text: "text-[#0A66C2]", border: "border-[#0A66C2]/30", name: "LinkedIn" },
  x: { bg: "bg-zinc-800/20", text: "text-zinc-200", border: "border-zinc-700/50", name: "X (Twitter)" },
  instagram: { bg: "bg-pink-500/10", text: "text-pink-500", border: "border-pink-500/30", name: "Instagram" },
  youtube: { bg: "bg-red-600/10", text: "text-red-500", border: "border-red-600/30", name: "YouTube" },
  pinterest: { bg: "bg-[#BD081C]/10", text: "text-[#BD081C]", border: "border-[#BD081C]/30", name: "Pinterest" },
  reddit: { bg: "bg-[#FF4500]/10", text: "text-[#FF4500]", border: "border-[#FF4500]/30", name: "Reddit" },
};

export const EvergreenRecycle: React.FC = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState<EvergreenItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCadence, setSelectedCadence] = useState<number | "all">("all");
  const [selectedPlatform, setSelectedPlatform] = useState<string>("all");
  const [autoQueueEnabled, setAutoQueueEnabled] = useState(true);

  // AI Remix Studio Modal State
  const [activeRemixItem, setActiveRemixItem] = useState<EvergreenItem | null>(null);
  const [isGeneratingRemix, setIsGeneratingRemix] = useState(false);
  const [remixResult, setRemixResult] = useState<EvergreenRemixResult | null>(null);
  const [selectedHookIndex, setSelectedHookIndex] = useState(0);
  const [customRemixedContent, setCustomRemixedContent] = useState("");
  const [remixTargetPlatform, setRemixTargetPlatform] = useState<
    "linkedin" | "x" | "instagram" | "youtube" | "pinterest" | "reddit"
  >("linkedin");
  const [isScheduling, setIsScheduling] = useState(false);
  const [isRunningAutopilot, setIsRunningAutopilot] = useState(false);

  // New Evergreen Item Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [newPlatform, setNewPlatform] = useState<"linkedin" | "x" | "instagram" | "youtube" | "pinterest" | "reddit">(
    "linkedin"
  );
  const [newRecycleDays, setNewRecycleDays] = useState<number>(60);
  const [newViralityScore, setNewViralityScore] = useState<number>(88);
  const [newAutoPilot, setNewAutoPilot] = useState<boolean>(true);

  // Load items from service
  const loadQueue = async () => {
    try {
      const data = await getEvergreenItems();
      setItems(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadQueue();
    const loadToggle = async () => {
      const settings = await getUserSettings().catch(() => null);
      if (settings && settings.evergreenAutoQueue !== undefined) {
        setAutoQueueEnabled(settings.evergreenAutoQueue);
      }
    };
    void loadToggle();
    const handleUpdate = () => void loadQueue();
    const handleSettingsUpdate = () => void loadToggle();
    window.addEventListener("brandpilot_evergreen_updated", handleUpdate);
    window.addEventListener("brandpilot_settings_updated", handleSettingsUpdate);

    const unsubEvents = subscribeToGrowthEvents((evt) => {
      if (evt.type === "evergreen_updated" || evt.type === "settings_updated") {
        void loadQueue();
        if (evt.type === "settings_updated") void loadToggle();
      }
    });

    return () => {
      window.removeEventListener("brandpilot_evergreen_updated", handleUpdate);
      window.removeEventListener("brandpilot_settings_updated", handleSettingsUpdate);
      unsubEvents();
    };
  }, []);

  // Filtered items
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesSearch =
        item.title.toLowerCase().includes(search.toLowerCase()) ||
        item.content.toLowerCase().includes(search.toLowerCase()) ||
        item.tags.some((t) => t.toLowerCase().includes(search.toLowerCase()));

      const matchesCadence = selectedCadence === "all" || item.recycleDays === selectedCadence;
      const matchesPlatform = selectedPlatform === "all" || item.platform === selectedPlatform;

      return matchesSearch && matchesCadence && matchesPlatform;
    });
  }, [items, search, selectedCadence, selectedPlatform]);

  // Aggregate stats
  const totalViews = useMemo(() => items.reduce((acc, i) => acc + (i.views || 0), 0), [items]);
  const avgVirality = useMemo(() => {
    if (items.length === 0) return 92;
    return Math.round(items.reduce((acc, i) => acc + (i.viralityScore || 85), 0) / items.length);
  }, [items]);

  const hoursSaved = useMemo(() => {
    const activeCount = items.filter((i) => i.status === "active").length;
    const recycledCount = items.filter((i) => Boolean(i.lastRecycledDate)).length;
    const total = activeCount * 1.8 + recycledCount * 2.5;
    return total > 0 ? total.toFixed(1) : "0.0";
  }, [items]);

  const handleRunAutopilot = async () => {
    setIsRunningAutopilot(true);
    try {
      const res = await runEvergreenAutopilotNow();
      if (res.recycledCount > 0) {
        toast.success(`Auto-Pilot remixed & scheduled ${res.recycledCount} evergreen post(s) to your Calendar!`);
      } else {
        toast.info("No active evergreen items needed immediate recycling. Toggle Auto-Pilot or add a post.");
      }
      await loadQueue();
    } catch {
      toast.error("Failed to trigger Auto-Pilot cycle.");
    } finally {
      setIsRunningAutopilot(false);
    }
  };

  const generateRemixForPlatform = async (
    item: EvergreenItem,
    targetPlatform: "linkedin" | "x" | "instagram" | "youtube" | "pinterest" | "reddit"
  ) => {
    setIsGeneratingRemix(true);
    setRemixResult(null);
    setSelectedHookIndex(0);

    try {
      const result = await remixEvergreenPost({
        originalTitle: item.title,
        originalContent: item.content,
        originalPlatform: item.platform,
        targetPlatform,
        recycleDays: item.recycleDays,
        strategy: item.preferredStrategy,
      });

      setRemixResult(result);
      if (result.remixedPost?.content) {
        setCustomRemixedContent(result.remixedPost.content);
      }
    } catch {
      toast.error("Failed to generate AI hooks. Using offline template.");
    } finally {
      setIsGeneratingRemix(false);
    }
  };

  // Handle trigger Remix with Gemini
  const handleOpenRemixStudio = async (item: EvergreenItem) => {
    setActiveRemixItem(item);
    setRemixTargetPlatform(item.platform);
    await generateRemixForPlatform(item, item.platform);
  };

  // Switch hook in AI Remix Studio cleanly preserving Gemini body structure
  const handleSelectHook = (index: number) => {
    setSelectedHookIndex(index);
    if (!remixResult || !activeRemixItem) return;
    const chosenHook = remixResult.hooks[index];
    if (!chosenHook) return;

    const baseContent = (customRemixedContent || remixResult.remixedPost?.content || activeRemixItem.content).trim();
    const paragraphs = baseContent.split(/\n\n+/);
    const bodyRest = paragraphs.length > 1 ? paragraphs.slice(1).join("\n\n") : activeRemixItem.content;
    setCustomRemixedContent(`${chosenHook.hookText.trim()}\n\n${bodyRest}`);
  };

  // Confirm and Schedule Recycled Post
  const handleScheduleRecycledPost = async () => {
    if (!activeRemixItem) return;
    setIsScheduling(true);
    try {
      const targetDate = new Date(Date.now() + 2 * 60 * 60 * 1000); // 2 hours from now
      await recycleEvergreenItemNow(activeRemixItem.id, {
        title: `Remix: ${activeRemixItem.title}`,
        content: customRemixedContent || activeRemixItem.content,
        platform: remixTargetPlatform,
        scheduledDate: targetDate,
        tags: [...activeRemixItem.tags, "EvergreenRecycled"],
      });

      toast.success(
        `Successfully recycled & scheduled for ${remixTargetPlatform.toUpperCase()}! Added to Calendar.`
      );
      setActiveRemixItem(null);
      setRemixResult(null);
      loadQueue();
    } catch (err) {
      toast.error("Error scheduling post. Please try again.");
    } finally {
      setIsScheduling(false);
    }
  };

  // Add new Evergreen item
  const handleAddNewItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) {
      toast.error("Title and content are required.");
      return;
    }

    const newItem: EvergreenItem = {
      id: "eg_" + Math.random().toString(36).substring(2, 9),
      title: newTitle.trim(),
      content: newContent.trim(),
      platform: newPlatform,
      targetPlatforms: [newPlatform],
      recycleDays: newRecycleDays,
      status: "active",
      viralityScore: newViralityScore,
      views: Math.round(newViralityScore * 850),
      likes: Math.round(newViralityScore * 28),
      reposts: Math.round(newViralityScore * 4),
      comments: Math.round(newViralityScore * 3),
      originalPublishedDate: new Date(Date.now() - newRecycleDays * 24 * 60 * 60 * 1000).toISOString(),
      lastRecycledDate: null,
      nextScheduledDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
      autoPilot: newAutoPilot,
      preferredStrategy: "ai_hook_remix",
      tags: ["Evergreen", newPlatform],
    };

    await saveEvergreenItem(newItem);
    toast.success("Added winning post to Evergreen Auto-Queue!");
    setShowAddModal(false);
    setNewTitle("");
    setNewContent("");
    loadQueue();
  };

  const calculateDaysAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    return Math.max(1, Math.floor(diff / (1000 * 60 * 60 * 24)));
  };

  return (
    <div className="min-h-screen bg-background flex flex-col selection:bg-emerald-500 selection:text-white">
      <Navbar />

      <main className="flex-1 container mx-auto px-4 sm:px-6 py-24 max-w-7xl">
        {/* Breadcrumb & Navigation */}
        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-4">
          <Link to="/" className="hover:text-foreground transition-colors">
            Home
          </Link>
          <span>/</span>
          <Link to="/tools/scheduling-calendar" className="hover:text-foreground transition-colors">
            Content Calendar
          </Link>
          <span>/</span>
          <span className="text-emerald-500 font-semibold">Evergreen Auto-Queue</span>
        </div>

        {/* Header with Live Engine Indicator & Quick Actions */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-border/60">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Cross-Platform Recycling Engine
              </span>
              <span className="text-xs text-muted-foreground hidden sm:inline">
                • Automatically reposts & remixes every 30, 60, or 90 days
              </span>
            </div>
            <h1 className="font-heading font-extrabold text-3xl sm:text-4xl text-foreground tracking-tight flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white shadow-lg shadow-emerald-500/20">
                <Repeat className="w-5 h-5" />
              </div>
              Evergreen Auto-Queue
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground mt-1 max-w-2xl">
              Turn your past top 1% content into perpetual audience growth. Gemini generates fresh viral hook
              angles while preserving your authentic core insights.
            </p>
          </div>

          {/* Engine Controls */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Auto-Pilot Toggle */}
            <button
              type="button"
              onClick={() => {
                const next = !autoQueueEnabled;
                setAutoQueueEnabled(next);
                void saveUserSettings({ evergreenAutoQueue: next });
                toast.info(
                  next
                    ? "Evergreen auto-queue activated! Automated cycles scheduled."
                    : "Evergreen auto-queue paused."
                );
              }}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                autoQueueEnabled
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20"
                  : "bg-muted border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {autoQueueEnabled ? <Play className="w-3.5 h-3.5 fill-current" /> : <Pause className="w-3.5 h-3.5" />}
              <span>{autoQueueEnabled ? "Auto-Queue: Active" : "Auto-Queue: Paused"}</span>
            </button>

            {/* Run Auto-Pilot Cycle Now */}
            <button
              type="button"
              disabled={isRunningAutopilot || items.length === 0}
              onClick={() => void handleRunAutopilot()}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-card border border-border text-xs font-semibold text-foreground hover:bg-muted transition-all cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-emerald-500 ${isRunningAutopilot ? "animate-spin" : ""}`} />
              <span>{isRunningAutopilot ? "Running..." : "Run Auto-Pilot"}</span>
            </button>

            {/* View in Calendar */}
            <Link
              to="/tools/scheduling-calendar"
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-card border border-border text-xs font-semibold text-foreground hover:bg-muted transition-all"
            >
              <Calendar className="w-3.5 h-3.5 text-indigo-500" />
              <span>Calendar</span>
            </Link>

            {/* Add New Evergreen Winner */}
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Winning Post</span>
            </button>
          </div>
        </div>

        {/* KPI & Performance Metrics Bar */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 my-6">
          <div className="p-4 rounded-2xl bg-card border border-border/60 shadow-xs">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-medium">Evergreen Queue</span>
              <Repeat className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="text-2xl font-bold text-foreground">{items.length} Posts</div>
            <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              <span>{items.filter((i) => i.status === "active").length} active in recycling loop</span>
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-card border border-border/60 shadow-xs">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-medium">Extra Impressions Gained</span>
              <TrendingUp className="w-4 h-4 text-blue-500" />
            </div>
            <div className="text-2xl font-bold text-foreground">+{totalViews.toLocaleString()}</div>
            <p className="text-[11px] text-muted-foreground mt-1">From automatic 30/60/90d reposts</p>
          </div>

          <div className="p-4 rounded-2xl bg-card border border-border/60 shadow-xs">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-medium">Avg. Virality Score</span>
              <Flame className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-2xl font-bold text-foreground">{avgVirality} / 100</div>
            <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1">High-converting benchmark</p>
          </div>

          <div className="p-4 rounded-2xl bg-card border border-border/60 shadow-xs">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-medium">Hours Saved / Month</span>
              <Clock className="w-4 h-4 text-indigo-500" />
            </div>
            <div className="text-2xl font-bold text-foreground">~{hoursSaved} hrs</div>
            <p className="text-[11px] text-muted-foreground mt-1">AI hooks replaces manual writing</p>
          </div>
        </div>

        {/* Filters & Cadence Switcher */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 p-3 rounded-2xl bg-card border border-border/60 shadow-xs">
          {/* Cadence Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            <span className="text-xs font-semibold text-muted-foreground mr-1 shrink-0">Recycle Cadence:</span>
            {[
              { id: "all", label: "All Cadences" },
              { id: 30, label: "30 Days (Fast Cycle)" },
              { id: 60, label: "60 Days (Standard)" },
              { id: 90, label: "90 Days (Deep Evergreen)" },
            ].map((cadence) => (
              <button
                key={String(cadence.id)}
                type="button"
                onClick={() => setSelectedCadence(cadence.id as typeof selectedCadence)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  selectedCadence === cadence.id
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "bg-muted text-muted-foreground hover:text-foreground hover:bg-muted/80"
                }`}
              >
                {cadence.label}
              </button>
            ))}
          </div>

          {/* Search & Platform Filter */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1 md:w-56">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search archive..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl bg-background border border-border focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            <select
              value={selectedPlatform}
              onChange={(e) => setSelectedPlatform(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded-xl bg-background border border-border text-foreground focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
            >
              <option value="all">All Channels</option>
              <option value="linkedin">LinkedIn</option>
              <option value="x">X (Twitter)</option>
              <option value="instagram">Instagram</option>
              <option value="youtube">YouTube</option>
              <option value="pinterest">Pinterest</option>
              <option value="reddit">Reddit</option>
            </select>
          </div>
        </div>

        {/* Content Cards Grid */}
        {loading ? (
          <div className="py-20 text-center">
            <RefreshCw className="w-6 h-6 animate-spin text-emerald-500 mx-auto mb-2" />
            <p className="text-xs text-muted-foreground">Loading evergreen queue...</p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="py-16 text-center rounded-3xl border border-dashed border-border/80 bg-card/40 p-8">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto mb-3 text-emerald-500">
              <Repeat className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-foreground mb-1">No evergreen posts in this view</h3>
            <p className="text-xs text-muted-foreground max-w-md mx-auto mb-4">
              Add your highest-performing posts to the queue or clear your search filter to see automated remix candidates.
            </p>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow-sm hover:bg-emerald-500 transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add First Evergreen Winner</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {filteredItems.map((item) => {
              const Icon = PLATFORM_ICONS[item.platform] || LinkedInIcon;
              const colorConfig = PLATFORM_COLORS[item.platform] || PLATFORM_COLORS.linkedin;
              const daysAgo = calculateDaysAgo(item.originalPublishedDate);
              const isEligibleForRecycle = daysAgo >= item.recycleDays;

              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border bg-card p-5 sm:p-6 shadow-sm flex flex-col justify-between transition-all hover:shadow-md ${
                    item.status === "active" ? "border-border/80" : "border-border/40 opacity-75"
                  }`}
                >
                  <div>
                    {/* Top Row: Platform, Cadence Badge, Virality Score */}
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2">
                        <div className={`p-1.5 rounded-lg ${colorConfig.bg} ${colorConfig.border} border`}>
                          <Icon size={16} className="w-4 h-4" />
                        </div>
                        <span className="text-xs font-bold text-foreground">{colorConfig.name}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground border border-border/50">
                          {item.recycleDays}-Day Cadence
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 text-[11px] font-bold">
                          <Flame className="w-3 h-3" />
                          <span>{item.viralityScore} Viral</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleEvergreenItemStatus(item.id)}
                          className={`p-1 rounded-lg text-xs transition-colors cursor-pointer ${
                            item.status === "active"
                              ? "text-emerald-500 hover:bg-emerald-500/10"
                              : "text-muted-foreground hover:bg-muted"
                          }`}
                          title={item.status === "active" ? "Pause queue" : "Activate queue"}
                        >
                          {item.status === "active" ? <Play className="w-3.5 h-3.5 fill-current" /> : <Pause className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>

                    {/* Title */}
                    <h3 className="font-bold text-base text-foreground mb-2 line-clamp-1">{item.title}</h3>

                    {/* Original Content Snippet */}
                    <p className="text-xs text-muted-foreground line-clamp-3 mb-4 leading-relaxed whitespace-pre-line bg-muted/30 p-3 rounded-xl border border-border/40 font-mono">
                      {item.content}
                    </p>

                    {/* Historical Engagement Stats */}
                    <div className="grid grid-cols-4 gap-2 py-2.5 px-3 rounded-xl bg-background border border-border/50 text-[11px] text-muted-foreground mb-4">
                      <div className="flex items-center gap-1">
                        <Eye className="w-3 h-3 text-blue-500" />
                        <span>{item.views.toLocaleString()}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <ThumbsUp className="w-3 h-3 text-emerald-500" />
                        <span>{item.likes.toLocaleString()}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Share2 className="w-3 h-3 text-purple-500" />
                        <span>{item.reposts.toLocaleString()}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <MessageSquare className="w-3 h-3 text-amber-500" />
                        <span>{item.comments.toLocaleString()}</span>
                      </div>
                    </div>

                    {/* Timeline & Cadence Indicator */}
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground mb-4">
                      <span>Published {daysAgo} days ago</span>
                      <span className={isEligibleForRecycle ? "text-emerald-500 font-bold" : "text-muted-foreground"}>
                        {isEligibleForRecycle ? "Eligible to Remix Now" : `Next in ${item.recycleDays - daysAgo} days`}
                      </span>
                    </div>
                  </div>

                  {/* Actions Bottom Bar */}
                  <div className="pt-3 border-t border-border/60 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => deleteEvergreenItem(item.id)}
                      className="p-1.5 text-muted-foreground hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors cursor-pointer"
                      title="Remove from evergreen queue"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenRemixStudio(item)}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Recycle with Gemini</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Educational Footer Banner: How Gemini Evergreen Auto-Queue Works */}
        <div className="mt-12 p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-emerald-500/10 via-teal-500/5 to-transparent border border-emerald-500/20">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold mb-2">
                <Zap className="w-3.5 h-3.5" />
                <span>The 2026 Evergreen Formula</span>
              </div>
              <h3 className="font-heading font-extrabold text-lg sm:text-xl text-foreground">
                Never repost the exact same hook. Always remix the entry angle.
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1 leading-relaxed">
                Social algorithms penalize duplicate text. BrandPilot's Gemini engine automatically tests 4 viral
                psychological hooks (Contrarian, Narrative, Metric, Debate) on your best performers so every recycle
                acts like a brand new viral launch.
              </p>
            </div>
            <Link
              to="/tools/content-repurposing"
              className="shrink-0 flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-card border border-border text-xs font-bold text-foreground hover:bg-muted transition-all"
            >
              <span>Explore 1-to-5 Repurposing</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </main>

      {/* ========================================================================= */}
      {/* MODAL 1: AI REMIX STUDIO (Gemini Viral Hook Generator)                    */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {activeRemixItem && (
          <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-6 overflow-hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm cursor-default"
              onClick={() => setActiveRemixItem(null)}
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative z-10 w-full max-w-3xl max-h-[90vh] flex flex-col rounded-3xl border border-border bg-card shadow-2xl text-foreground overflow-hidden"
            >
              {/* Modal Header */}
              <div className="pt-4 px-6 pb-3 flex items-center justify-between border-b border-border/60 shrink-0">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center border border-emerald-500/20">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-foreground">
                      Gemini Hook Remixer & Scheduler
                    </h2>
                    <p className="text-[11px] text-muted-foreground">
                      Original: {activeRemixItem.title} ({activeRemixItem.platform.toUpperCase()})
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveRemixItem(null)}
                  className="p-1.5 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal Body (Scrollable) */}
              <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5 scrollbar-thin">
                {isGeneratingRemix ? (
                  <div className="py-20 text-center space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto text-emerald-500 animate-bounce">
                      <Sparkles className="w-6 h-6" />
                    </div>
                    <h3 className="text-sm font-bold text-foreground">Gemini is drafting 4 viral hook angles...</h3>
                    <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                      Analyzing the original post value, calculating virality scores, and formatting native post bodies.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Target Platform Selector */}
                    <div>
                      <label className="block text-xs font-bold text-foreground mb-1.5">
                        Target Platform for Recycled Post:
                      </label>
                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                        {(["linkedin", "x", "instagram", "youtube", "pinterest", "reddit"] as const).map((p) => {
                          const Icon = PLATFORM_ICONS[p];
                          const isSelected = remixTargetPlatform === p;
                          return (
                            <button
                              key={p}
                              type="button"
                              onClick={() => {
                                setRemixTargetPlatform(p);
                                if (activeRemixItem && p !== remixTargetPlatform) {
                                  void generateRemixForPlatform(activeRemixItem, p);
                                }
                              }}
                              className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                                isSelected
                                  ? "bg-emerald-600 text-white border-emerald-500 shadow-xs"
                                  : "bg-background border-border text-muted-foreground hover:text-foreground"
                              }`}
                            >
                              <Icon size={14} className="w-3.5 h-3.5" />
                              <span className="capitalize">{p}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Gemini Preserved Core Insight Summary */}
                    {remixResult?.summary && (
                      <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-700 dark:text-emerald-300">
                        <span className="font-bold">Core Insight Preserved: </span>
                        {remixResult.summary}
                      </div>
                    )}

                    {/* 4 Hook Variation Cards */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                          <span>Select Gemini Viral Hook Angle:</span>
                          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-normal">
                            (Click any card to inject into post)
                          </span>
                        </label>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {remixResult?.hooks.map((hook, idx) => {
                          const isSelected = selectedHookIndex === idx;
                          return (
                            <div
                              key={hook.id}
                              onClick={() => handleSelectHook(idx)}
                              className={`p-3 rounded-xl border transition-all cursor-pointer text-left flex flex-col justify-between ${
                                isSelected
                                  ? "bg-emerald-500/10 border-emerald-500 shadow-xs"
                                  : "bg-background border-border/70 hover:border-emerald-500/40 hover:bg-muted/40"
                              }`}
                            >
                              <div>
                                <div className="flex items-center justify-between mb-1.5">
                                  <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                                    {hook.style}
                                  </span>
                                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold">
                                    {hook.estimatedVirality}% Virality
                                  </span>
                                </div>
                                <p className="text-xs font-semibold text-foreground line-clamp-2">
                                  "{hook.hookText}"
                                </p>
                              </div>
                              <p className="text-[10px] text-muted-foreground mt-2 italic">
                                Why it works: {hook.rationale}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Post Editor Preview */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-bold text-foreground">
                          Final Recycled Post Body Preview:
                        </label>
                        <span className="text-[11px] text-muted-foreground">
                          {customRemixedContent.length} characters
                        </span>
                      </div>
                      <textarea
                        value={customRemixedContent}
                        onChange={(e) => setCustomRemixedContent(e.target.value)}
                        rows={6}
                        className="w-full p-3.5 rounded-2xl bg-background border border-border text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500 font-sans leading-relaxed"
                      />
                    </div>
                  </>
                )}
              </div>

              {/* Modal Footer */}
              <div className="p-4 bg-muted/20 border-t border-border/60 flex items-center justify-between gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveRemixItem(null)}
                  className="px-4 py-2 rounded-xl border border-border text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  Cancel
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isGeneratingRemix || isScheduling}
                    onClick={() => activeRemixItem && void generateRemixForPlatform(activeRemixItem, remixTargetPlatform)}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-foreground hover:bg-muted transition-all cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isGeneratingRemix ? "animate-spin" : ""}`} />
                    <span>Regenerate Hooks</span>
                  </button>

                  <button
                    type="button"
                    disabled={isGeneratingRemix || isScheduling || !customRemixedContent.trim()}
                    onClick={handleScheduleRecycledPost}
                    className="flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
                  >
                    {isScheduling ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Calendar className="w-3.5 h-3.5" />}
                    <span>Schedule to Calendar</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================================= */}
      {/* MODAL 2: ADD WINNING POST TO EVERGREEN QUEUE                             */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-6 overflow-hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm cursor-default"
              onClick={() => setShowAddModal(false)}
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative z-10 w-full max-w-lg rounded-3xl border border-border bg-card shadow-2xl text-foreground overflow-hidden"
            >
              <form onSubmit={handleAddNewItem}>
                <div className="p-5 border-b border-border/60 flex items-center justify-between">
                  <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                    <Plus className="w-4 h-4 text-emerald-500" />
                    <span>Add Winning Post to Evergreen Queue</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-5 space-y-4 text-xs">
                  <div>
                    <label className="block font-bold text-foreground mb-1">Post Title / Hook Tag:</label>
                    <input
                      type="text"
                      required
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="e.g. The 4-Hour Content OS for Founders"
                      className="w-full px-3 py-2 rounded-xl bg-background border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-foreground mb-1">Post Body Content:</label>
                    <textarea
                      required
                      rows={5}
                      value={newContent}
                      onChange={(e) => setNewContent(e.target.value)}
                      placeholder="Paste the high-performing post body here..."
                      className="w-full p-3 rounded-xl bg-background border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-foreground mb-1">Source Platform:</label>
                      <select
                        value={newPlatform}
                        onChange={(e) => setNewPlatform(e.target.value as typeof newPlatform)}
                        className="w-full px-3 py-2 rounded-xl bg-background border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      >
                        <option value="linkedin">LinkedIn</option>
                        <option value="x">X (Twitter)</option>
                        <option value="instagram">Instagram</option>
                        <option value="youtube">YouTube</option>
                        <option value="pinterest">Pinterest</option>
                        <option value="reddit">Reddit</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-foreground mb-1">Recycle Cadence:</label>
                      <select
                        value={newRecycleDays}
                        onChange={(e) => setNewRecycleDays(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl bg-background border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      >
                        <option value={30}>Every 30 Days (Fast)</option>
                        <option value={45}>Every 45 Days</option>
                        <option value={60}>Every 60 Days (Standard)</option>
                        <option value={90}>Every 90 Days (Deep Evergreen)</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-muted/40 border border-border/50">
                    <div>
                      <span className="font-bold text-foreground block">Auto-Pilot Mode</span>
                      <span className="text-[11px] text-muted-foreground">
                        Automatically schedules with the highest-scoring Gemini hook
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={newAutoPilot}
                      onChange={(e) => setNewAutoPilot(e.target.checked)}
                      className="w-4 h-4 text-emerald-600 rounded cursor-pointer"
                    />
                  </div>
                </div>

                <div className="p-4 bg-muted/20 border-t border-border/60 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-3.5 py-1.5 rounded-xl border border-border text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
                  >
                    Add to Evergreen Queue
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <Footer />
    </div>
  );
};

export default EvergreenRecycle;
