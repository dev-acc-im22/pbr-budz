import React, { useState, useEffect, useMemo, useRef } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Link, useSearchParams } from "react-router-dom";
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
  Repeat,
  ChevronDown,
  ChevronUp,
  Loader2,
  Trash2,
  RefreshCw,
  PartyPopper,
  X,
  Lock,
  ShieldCheck,
  AlertTriangle,
  Link2,
  UserCheck,
  Fingerprint,
} from "lucide-react";
import {
  Post,
  savePost,
  subscribeToAllPosts,
  publishPostNow,
} from "@/services/firebaseService";
import {
  ConnectedChannel,
  SocialPlatformId,
  defaultChannels,
  subscribeToConnectedChannels,
} from "@/services/socialChannelsService";
import {
  repurposeForPlatforms,
  RepurposeTargetRequest,
  RepurposedPlatformDraft,
} from "@/services/geminiService";
import {
  BrandVoiceProfile,
  RecommendedSlot,
  RolePermissionSpec,
  SocialPlatform,
  TrackedLink,
  WorkspaceRole,
  createApprovalPortal,
  fetchBestTimes,
  fetchTeamState,
  fetchTrackedLinks,
  fetchVoiceProfiles,
  getApprovalPortalUrl,
  getShortLinkUrl,
  subscribeToGrowthEvents,
} from "@/services/growthService";
import {
  LinkedInIcon,
  XIcon,
  InstagramIcon,
  YouTubeIcon,
  PinterestIcon,
  RedditIcon,
} from "@/components/channels/ChannelIcons";
import { toast } from "sonner";
import ConfettiBurst from "@/components/ui/ConfettiBurst";

interface PostTypeOption {
  id: string;
  label: string;
  description: string;
  recommended?: boolean;
}

const PLATFORM_REPURPOSE_OPTIONS: Record<
  SocialPlatformId,
  { tagline: string; postTypes: PostTypeOption[] }
> = {
  x: {
    tagline: "280 chars per tweet · Convert long-form articles into threads or punchy takes",
    postTypes: [
      {
        id: "thread_tweet",
        label: "Thread / Tweet",
        description: "Convert the article into a numbered multi-tweet X thread (≤280 chars per tweet)",
        recommended: true,
      },
      {
        id: "single_tweet",
        label: "Single Punchy Tweet",
        description: "Distill the core takeaway into one standalone tweet under 280 characters",
      },
      {
        id: "hot_take",
        label: "Hot Take / Contrarian Hook",
        description: "Reframe the main thesis into a bold conversation-starter tweet",
      },
    ],
  },
  instagram: {
    tagline: "2,200 char limit · Storytelling captions, visual carousels & Reel scripts",
    postTypes: [
      {
        id: "caption_hashtags",
        label: "Caption & Hashtags",
        description: "Formatted Instagram storytelling caption with line breaks and niche hashtags",
        recommended: true,
      },
      {
        id: "carousel_slides",
        label: "Carousel Slide Deck",
        description: "Slide-by-slide cover hook, key takeaways, and CTA outline for a swipeable carousel",
      },
      {
        id: "reel_script",
        label: "Reel Script (30–45s)",
        description: "Spoken hook, visual cues, and rapid-fire CTA script for short-form video",
      },
    ],
  },
  youtube: {
    tagline: "5,000 char limit · Community Tab text updates, takeaways & discussion prompts",
    postTypes: [
      {
        id: "community_post",
        label: "Community Post",
        description: "Engage subscribers in the YouTube Community tab with a concise breakdown and discussion prompt",
        recommended: true,
      },
    ],
  },
  pinterest: {
    tagline: "500 char SEO limit · Searchable Idea Pins & keyword-rich descriptions",
    postTypes: [
      {
        id: "idea_pin",
        label: "Idea Pin & SEO Description",
        description: "Condense into an actionable, keyword-indexed Pin under 500 characters",
        recommended: true,
      },
      {
        id: "graphic_pin",
        label: "Step-by-Step Checklist Pin",
        description: "Visual checklist summary tailored for Pinterest board saves",
      },
    ],
  },
  reddit: {
    tagline: "Markdown discussions · Zero-fluff, anti-self-promotion community value",
    postTypes: [
      {
        id: "subreddit_discussion",
        label: "Subreddit Discussion",
        description: "Rewrite into authentic Markdown with TL;DR bullets and an open community question",
        recommended: true,
      },
      {
        id: "case_study",
        label: "Tactical Case Study",
        description: "Lessons-learned breakdown formatted for founder and niche subreddits",
      },
    ],
  },
  linkedin: {
    tagline: "3,000 char limit · B2B thought leadership narratives & carousels",
    postTypes: [
      {
        id: "thought_leadership",
        label: "Thought Leadership Post",
        description: "Long-form B2B narrative with skimmable line breaks and discussion prompt",
        recommended: true,
      },
      {
        id: "linkedin_carousel",
        label: "Carousel Post Outline",
        description: "Multi-slide B2B framework structured for document carousel uploads",
      },
    ],
  },
};

const PLATFORM_THEME: Record<
  SocialPlatformId,
  {
    stripBorder: string;
    stripExpanded: string;
    headerSurface: string;
    iconBox: string;
    connectorBorder: string;
    selectedCard: string;
    unselectedCard: string;
    selectedBadge: string;
    formatPill: string;
    checkboxAccent: string;
  }
> = {
  linkedin: {
    stripBorder:
      "border-sky-500/25 border-l-4 border-l-sky-600 hover:border-sky-500/50 dark:border-sky-400/25 dark:border-l-sky-500",
    stripExpanded:
      "border-sky-500/60 border-l-4 border-l-sky-600 ring-1 ring-sky-500/20 dark:border-sky-400/50 dark:border-l-sky-400",
    headerSurface: "bg-sky-500/[0.04] hover:bg-sky-500/[0.08] dark:bg-sky-500/[0.07] dark:hover:bg-sky-500/[0.12]",
    iconBox: "bg-sky-500/12 border-sky-500/30",
    connectorBorder: "border-sky-500/45 dark:border-sky-400/45",
    selectedCard: "bg-sky-500/[0.09] border-sky-500/60 shadow-2xs",
    unselectedCard: "bg-card border-border/60 hover:border-sky-500/45 hover:bg-sky-500/[0.03]",
    selectedBadge: "bg-sky-600 text-white",
    formatPill: "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/20",
    checkboxAccent: "accent-sky-600 text-sky-600 focus:ring-sky-500",
  },
  instagram: {
    stripBorder:
      "border-pink-500/25 border-l-4 border-l-pink-500 hover:border-pink-500/50 dark:border-pink-400/25 dark:border-l-pink-500",
    stripExpanded:
      "border-pink-500/60 border-l-4 border-l-pink-500 ring-1 ring-pink-500/20 dark:border-pink-400/50 dark:border-l-pink-400",
    headerSurface: "bg-pink-500/[0.04] hover:bg-pink-500/[0.08] dark:bg-pink-500/[0.07] dark:hover:bg-pink-500/[0.12]",
    iconBox: "bg-pink-500/12 border-pink-500/30",
    connectorBorder: "border-pink-500/45 dark:border-pink-400/45",
    selectedCard: "bg-pink-500/[0.09] border-pink-500/60 shadow-2xs",
    unselectedCard: "bg-card border-border/60 hover:border-pink-500/45 hover:bg-pink-500/[0.03]",
    selectedBadge: "bg-pink-600 text-white",
    formatPill: "bg-pink-500/10 text-pink-700 dark:text-pink-300 border-pink-500/20",
    checkboxAccent: "accent-pink-600 text-pink-600 focus:ring-pink-500",
  },
  x: {
    stripBorder:
      "border-zinc-400/40 border-l-4 border-l-zinc-900 hover:border-zinc-500 dark:border-zinc-600/60 dark:border-l-zinc-200 dark:hover:border-zinc-400",
    stripExpanded:
      "border-zinc-600/70 border-l-4 border-l-zinc-900 ring-1 ring-zinc-500/20 dark:border-zinc-400/60 dark:border-l-zinc-100",
    headerSurface: "bg-zinc-500/[0.05] hover:bg-zinc-500/[0.09] dark:bg-zinc-400/[0.08] dark:hover:bg-zinc-400/[0.13]",
    iconBox: "bg-zinc-900/[0.06] dark:bg-zinc-100/[0.10] border-zinc-400/40 dark:border-zinc-500/40",
    connectorBorder: "border-zinc-400/65 dark:border-zinc-500/65",
    selectedCard: "bg-zinc-500/[0.09] border-zinc-600/60 dark:border-zinc-400/60 shadow-2xs",
    unselectedCard: "bg-card border-border/60 hover:border-zinc-500/50 hover:bg-zinc-500/[0.04]",
    selectedBadge: "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900",
    formatPill: "bg-zinc-500/10 text-zinc-700 dark:text-zinc-300 border-zinc-400/30",
    checkboxAccent: "accent-zinc-900 dark:accent-zinc-100 text-zinc-900 focus:ring-zinc-500",
  },
  youtube: {
    stripBorder:
      "border-red-500/25 border-l-4 border-l-red-600 hover:border-red-500/50 dark:border-red-400/25 dark:border-l-red-500",
    stripExpanded:
      "border-red-500/60 border-l-4 border-l-red-600 ring-1 ring-red-500/20 dark:border-red-400/50 dark:border-l-red-400",
    headerSurface: "bg-red-500/[0.04] hover:bg-red-500/[0.08] dark:bg-red-500/[0.07] dark:hover:bg-red-500/[0.12]",
    iconBox: "bg-red-500/12 border-red-500/30",
    connectorBorder: "border-red-500/45 dark:border-red-400/45",
    selectedCard: "bg-red-500/[0.09] border-red-500/60 shadow-2xs",
    unselectedCard: "bg-card border-border/60 hover:border-red-500/45 hover:bg-red-500/[0.03]",
    selectedBadge: "bg-red-600 text-white",
    formatPill: "bg-red-500/10 text-red-700 dark:text-red-300 border-red-500/20",
    checkboxAccent: "accent-red-600 text-red-600 focus:ring-red-500",
  },
  pinterest: {
    stripBorder:
      "border-rose-500/25 border-l-4 border-l-rose-600 hover:border-rose-500/50 dark:border-rose-400/25 dark:border-l-rose-500",
    stripExpanded:
      "border-rose-500/60 border-l-4 border-l-rose-600 ring-1 ring-rose-500/20 dark:border-rose-400/50 dark:border-l-rose-400",
    headerSurface: "bg-rose-500/[0.04] hover:bg-rose-500/[0.08] dark:bg-rose-500/[0.07] dark:hover:bg-rose-500/[0.12]",
    iconBox: "bg-rose-500/12 border-rose-500/30",
    connectorBorder: "border-rose-500/45 dark:border-rose-400/45",
    selectedCard: "bg-rose-500/[0.09] border-rose-500/60 shadow-2xs",
    unselectedCard: "bg-card border-border/60 hover:border-rose-500/45 hover:bg-rose-500/[0.03]",
    selectedBadge: "bg-rose-600 text-white",
    formatPill: "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20",
    checkboxAccent: "accent-rose-600 text-rose-600 focus:ring-rose-500",
  },
  reddit: {
    stripBorder:
      "border-orange-500/25 border-l-4 border-l-orange-500 hover:border-orange-500/50 dark:border-orange-400/25 dark:border-l-orange-500",
    stripExpanded:
      "border-orange-500/60 border-l-4 border-l-orange-500 ring-1 ring-orange-500/20 dark:border-orange-400/50 dark:border-l-orange-400",
    headerSurface: "bg-orange-500/[0.04] hover:bg-orange-500/[0.08] dark:bg-orange-500/[0.07] dark:hover:bg-orange-500/[0.12]",
    iconBox: "bg-orange-500/12 border-orange-500/30",
    connectorBorder: "border-orange-500/45 dark:border-orange-400/45",
    selectedCard: "bg-orange-500/[0.09] border-orange-500/60 shadow-2xs",
    unselectedCard: "bg-card border-border/60 hover:border-orange-500/45 hover:bg-orange-500/[0.03]",
    selectedBadge: "bg-orange-600 text-white",
    formatPill: "bg-orange-500/10 text-orange-700 dark:text-orange-300 border-orange-500/20",
    checkboxAccent: "accent-orange-600 text-orange-600 focus:ring-orange-500",
  },
};

interface EditableRepurposedDraft extends RepurposedPlatformDraft {
  id: string;
  platform: SocialPlatformId;
  included: boolean;
}

const VALID_PLATFORMS: SocialPlatformId[] = [
  "linkedin",
  "instagram",
  "x",
  "youtube",
  "pinterest",
  "reddit",
];

const normalizePlatformId = (val?: string): SocialPlatformId => {
  if (val === "twitter") return "x";
  if (val && VALID_PLATFORMS.includes(val as SocialPlatformId)) {
    return val as SocialPlatformId;
  }
  return "linkedin";
};

export const SchedulePage: React.FC = () => {
  const [searchParams] = useSearchParams();
  // Wizard Step: 1 = Content, 2 = Platforms & Repurpose, 3 = Timing, 4 = Review, 5 = Success
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4 | 5>(1);

  // Data
  const [allPosts, setAllPosts] = useState<Post[]>([]);
  const [channels, setChannels] = useState<ConnectedChannel[]>(defaultChannels);

  // Step 1: Content State
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [platformFilter, setPlatformFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isCustomMode, setIsCustomMode] = useState(false);
  const [customPlatform, setCustomPlatform] = useState<SocialPlatformId>("linkedin");
  const [customTitle, setCustomTitle] = useState("");
  const [customContent, setCustomContent] = useState("");

  // Step 2: Native Platform + Repurpose Workflow State
  const [includeSourcePlatform, setIncludeSourcePlatform] = useState<boolean>(true);
  const [isContentPreviewExpanded, setIsContentPreviewExpanded] = useState<boolean>(false);
  const [isRepurposeDrawerOpen, setIsRepurposeDrawerOpen] = useState<boolean>(false);
  const [expandedAccordions, setExpandedAccordions] = useState<SocialPlatformId[]>([]);
  // Keyed by `${platform}::${postTypeId}`
  const [tickedPostTypes, setTickedPostTypes] = useState<Record<string, RepurposeTargetRequest>>({});
  const [repurposedDrafts, setRepurposedDrafts] = useState<EditableRepurposedDraft[]>([]);
  const [isRepurposing, setIsRepurposing] = useState<boolean>(false);
  const [regeneratingDraftId, setRegeneratingDraftId] = useState<string | null>(null);
  const [confettiBurstKey, setConfettiBurstKey] = useState<number>(0);
  const [repurposeSuccessBanner, setRepurposeSuccessBanner] = useState<{
    count: number;
    summary: string;
  } | null>(null);

  const lastInitializedPostKeyRef = useRef<string>("");
  const repurposedSectionRef = useRef<HTMLDivElement | null>(null);

  // Step 3: Date & Time State
  const [timingType, setTimingType] = useState<"preset" | "custom">("preset");
  const [selectedPresetIndex, setSelectedPresetIndex] = useState<number>(0);
  const [customDate, setCustomDate] = useState<string>(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${tomorrow.getFullYear()}-${pad(tomorrow.getMonth() + 1)}-${pad(tomorrow.getDate())}`;
  });
  const [customTime, setCustomTime] = useState<string>("08:15");

  // Step 4 preview tab
  const [reviewPlatformTab, setReviewPlatformTab] = useState<string>("source");

  // Submission State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [scheduledSummaryPlatforms, setScheduledSummaryPlatforms] = useState<
    Array<{ platform: SocialPlatformId; label: string }>
  >([]);

  // Growth Engine State (Brand Voice, Role Permissions, Tracked Links, Dynamic Best Times)
  const [activeVoice, setActiveVoice] = useState<BrandVoiceProfile | null>(null);
  const [activeRole, setActiveRole] = useState<WorkspaceRole>("admin");
  const [rolePermissions, setRolePermissions] = useState<RolePermissionSpec | null>(null);
  const [trackedLinks, setTrackedLinks] = useState<TrackedLink[]>([]);
  const [selectedUtmCode, setSelectedUtmCode] = useState<string>("");
  const [dynamicSlots, setDynamicSlots] = useState<RecommendedSlot[]>([]);
  const [heatmapTotalSignals, setHeatmapTotalSignals] = useState<number>(0);
  const [isSendingForApproval, setIsSendingForApproval] = useState(false);

  // Sync deep-link query params (?platform=..., ?postId=..., ?content=..., ?title=..., ?mode=custom)
  const appliedPostIdRef = useRef<string | null>(null);
  useEffect(() => {
    const paramPlatform = searchParams.get("platform");
    const paramContent = searchParams.get("content");
    const paramTitle = searchParams.get("title");
    const paramMode = searchParams.get("mode");
    const paramPostId = searchParams.get("postId");

    if (paramPlatform) {
      const normalized = normalizePlatformId(paramPlatform);
      setCustomPlatform(normalized);
      if (!paramContent && !paramPostId) {
        setPlatformFilter(normalized);
      }
    }
    if (paramContent || paramMode === "custom") {
      setIsCustomMode(true);
      if (paramTitle) setCustomTitle(paramTitle);
      if (paramContent) setCustomContent(paramContent);
      if (paramContent) setCurrentStep(2);
    }
    if (paramPostId && appliedPostIdRef.current !== paramPostId && allPosts.length > 0) {
      const matched = allPosts.find((p) => p.id === paramPostId);
      if (matched) {
        appliedPostIdRef.current = paramPostId;
        setSelectedPost(matched);
      }
    }
  }, [searchParams, allPosts]);

  // Subscribe to all posts and live connected social channels
  useEffect(() => {
    const unsubPosts = subscribeToAllPosts((posts) => {
      setAllPosts(posts);
      setSelectedPost((prev) => prev || (posts.length > 0 ? posts[0] : null));
    });
    const unsubChannels = subscribeToConnectedChannels((list) => {
      setChannels(list);
    });

    const loadGrowthContext = async () => {
      try {
        const [voiceRes, teamRes, linksRes] = await Promise.all([
          fetchVoiceProfiles(),
          fetchTeamState(),
          fetchTrackedLinks(),
        ]);
        setActiveVoice(voiceRes.activeProfile);
        setActiveRole(teamRes.activeRole);
        setRolePermissions(teamRes.permissions);
        setTrackedLinks(linksRes.links);
        if (linksRes.links[0]?.code) {
          setSelectedUtmCode((prev) => prev || linksRes.links[0].code);
        }
      } catch {
        // Graceful offline fallback
      }
    };
    loadGrowthContext();

    const unsubGrowth = subscribeToGrowthEvents((evt) => {
      if (
        evt.type === "voice_updated" ||
        evt.type === "team_updated" ||
        evt.type === "analytics_updated" ||
        evt.type === "link_clicked"
      ) {
        loadGrowthContext();
      }
    });

    return () => {
      unsubPosts();
      unsubChannels();
      unsubGrowth();
    };
  }, []);

  // Derive active source content & native platform
  const sourcePlatform: SocialPlatformId = isCustomMode
    ? customPlatform
    : normalizePlatformId(selectedPost?.platform);

  const effectiveTitle = isCustomMode
    ? customTitle || "Scheduled Post"
    : selectedPost?.title || "BrandPilot AI Post";

  const effectiveContent = isCustomMode
    ? customContent
    : selectedPost?.content || "";

  const sourceChannel = useMemo(
    () => channels.find((c) => c.id === sourcePlatform) || channels[0],
    [channels, sourcePlatform]
  );

  const otherChannels = useMemo(
    () => channels.filter((c) => c.id !== sourcePlatform),
    [channels, sourcePlatform]
  );

  // Reset repurpose state cleanly when switching to a different post
  const resetRepurposeStateForPost = (postKey: string) => {
    if (lastInitializedPostKeyRef.current !== postKey) {
      lastInitializedPostKeyRef.current = postKey;
      setIncludeSourcePlatform(true);
      setIsRepurposeDrawerOpen(false);
      setTickedPostTypes({});
      setRepurposedDrafts([]);
      setExpandedAccordions([]);
      setRepurposeSuccessBanner(null);
    }
  };

  // Dynamic Personalized Peak Timing Presets from Audience Click Heatmap
  const fallbackPresets = useMemo(
    () => [
      {
        title: "Morning Commute",
        timeLabel: "Tomorrow · 8:00 AM",
        icon: Sun,
        color: "text-amber-500 bg-amber-500/10",
        targetNote: "Historical executive reading window",
        dateOffset: 1,
        time: "08:00",
        score: 78,
      },
      {
        title: "Midday Surge",
        timeLabel: "Tomorrow · 12:30 PM",
        icon: Sun,
        color: "text-emerald-500 bg-emerald-500/10",
        targetNote: "High mobile scroll & thread engagement",
        dateOffset: 1,
        time: "12:30",
        score: 84,
      },
      {
        title: "Evening Prime",
        timeLabel: "Tomorrow · 6:30 PM",
        icon: Sunset,
        color: "text-indigo-500 bg-indigo-500/10",
        targetNote: "Deep reading & bookmarking window",
        dateOffset: 1,
        time: "18:30",
        score: 81,
      },
      {
        title: "Night Owl Recap",
        timeLabel: "Tomorrow · 9:00 PM",
        icon: Moon,
        color: "text-purple-500 bg-purple-500/10",
        targetNote: "Global tech & creator communities",
        dateOffset: 1,
        time: "21:00",
        score: 72,
      },
    ],
    []
  );

  const peakTimingPresets = useMemo(() => {
    if (dynamicSlots.length === 0) return fallbackPresets;
    const iconPalette = [
      { icon: Sun, color: "text-amber-500 bg-amber-500/10" },
      { icon: Sun, color: "text-emerald-500 bg-emerald-500/10" },
      { icon: Sunset, color: "text-indigo-500 bg-indigo-500/10" },
      { icon: Moon, color: "text-purple-500 bg-purple-500/10" },
    ];
    return dynamicSlots.map((slot, idx) => ({
      title: slot.title,
      timeLabel: slot.timeLabel,
      icon: iconPalette[idx % iconPalette.length].icon,
      color: iconPalette[idx % iconPalette.length].color,
      targetNote: slot.targetNote,
      dateOffset: slot.dateOffset,
      time: slot.time,
      score: slot.score,
    }));
  }, [dynamicSlots, fallbackPresets]);

  // Refresh dynamic best times whenever queued platforms change
  useEffect(() => {
    const activePlatforms = Array.from(
      new Set(
        [
          includeSourcePlatform ? sourcePlatform : null,
          ...repurposedDrafts.filter((d) => d.included).map((d) => d.platform),
        ].filter((p): p is SocialPlatformId => Boolean(p))
      )
    ) as SocialPlatform[];

    fetchBestTimes(activePlatforms)
      .then((res) => {
        setDynamicSlots(res.recommendedSlots);
        setHeatmapTotalSignals(res.totalSignals);
      })
      .catch(() => {
        // Keep fallbackPresets cleanly
      });
  }, [includeSourcePlatform, sourcePlatform, repurposedDrafts]);

  // Helper to get active scheduled Date object
  const getCalculatedScheduledDate = (): Date => {
    if (timingType === "preset") {
      const preset = peakTimingPresets[selectedPresetIndex] || peakTimingPresets[0];
      const d = new Date();
      d.setDate(d.getDate() + (preset?.dateOffset ?? 1));
      const [h, m] = (preset?.time || "08:00").split(":").map(Number);
      d.setHours(Number.isFinite(h) ? h : 8, Number.isFinite(m) ? m : 0, 0, 0);
      return d;
    } else {
      const [year, month, day] = (customDate || "").split("-").map(Number);
      const [hours, minutes] = (customTime || "08:15").split(":").map(Number);
      if (Number.isFinite(year) && Number.isFinite(month) && Number.isFinite(day)) {
        return new Date(
          year,
          month - 1,
          day,
          Number.isFinite(hours) ? hours : 8,
          Number.isFinite(minutes) ? minutes : 15,
          0,
          0
        );
      }
      const fallback = new Date();
      fallback.setDate(fallback.getDate() + 1);
      fallback.setHours(8, 15, 0, 0);
      return fallback;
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

  // Handle selecting content item and advancing to Step 2 with its default native platform
  const handleSelectContentAndProceed = (post: Post) => {
    setSelectedPost(post);
    const key = `post::${post.id || post.title}`;
    resetRepurposeStateForPost(key);
    setCurrentStep(2);
  };

  const handleProceedFromStep1 = () => {
    if (!effectiveContent.trim()) {
      toast.error("Please select or write content.");
      return;
    }
    const key = isCustomMode
      ? `custom::${customPlatform}::${effectiveTitle}`
      : `post::${selectedPost?.id || selectedPost?.title}`;
    resetRepurposeStateForPost(key);
    setCurrentStep(2);
  };

  // Accordion & Checkbox handlers for Repurpose Picker
  const toggleAccordion = (platformId: SocialPlatformId) => {
    setExpandedAccordions((prev) =>
      prev.includes(platformId)
        ? prev.filter((id) => id !== platformId)
        : [...prev, platformId]
    );
  };

  const togglePostTypeCheckbox = (
    platform: SocialPlatformId,
    option: PostTypeOption
  ) => {
    const key = `${platform}::${option.id}`;
    setTickedPostTypes((prev) => {
      const next = { ...prev };
      if (next[key]) {
        delete next[key];
      } else {
        next[key] = {
          platform,
          postTypeId: option.id,
          postTypeLabel: option.label,
        };
      }
      return next;
    });
  };

  const selectedTargetsList = useMemo(
    () => Object.values(tickedPostTypes),
    [tickedPostTypes]
  );

  // Convert source article into selected platform formats
  const handleRepurposeContent = async () => {
    if (selectedTargetsList.length === 0) {
      toast.error("Tick at least one post format to repurpose.");
      return;
    }

    setIsRepurposing(true);
    try {
      const results = await repurposeForPlatforms({
        sourceTitle: effectiveTitle,
        sourceContent: effectiveContent,
        sourcePlatform,
        targets: selectedTargetsList,
      });

      const mappedDrafts: EditableRepurposedDraft[] = results.map((item) => ({
        ...item,
        id: `${item.platform}::${item.postTypeId}`,
        platform: normalizePlatformId(item.platform),
        included: true,
      }));

      setRepurposedDrafts((prev) => {
        const merged = new Map<string, EditableRepurposedDraft>();
        prev.forEach((d) => merged.set(d.id, d));
        mappedDrafts.forEach((d) => merged.set(d.id, d));
        return Array.from(merged.values());
      });

      setIsRepurposeDrawerOpen(false);
      setConfettiBurstKey((prev) => prev + 1);
      const summaryText = mappedDrafts
        .map((d) => {
          const chName = channels.find((c) => c.id === d.platform)?.name || d.platform;
          return `${chName} (${d.postTypeLabel})`;
        })
        .join(" · ");
      setRepurposeSuccessBanner({
        count: mappedDrafts.length,
        summary: summaryText,
      });

      toast.success(
        `Repurposing complete! ${mappedDrafts.length} format${
          mappedDrafts.length > 1 ? "s" : ""
        } ready to edit & schedule.`
      );

      requestAnimationFrame(() => {
        repurposedSectionRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
        });
      });
    } catch (err) {
      console.error("Failed to repurpose content:", err);
      toast.error("Could not convert content. Please try again.");
    } finally {
      setIsRepurposing(false);
    }
  };

  const handleRegenerateSingleDraft = async (draft: EditableRepurposedDraft) => {
    setRegeneratingDraftId(draft.id);
    try {
      const results = await repurposeForPlatforms({
        sourceTitle: effectiveTitle,
        sourceContent: effectiveContent,
        sourcePlatform,
        targets: [
          {
            platform: draft.platform,
            postTypeId: draft.postTypeId,
            postTypeLabel: draft.postTypeLabel,
          },
        ],
      });
      if (results.length > 0) {
        const updated = results[0];
        setRepurposedDrafts((prev) =>
          prev.map((d) =>
            d.id === draft.id
              ? {
                  ...d,
                  title: updated.title,
                  content: updated.content,
                  tweets: updated.tweets,
                  formatNote: updated.formatNote,
                }
              : d
          )
        );
        toast.success(`Regenerated ${draft.postTypeLabel}`);
      }
    } catch {
      toast.error("Regeneration failed.");
    } finally {
      setRegeneratingDraftId(null);
    }
  };

  const updateDraftTweet = (draftId: string, tweetIdx: number, value: string) => {
    setRepurposedDrafts((prev) =>
      prev.map((d) => {
        if (d.id !== draftId) return d;
        const nextTweets = [...(d.tweets || [])];
        nextTweets[tweetIdx] = value;
        return {
          ...d,
          tweets: nextTweets,
          content: nextTweets.join("\n\n"),
        };
      })
    );
  };

  const addTweetToThread = (draftId: string) => {
    setRepurposedDrafts((prev) =>
      prev.map((d) => {
        if (d.id !== draftId) return d;
        const existing = d.tweets || [d.content];
        const nextIdx = existing.length + 1;
        const nextTweets = [...existing, `${nextIdx}/ Add your next thought here...`];
        return {
          ...d,
          tweets: nextTweets,
          content: nextTweets.join("\n\n"),
        };
      })
    );
  };

  const removeTweetFromThread = (draftId: string, tweetIdx: number) => {
    setRepurposedDrafts((prev) =>
      prev.map((d) => {
        if (d.id !== draftId || !d.tweets || d.tweets.length <= 1) return d;
        const nextTweets = d.tweets.filter((_, idx) => idx !== tweetIdx);
        return {
          ...d,
          tweets: nextTweets,
          content: nextTweets.join("\n\n"),
        };
      })
    );
  };

  const updateDraftField = (
    draftId: string,
    field: "title" | "content" | "included",
    value: string | boolean
  ) => {
    setRepurposedDrafts((prev) =>
      prev.map((d) => (d.id === draftId ? { ...d, [field]: value } : d))
    );
  };

  const removeDraft = (draftId: string) => {
    setRepurposedDrafts((prev) => prev.filter((d) => d.id !== draftId));
  };

  // Queued destinations ready for scheduling/publishing
  const queuedPayloads = useMemo(() => {
    const list: Array<{
      key: string;
      platform: SocialPlatformId;
      formatLabel: string;
      isNative: boolean;
      title: string;
      content: string;
      tweets?: string[];
    }> = [];

    if (includeSourcePlatform) {
      list.push({
        key: "source",
        platform: sourcePlatform,
        formatLabel:
          sourcePlatform === "linkedin"
            ? "Article & Post"
            : PLATFORM_REPURPOSE_OPTIONS[sourcePlatform].postTypes[0]?.label || "Native Post",
        isNative: true,
        title: effectiveTitle,
        content: effectiveContent,
      });
    }

    repurposedDrafts
      .filter((d) => d.included)
      .forEach((d) => {
        list.push({
          key: d.id,
          platform: d.platform,
          formatLabel: d.postTypeLabel,
          isNative: false,
          title: d.title,
          content: d.content,
          tweets: d.tweets,
        });
      });

    return list;
  }, [includeSourcePlatform, sourcePlatform, effectiveTitle, effectiveContent, repurposedDrafts]);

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

  const unauthenticatedQueuedChannels = useMemo(() => {
    const seen = new Set<SocialPlatformId>();
    const missing: ConnectedChannel[] = [];
    for (const item of queuedPayloads) {
      if (seen.has(item.platform)) continue;
      seen.add(item.platform);
      const ch = channels.find((c) => c.id === item.platform);
      if (!ch?.isConnected) {
        if (ch) missing.push(ch);
      }
    }
    return missing;
  }, [queuedPayloads, channels]);

  // Handle scheduling submission across native + repurposed channel versions
  const handleConfirmSchedule = async (publishImmediately: boolean = false) => {
    if (!effectiveContent.trim()) {
      toast.error("Please select or write content to schedule.");
      setCurrentStep(1);
      return;
    }

    if (queuedPayloads.length === 0) {
      toast.error("Select at least one platform to schedule or publish.");
      setCurrentStep(2);
      return;
    }

    if (publishImmediately && unauthenticatedQueuedChannels.length > 0) {
      const names = unauthenticatedQueuedChannels.map((c) => c.name).join(", ");
      toast.error(`Authenticate ${names} before publishing live.`);
      return;
    }

    setIsSubmitting(true);
    const targetScheduledDate = getCalculatedScheduledDate();

    try {
      const savedSummaries: Array<{ platform: SocialPlatformId; label: string }> = [];
      let livePublishedCount = 0;

      for (const item of queuedPayloads) {
        const channelInfo = channels.find((c) => c.id === item.platform);
        const postToSave: Omit<Post, "id" | "authorUID" | "createdAt"> & { id?: string } = {
          id: item.isNative && !isCustomMode && selectedPost?.id ? selectedPost.id : undefined,
          title: item.title,
          content: item.content,
          platform: item.platform,
          status: publishImmediately ? "publishing" : "scheduled",
          scheduledDate: publishImmediately ? null : targetScheduledDate,
          publishedAt: null,
          tweets: item.tweets,
          firstComment: item.isNative && !isCustomMode ? selectedPost?.firstComment : undefined,
          autoFirstComment: item.isNative && !isCustomMode ? selectedPost?.autoFirstComment : undefined,
          firstCommentDelay: item.isNative && !isCustomMode ? selectedPost?.firstCommentDelay : undefined,
          tags: [
            ...(selectedPost?.tags || ["BrandPilot", "Scheduled"]),
            item.formatLabel,
          ],
          viralityScore: selectedPost?.viralityScore || 92,
          profileName: channelInfo?.isConnected
            ? channelInfo.displayName
            : `${channelInfo?.name || item.platform} (Unverified)`,
          profileHandle: channelInfo?.isConnected ? channelInfo.handle : "Not connected",
          profileAvatar: channelInfo?.avatarUrl,
        };

        const saved = await savePost(postToSave);

        if (publishImmediately) {
          const execResult = await publishPostNow({
            ...postToSave,
            id: saved.id,
            authorUID: selectedPost?.authorUID || "current",
            createdAt: new Date(),
          });
          if (execResult.success) {
            livePublishedCount += 1;
          } else {
            toast.error(`${channelInfo?.name || item.platform}: ${execResult.error || "Publish failed"}`);
          }
        }

        savedSummaries.push({
          platform: item.platform,
          label: `${channelInfo?.name || item.platform} (${item.formatLabel})${
            channelInfo?.isConnected ? ` · ${channelInfo.handle}` : ""
          }`,
        });
      }

      setScheduledSummaryPlatforms(savedSummaries);

      if (publishImmediately) {
        if (livePublishedCount > 0) {
          toast.success(
            `Published to ${livePublishedCount} authenticated channel${
              livePublishedCount > 1 ? "s" : ""
            }!`
          );
          setCurrentStep(5);
        }
      } else {
        toast.success(
          `Scheduled across ${savedSummaries.length} channel${
            savedSummaries.length > 1 ? "s" : ""
          }!`
        );
        setCurrentStep(5);
      }
    } catch (err) {
      console.error("Error scheduling post:", err);
      toast.error("Failed to schedule post.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const nativeFitsLimit = effectiveContent.length <= (sourceChannel?.charLimit || 3000);
  const nativeCapacityPct = Math.min(
    100,
    Math.round((effectiveContent.length / (sourceChannel?.charLimit || 3000)) * 100)
  );

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col antialiased selection:bg-indigo-500/20">
      <ConfettiBurst triggerKey={confettiBurstKey} />
      <Navbar />

      <main className="flex-1 pt-24 pb-16 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto w-full flex flex-col">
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
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 whitespace-nowrap">
                  Multi-Channel
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Pick created content, queue its native platform or repurpose cleanly for other channels.
              </p>
              <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px] text-muted-foreground">
                <Link
                  to="/tools/brand-voice"
                  className="inline-flex items-center gap-1 hover:text-foreground transition-colors"
                >
                  <Fingerprint className="w-3 h-3 text-[#5A54F9]" />
                  <span>
                    Voice DNA:{" "}
                    <span className="font-medium text-foreground">
                      {activeVoice ? activeVoice.name : "Default"}
                    </span>
                  </span>
                </Link>
                <span aria-hidden="true">·</span>
                <Link
                  to="/tools/team-approvals"
                  className="inline-flex items-center gap-1 hover:text-foreground transition-colors"
                >
                  <UserCheck className="w-3 h-3 text-emerald-500" />
                  <span>
                    Role:{" "}
                    <span className="font-medium text-foreground capitalize">
                      {rolePermissions?.label || activeRole}
                    </span>
                  </span>
                </Link>
              </div>
            </div>
          </div>

          {/* Stepper inside the strip */}
          {currentStep !== 5 && (
            <div className="flex items-center gap-1 sm:gap-2 bg-muted/40 p-1.5 rounded-xl border border-border/60 text-xs shrink-0 self-start md:self-auto overflow-x-auto max-w-full">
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
                    className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg font-medium transition-all whitespace-nowrap shrink-0 ${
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

        {/* STEP 1: Select Content */}
        {currentStep === 1 && (
          <div className="bg-card border border-border/80 rounded-2xl sm:rounded-3xl p-6 sm:p-7 shadow-sm space-y-4 animate-in fade-in-50 duration-200">
            {/* Segmented Selector & Search */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-1 bg-muted/40 rounded-xl border border-border/50 text-xs self-start">
                <button
                  type="button"
                  onClick={() => setIsCustomMode(false)}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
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
                      setCustomPlatform(normalizePlatformId(selectedPost.platform));
                    }
                  }}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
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

            {/* Platform Filter Icon Strip */}
            {!isCustomMode && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
                <button
                  type="button"
                  onClick={() => setPlatformFilter("all")}
                  className={`px-2.5 py-1 rounded-lg transition-colors font-medium whitespace-nowrap cursor-pointer ${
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
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-colors font-medium whitespace-nowrap cursor-pointer ${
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

            {/* Content Cards List or Write Fresh */}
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
                              {isSelected ? (
                                <Check className="w-2.5 h-2.5" />
                              ) : (
                                <ArrowRight className="w-2.5 h-2.5 text-muted-foreground group-hover:text-indigo-600 sm:hidden" />
                              )}
                            </div>
                          </div>
                        </div>

                        <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed">
                          {post.content}
                        </p>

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
                  <label className="block text-xs font-semibold text-foreground mb-1.5">
                    Primary Channel Created For
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {channels.map((c) => {
                      const active = customPlatform === c.id;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setCustomPlatform(c.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                            active
                              ? "bg-indigo-600 text-white border-indigo-600"
                              : "bg-background text-muted-foreground border-border/70 hover:text-foreground"
                          }`}
                        >
                          {renderPlatformIcon(c.id, 14)}
                          <span>{c.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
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
                    rows={8}
                    value={customContent}
                    onChange={(e) => setCustomContent(e.target.value)}
                    placeholder="Write your high-impact post here with line breaks and clear takeaways..."
                    className="w-full p-3.5 bg-background border border-border/70 rounded-lg text-xs leading-relaxed focus:outline-none focus:ring-1 focus:ring-indigo-500/50"
                  />
                  {trackedLinks.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/40">
                      <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                        <Link2 className="w-3.5 h-3.5 text-[#5A54F9]" />
                        <span>Attach tracked UTM short link:</span>
                        <select
                          value={selectedUtmCode}
                          onChange={(e) => setSelectedUtmCode(e.target.value)}
                          className="px-2 py-1 rounded-lg bg-background border border-border text-[11px] font-medium text-foreground"
                        >
                          {trackedLinks.map((lnk) => (
                            <option key={lnk.id} value={lnk.code}>
                              /r/{lnk.code} ({lnk.title})
                            </option>
                          ))}
                        </select>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (!selectedUtmCode) return;
                          const shortUrl = getShortLinkUrl(selectedUtmCode);
                          setCustomContent((prev) =>
                            prev.trim() ? `${prev.trim()}\n\n${shortUrl}` : shortUrl
                          );
                          toast.success(`Inserted tracked link /r/${selectedUtmCode}`);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-secondary hover:bg-muted text-[11px] font-semibold text-foreground cursor-pointer"
                      >
                        Insert Link
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Step 1 Advance Button */}
            <div className="pt-4 border-t border-border/40 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                {renderPlatformIcon(sourcePlatform, 14)}
                <span>
                  Selected: <span className="font-semibold text-foreground">{effectiveTitle}</span>
                </span>
              </div>
              <button
                type="button"
                onClick={handleProceedFromStep1}
                className="py-2.5 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <span>Select Target Platforms</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Target Platforms Screen — Native Platform Showcase + Repurpose Accordions */}
        {currentStep === 2 && (
          <div className="space-y-5 animate-in fade-in-50 duration-200">
            {/* 1. TOP SECTION: Boxed Scheduled Content Strip */}
            <div className="bg-card dark:bg-zinc-900/90 border border-border/80 rounded-2xl p-4 sm:p-5 shadow-xs relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-500/20" />

              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 text-[11px] font-bold tracking-wide uppercase">
                      {renderPlatformIcon(sourcePlatform, 14)}
                      <span>Scheduled Content</span>
                    </div>

                    <span className="text-xs text-muted-foreground font-mono">
                      {effectiveContent.length} chars
                    </span>
                    <span className="text-muted-foreground/40 text-xs">·</span>
                    <span className="text-xs text-muted-foreground">
                      {effectiveContent.split(/\s+/).filter(Boolean).length} words
                    </span>

                    {selectedPost?.viralityScore && !isCustomMode && (
                      <>
                        <span className="text-muted-foreground/40 text-xs">·</span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                          <Zap className="w-3 h-3 text-emerald-500" />
                          <span>{selectedPost.viralityScore}% Virality Score</span>
                        </span>
                      </>
                    )}
                  </div>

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

                <div>
                  <h2 className="text-sm sm:text-base font-bold text-foreground font-heading tracking-tight leading-snug">
                    {effectiveTitle}
                  </h2>
                </div>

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

            {/* 2. SECOND SECTION: Primary Native Platform Showcase + Repurposed Versions + Repurpose Strip */}
            <div className="bg-card dark:bg-zinc-900/90 border border-border/80 rounded-2xl sm:rounded-3xl p-5 sm:p-7 shadow-sm space-y-6">
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border/40">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-foreground font-heading tracking-tight">
                    Target Platform
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Defaulted to <span className="font-semibold text-foreground">{sourceChannel.name}</span> because this creation was written natively for it. Repurpose below to adapt for other networks.
                  </p>
                </div>

                <span className="self-start sm:self-auto text-xs font-semibold px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 whitespace-nowrap">
                  {queuedPayloads.length} Channel{queuedPayloads.length === 1 ? "" : "s"} Queued
                </span>
              </div>

              {/* Primary Native Platform Card */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Native Platform (Selected by Default)
                  </span>
                </div>

                <div
                  onClick={() => setIncludeSourcePlatform((prev) => !prev)}
                  className={`p-5 rounded-2xl border transition-all cursor-pointer select-none ${
                    includeSourcePlatform
                      ? "border-indigo-500/70 bg-gradient-to-r from-indigo-500/[0.06] via-background to-background ring-1 ring-indigo-500/25 shadow-xs"
                      : "border-border/60 bg-muted/20 opacity-75 hover:opacity-100"
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-card border border-border/70 flex items-center justify-center shrink-0 shadow-2xs">
                        {renderPlatformIcon(sourceChannel.id, 26)}
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm sm:text-base text-foreground">
                            {sourceChannel.name}
                          </span>
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                            {sourceChannel.id === "linkedin"
                              ? "Article & Post"
                              : PLATFORM_REPURPOSE_OPTIONS[sourceChannel.id].postTypes[0]?.label}
                          </span>
                          {sourceChannel.isConnected ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                              <ShieldCheck className="w-3 h-3" />
                              <span>{sourceChannel.handle}</span>
                            </span>
                          ) : (
                            <Link
                              to={`/connect/${sourceChannel.id}?next=/schedule`}
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400 hover:underline"
                            >
                              <Lock className="w-3 h-3" />
                              <span>Authenticate {sourceChannel.name} →</span>
                            </Link>
                          )}
                        </div>

                        <div className="flex items-center gap-3 text-[11px] text-muted-foreground flex-wrap">
                          <span className="font-mono">
                            {effectiveContent.length} / {sourceChannel.charLimit} chars
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className={nativeFitsLimit ? "text-emerald-600 dark:text-emerald-400 font-medium" : "text-amber-600 dark:text-amber-400 font-medium"}>
                            {nativeFitsLimit ? "Fits native limit" : "Long-form draft"}
                          </span>
                          {sourceChannel.peakSlots?.[0] && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                Peak {sourceChannel.peakSlots[0].time}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
                      <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                        {includeSourcePlatform ? "Included" : "Click to include"}
                      </span>
                      <div
                        className={`w-5 h-5 rounded-lg border flex items-center justify-center transition-all ${
                          includeSourcePlatform
                            ? "bg-indigo-600 border-indigo-600 text-white"
                            : "border-border/80 bg-background"
                        }`}
                      >
                        {includeSourcePlatform && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </div>
                    </div>
                  </div>

                  {/* Subtle capacity bar */}
                  <div className="mt-3.5 w-full h-1.5 rounded-full bg-muted overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        !nativeFitsLimit
                          ? "bg-amber-500"
                          : nativeCapacityPct > 85
                          ? "bg-amber-500"
                          : "bg-emerald-500"
                      }`}
                      style={{ width: `${nativeCapacityPct}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Repurpose Success Confirmation Banner */}
              {repurposeSuccessBanner && repurposedDrafts.length > 0 && (
                <div
                  ref={repurposedSectionRef}
                  role="status"
                  className="rounded-2xl border border-emerald-500/40 bg-gradient-to-r from-emerald-500/[0.10] via-indigo-500/[0.06] to-background p-4 sm:p-5 shadow-xs animate-in fade-in-50 zoom-in-95 duration-200"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-2xs">
                        <PartyPopper className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs sm:text-sm font-bold text-foreground">
                            Repurposing Complete — {repurposeSuccessBanner.count} format
                            {repurposeSuccessBanner.count > 1 ? "s" : ""} ready!
                          </span>
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                            <CheckCircle2 className="w-3 h-3" />
                            Added to Schedule Queue
                          </span>
                        </div>
                        <p className="text-[11px] sm:text-xs text-muted-foreground mt-1">
                          {repurposeSuccessBanner.summary}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => {
                          setReviewPlatformTab(queuedPayloads[0]?.key || "source");
                          setCurrentStep(3);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-2xs transition-colors cursor-pointer"
                      >
                        <span>Schedule Now</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setRepurposeSuccessBanner(null)}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors cursor-pointer"
                        aria-label="Dismiss repurpose confirmation"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Converted / Repurposed Drafts Ready to Schedule */}
              {repurposedDrafts.length > 0 && (
                <div
                  ref={!repurposeSuccessBanner ? repurposedSectionRef : undefined}
                  className="space-y-4 pt-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Repurposed Channel Versions ({repurposedDrafts.length})</span>
                    </span>
                  </div>

                  <div className="space-y-4">
                    {repurposedDrafts.map((draft) => {
                      const targetChannel = channels.find((c) => c.id === draft.platform);
                      const isXThread =
                        draft.platform === "x" &&
                        Array.isArray(draft.tweets) &&
                        draft.tweets.length > 0;
                      const isRegenerating = regeneratingDraftId === draft.id;

                      return (
                        <div
                          key={draft.id}
                          className={`rounded-2xl border p-4 sm:p-5 transition-all space-y-4 ${
                            draft.included
                              ? "border-indigo-500/60 bg-background shadow-xs ring-1 ring-indigo-500/15"
                              : "border-border/60 bg-muted/20 opacity-75"
                          }`}
                        >
                          {/* Draft Card Header */}
                          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border/40">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-9 h-9 rounded-xl bg-card border border-border/70 flex items-center justify-center shrink-0">
                                {renderPlatformIcon(draft.platform, 20)}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-bold text-sm text-foreground">
                                    {targetChannel?.name || draft.platform}
                                  </span>
                                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                                    {draft.postTypeLabel}
                                  </span>
                                  {targetChannel?.isConnected ? (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                                      <ShieldCheck className="w-3 h-3" />
                                      <span>{targetChannel.handle}</span>
                                    </span>
                                  ) : (
                                    <Link
                                      to={`/connect/${draft.platform}?next=/schedule`}
                                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400 hover:underline"
                                    >
                                      <Lock className="w-3 h-3" />
                                      <span>Authenticate →</span>
                                    </Link>
                                  )}
                                </div>
                                <p className="text-[11px] text-muted-foreground mt-0.5">
                                  {draft.formatNote}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleRegenerateSingleDraft(draft)}
                                disabled={isRegenerating}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border/70 bg-card hover:bg-muted text-xs font-medium text-foreground transition-colors cursor-pointer disabled:opacity-50"
                                title="Regenerate this format"
                              >
                                <RefreshCw
                                  className={`w-3 h-3 ${isRegenerating ? "animate-spin" : ""}`}
                                />
                                <span>Regenerate</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => removeDraft(draft.id)}
                                className="p-1.5 rounded-lg border border-border/70 bg-card hover:bg-red-500/10 hover:text-red-500 hover:border-red-500/30 text-muted-foreground transition-colors cursor-pointer"
                                title="Remove repurposed draft"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  updateDraftField(draft.id, "included", !draft.included)
                                }
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                                  draft.included
                                    ? "bg-indigo-600 text-white border-indigo-600"
                                    : "bg-card text-muted-foreground border-border/70 hover:text-foreground"
                                }`}
                              >
                                {draft.included && <Check className="w-3 h-3 stroke-[3]" />}
                                <span>{draft.included ? "Queued" : "Include"}</span>
                              </button>
                            </div>
                          </div>

                          {/* Draft Body: X Thread/Tweet Editor vs Standard Format Editor */}
                          {isXThread ? (
                            <div className="space-y-3">
                              <div className="space-y-2.5">
                                {draft.tweets!.map((tweetText, tIdx) => {
                                  const tweetLen = tweetText.length;
                                  const overTweetLimit = tweetLen > 280;
                                  return (
                                    <div
                                      key={tIdx}
                                      className="rounded-xl border border-border/60 bg-muted/20 p-3 space-y-2"
                                    >
                                      <div className="flex items-center justify-between text-[11px]">
                                        <span className="font-semibold text-foreground">
                                          {draft.tweets!.length > 1
                                            ? `Tweet ${tIdx + 1} of ${draft.tweets!.length}`
                                            : "Single Tweet"}
                                        </span>
                                        <div className="flex items-center gap-2">
                                          <span
                                            className={`font-mono font-semibold ${
                                              overTweetLimit
                                                ? "text-red-500"
                                                : "text-emerald-600 dark:text-emerald-400"
                                            }`}
                                          >
                                            {tweetLen} / 280
                                          </span>
                                          {draft.tweets!.length > 1 && (
                                            <button
                                              type="button"
                                              onClick={() =>
                                                removeTweetFromThread(draft.id, tIdx)
                                              }
                                              className="text-muted-foreground hover:text-red-500 transition-colors cursor-pointer"
                                              title="Remove tweet from thread"
                                            >
                                              <Trash2 className="w-3 h-3" />
                                            </button>
                                          )}
                                        </div>
                                      </div>
                                      <textarea
                                        rows={3}
                                        value={tweetText}
                                        onChange={(e) =>
                                          updateDraftTweet(draft.id, tIdx, e.target.value)
                                        }
                                        className="w-full p-2.5 rounded-lg bg-background border border-border/60 text-xs leading-relaxed focus:outline-none focus:ring-1 focus:ring-indigo-500/50 resize-y"
                                      />
                                    </div>
                                  );
                                })}
                              </div>

                              {draft.postTypeId === "thread_tweet" && (
                                <button
                                  type="button"
                                  onClick={() => addTweetToThread(draft.id)}
                                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>Add Tweet to Thread</span>
                                </button>
                              )}
                            </div>
                          ) : (
                            <div className="space-y-3">
                              <div>
                                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                                  Post Title
                                </label>
                                <input
                                  type="text"
                                  value={draft.title}
                                  onChange={(e) =>
                                    updateDraftField(draft.id, "title", e.target.value)
                                  }
                                  className="w-full px-3 py-2 rounded-lg bg-background border border-border/60 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500/50"
                                />
                              </div>
                              <div>
                                <div className="flex items-center justify-between mb-1">
                                  <label className="block text-[11px] font-semibold text-muted-foreground">
                                    Converted Content
                                  </label>
                                  <span
                                    className={`text-[11px] font-mono font-semibold ${
                                      targetChannel &&
                                      draft.content.length > targetChannel.charLimit
                                        ? "text-red-500"
                                        : "text-emerald-600 dark:text-emerald-400"
                                    }`}
                                  >
                                    {draft.content.length} / {targetChannel?.charLimit || 3000} chars
                                  </span>
                                </div>
                                <textarea
                                  rows={6}
                                  value={draft.content}
                                  onChange={(e) =>
                                    updateDraftField(draft.id, "content", e.target.value)
                                  }
                                  className="w-full p-3 rounded-lg bg-background border border-border/60 text-xs leading-relaxed focus:outline-none focus:ring-1 focus:ring-indigo-500/50"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* BOTTOM STRIP: Repurpose this content to other platforms */}
              <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/[0.04] dark:bg-indigo-500/[0.06] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setIsRepurposeDrawerOpen((prev) => !prev)}
                  className="w-full p-4 sm:px-5 flex items-center justify-between gap-4 text-left hover:bg-indigo-500/[0.06] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                      <Repeat className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold text-foreground">
                        Repurpose this content to other platforms
                      </div>
                      <p className="text-[11px] sm:text-xs text-muted-foreground mt-0.5">
                        Adapt this {sourceChannel.name} post into native formats (e.g. X Threads, Instagram Carousels, Pinterest Pins, or Reddit Discussions).
                      </p>
                    </div>
                  </div>

                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-card border border-border/80 text-xs font-semibold text-indigo-600 dark:text-indigo-400 shrink-0 shadow-2xs">
                    <span>
                      {isRepurposeDrawerOpen ? "Hide Options" : "Choose Platforms"}
                    </span>
                    {isRepurposeDrawerOpen ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </div>
                </button>

                {/* Expanded Accordions for Other Platforms & Checkable Post Types */}
                {isRepurposeDrawerOpen && (
                  <div className="px-4 sm:px-5 pb-5 pt-3 border-t border-indigo-500/20 space-y-3 bg-card/70 dark:bg-zinc-900/50">
                    <p className="text-xs text-muted-foreground">
                      Click any platform strip below to expand its post types, tick your desired formats, then click{" "}
                      <span className="font-semibold text-foreground">Repurpose Content</span>.
                    </p>

                    <div className="rounded-xl bg-muted/30 dark:bg-zinc-950/40 p-2.5 sm:p-3 border border-border/50 space-y-3">
                      {otherChannels.map((ch) => {
                        const platformMeta = PLATFORM_REPURPOSE_OPTIONS[ch.id];
                        const theme = PLATFORM_THEME[ch.id];
                        const isExpanded = expandedAccordions.includes(ch.id);
                        const tickedForPlatform = platformMeta.postTypes.filter(
                          (pt) => Boolean(tickedPostTypes[`${ch.id}::${pt.id}`])
                        );

                        return (
                          <div
                            key={ch.id}
                            className={`rounded-xl border bg-card overflow-hidden transition-all shadow-2xs ${
                              isExpanded || tickedForPlatform.length > 0
                                ? theme.stripExpanded
                                : theme.stripBorder
                            }`}
                          >
                            {/* Platform Strip Header */}
                            <button
                              type="button"
                              onClick={() => toggleAccordion(ch.id)}
                              className={`w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${theme.headerSurface}`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div
                                  className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${theme.iconBox}`}
                                >
                                  {renderPlatformIcon(ch.id, 18)}
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-xs sm:text-sm font-bold text-foreground">
                                      {ch.name}
                                    </span>
                                    <span
                                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${theme.formatPill}`}
                                    >
                                      {platformMeta.postTypes.length}{" "}
                                      {platformMeta.postTypes.length === 1 ? "format" : "formats"}
                                    </span>
                                    <span
                                      className={`text-[10px] font-medium ${
                                        ch.isConnected
                                          ? "text-emerald-600 dark:text-emerald-400"
                                          : "text-muted-foreground"
                                      }`}
                                    >
                                      {ch.isConnected ? ch.handle : "Not connected"}
                                    </span>
                                    {tickedForPlatform.length > 0 && (
                                      <span
                                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${theme.selectedBadge}`}
                                      >
                                        {tickedForPlatform.length} selected
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                                    {platformMeta.tagline}
                                  </p>
                                </div>
                              </div>

                              <ChevronDown
                                className={`w-4 h-4 text-muted-foreground shrink-0 transition-transform duration-200 ${
                                  isExpanded ? "rotate-180 text-foreground" : ""
                                }`}
                              />
                            </button>

                            {/* Accordion Dropdown: Indented & Right-Shifted Checkbox Post Types */}
                            {isExpanded && (
                              <div className="border-t border-border/50 bg-muted/20 dark:bg-zinc-950/30 px-3 sm:px-4 py-3.5">
                                <div
                                  className={`ml-5 sm:ml-11 pl-3.5 sm:pl-4 border-l-2 ${theme.connectorBorder} space-y-2.5`}
                                >
                                  <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                    {ch.name} Post Types
                                  </div>

                                  {platformMeta.postTypes.map((option) => {
                                    const key = `${ch.id}::${option.id}`;
                                    const isChecked = Boolean(tickedPostTypes[key]);

                                    return (
                                      <label
                                        key={option.id}
                                        className={`flex items-start gap-3 p-3 rounded-xl border transition-all cursor-pointer select-none ${
                                          isChecked ? theme.selectedCard : theme.unselectedCard
                                        }`}
                                      >
                                        <input
                                          type="checkbox"
                                          checked={isChecked}
                                          onChange={() =>
                                            togglePostTypeCheckbox(ch.id, option)
                                          }
                                          className={`w-4 h-4 rounded mt-0.5 cursor-pointer ${theme.checkboxAccent}`}
                                        />
                                        <div className="min-w-0 flex-1">
                                          <div className="flex items-center gap-2 flex-wrap">
                                            <span className="text-xs font-bold text-foreground">
                                              {option.label}
                                            </span>
                                            {option.recommended && (
                                              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                                Recommended
                                              </span>
                                            )}
                                          </div>
                                          <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">
                                            {option.description}
                                          </p>
                                        </div>
                                      </label>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Repurpose Action Bar */}
                    <div className="pt-3 border-t border-border/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="text-xs text-muted-foreground">
                        {selectedTargetsList.length === 0 ? (
                          <span>Tick one or more post formats above to convert</span>
                        ) : (
                          <span>
                            Ready to convert:{" "}
                            <span className="font-semibold text-foreground">
                              {selectedTargetsList
                                .map((t) => `${t.platform.toUpperCase()} (${t.postTypeLabel})`)
                                .join(", ")}
                            </span>
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={selectedTargetsList.length === 0 || isRepurposing}
                        onClick={handleRepurposeContent}
                        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-sm transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                      >
                        {isRepurposing ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Repurposing Content...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>
                              Repurpose Content
                              {selectedTargetsList.length > 0
                                ? ` (${selectedTargetsList.length})`
                                : ""}
                            </span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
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
                    {queuedPayloads.length} channel{queuedPayloads.length === 1 ? "" : "s"} ready
                  </span>
                  <button
                    type="button"
                    disabled={queuedPayloads.length === 0}
                    onClick={() => {
                      setReviewPlatformTab(queuedPayloads[0]?.key || "source");
                      setCurrentStep(3);
                    }}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-indigo-500/20 transition-all cursor-pointer hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <span>Proceed to Publishing Time</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: Timing & Strategy */}
        {currentStep === 3 && (
          <div className="bg-card border border-border/80 rounded-2xl sm:rounded-3xl p-6 sm:p-8 shadow-sm space-y-6 animate-in fade-in-50 duration-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border/30">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-foreground font-heading">
                  Publishing Time & Strategy
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {heatmapTotalSignals > 0
                    ? `Dynamically ranked from ${heatmapTotalSignals} tracked audience click signals across your selected channels.`
                    : "Choose an audience engagement window or specify an exact custom schedule."}
                </p>
              </div>

              <div className="flex items-center gap-1 p-1 bg-muted/40 rounded-xl border border-border/50 text-xs shrink-0">
                <button
                  type="button"
                  onClick={() => setTimingType("preset")}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                    timingType === "preset"
                      ? "bg-background text-foreground shadow-xs font-bold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Dynamic Best Times
                </button>
                <button
                  type="button"
                  onClick={() => setTimingType("custom")}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                    timingType === "custom"
                      ? "bg-background text-foreground shadow-xs font-bold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Custom Time
                </button>
              </div>
            </div>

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
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${preset.color}`}
                        >
                          <IconComp className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-foreground">
                              {preset.title}
                            </span>
                            <span className="text-[10px] font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                              {preset.score}% fit
                            </span>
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

            {/* Active Channels & Repurposed Formats Moving Into Scheduler */}
            <div className="rounded-xl border border-border/60 bg-muted/25 p-3.5 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mr-1">
                  Queued ({queuedPayloads.length}):
                </span>
                {queuedPayloads.map((item) => {
                  const chName =
                    channels.find((c) => c.id === item.platform)?.name || item.platform;
                  return (
                    <span
                      key={item.key}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-card border border-border/70 text-xs font-medium text-foreground shadow-2xs"
                    >
                      {renderPlatformIcon(item.platform, 13)}
                      <span>{chName}</span>
                      <span className="text-[10px] text-muted-foreground">
                        · {item.formatLabel}
                      </span>
                    </span>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-border/40">
              <button
                type="button"
                onClick={() => setCurrentStep(2)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setReviewPlatformTab(queuedPayloads[0]?.key || "source");
                  setCurrentStep(4);
                }}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-xs transition-colors cursor-pointer"
              >
                <span>Review & Confirm</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: Review & Confirm (Per-Channel Payload Preview) */}
        {currentStep === 4 && (
          <div className="max-w-2xl mx-auto w-full space-y-5 animate-in fade-in-50 duration-200 text-left">
            <div>
              <h2 className="text-lg font-bold text-foreground font-heading">
                Confirm Post Schedule
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Review each channel&apos;s formatted post before scheduling or publishing.
              </p>
            </div>

            <div className="bg-card border border-border/70 rounded-xl p-5 space-y-4 shadow-xs">
              {/* Per-Channel Tabs when multiple channels queued */}
              {queuedPayloads.length > 1 && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-border/40">
                  {queuedPayloads.map((item) => {
                    const isTabActive = reviewPlatformTab === item.key;
                    const chName =
                      channels.find((c) => c.id === item.platform)?.name || item.platform;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setReviewPlatformTab(item.key)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                          isTabActive
                            ? "bg-indigo-600 text-white"
                            : "bg-muted/40 text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {renderPlatformIcon(item.platform, 14)}
                        <span>{chName}</span>
                        <span className="opacity-80 text-[10px]">· {item.formatLabel}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Active Preview Payload */}
              {(() => {
                const activePayload =
                  queuedPayloads.find((p) => p.key === reviewPlatformTab) ||
                  queuedPayloads[0];
                if (!activePayload) return null;

                return (
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                        {activePayload.isNative ? "Native Content" : `Repurposed · ${activePayload.formatLabel}`}
                      </span>
                      <span className="text-[11px] text-muted-foreground font-mono">
                        {activePayload.tweets
                          ? `${activePayload.tweets.length} tweet${activePayload.tweets.length > 1 ? "s" : ""}`
                          : `${activePayload.content.length} chars`}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-foreground mb-2">
                      {activePayload.title}
                    </div>
                    {activePayload.tweets && activePayload.tweets.length > 0 ? (
                      <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                        {activePayload.tweets.map((tw, idx) => (
                          <div
                            key={idx}
                            className="text-xs text-foreground/90 leading-relaxed bg-muted/25 p-3 rounded-lg border border-border/40"
                          >
                            <div className="flex items-center justify-between text-[10px] text-muted-foreground mb-1">
                              <span>Tweet {idx + 1}/{activePayload.tweets!.length}</span>
                              <span className="font-mono">{tw.length}/280</span>
                            </div>
                            <div className="whitespace-pre-line">{tw}</div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-xs text-muted-foreground leading-relaxed whitespace-pre-line bg-muted/20 p-3 rounded-lg border border-border/40 max-h-56 overflow-y-auto">
                        {activePayload.content}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Delivery Details Grid */}
              <div className="pt-3 border-t border-border/30 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-muted-foreground block mb-1">Target Networks</span>
                  <div className="flex items-center gap-2 flex-wrap">
                    {queuedPayloads.map((p) => {
                      const chInfo = channels.find((c) => c.id === p.platform);
                      return (
                        <span
                          key={p.key}
                          className="inline-flex items-center gap-1 text-xs font-medium text-foreground bg-muted/40 px-2 py-1 rounded-md border border-border/40"
                        >
                          {renderPlatformIcon(p.platform, 14)}
                          <span className="capitalize">{p.platform}</span>
                          <span className="text-[10px] text-muted-foreground">
                            ({chInfo?.isConnected ? chInfo.handle : "Unverified"})
                          </span>
                        </span>
                      );
                    })}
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

              {/* Account Ownership Verification Notice */}
              {unauthenticatedQueuedChannels.length > 0 ? (
                <div className="rounded-xl border border-amber-500/35 bg-amber-500/[0.08] p-3.5 text-xs space-y-2">
                  <div className="flex items-start gap-2 text-amber-800 dark:text-amber-300 font-semibold">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      Account login required for live publishing (
                      {unauthenticatedQueuedChannels.map((c) => c.name).join(", ")})
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    You can queue this post in your calendar now or sign in to verify account ownership before pushing live:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {unauthenticatedQueuedChannels.map((ch) => (
                      <Link
                        key={ch.id}
                        to={`/connect/${ch.id}?next=/schedule`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-card border border-amber-500/30 text-[11px] font-bold text-foreground hover:bg-muted transition-colors"
                      >
                        {renderPlatformIcon(ch.id, 13)}
                        <span>Authenticate {ch.name} →</span>
                      </Link>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.06] px-3.5 py-2.5 text-xs flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-medium">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>All selected accounts are authenticated and ready for scheduling or live publishing.</span>
                </div>
              )}

              {rolePermissions && !rolePermissions.canPublishNow && (
                <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/[0.06] px-3.5 py-2.5 text-xs flex items-center justify-between gap-3">
                  <span className="text-foreground/90">
                    Active role (<strong className="capitalize">{rolePermissions.label}</strong>) cannot publish live directly — schedule for review or send a Client Approval Link.
                  </span>
                  <Link to="/tools/team-approvals" className="text-xs font-semibold text-[#5A54F9] whitespace-nowrap shrink-0 hover:underline">
                    Switch Role
                  </Link>
                </div>
              )}

              <div className="pt-3 border-t border-border/30 space-y-2">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleConfirmSchedule(false)}
                  className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CalendarCheck className="w-4 h-4" />
                  )}
                  <span>Confirm &amp; Schedule Post</span>
                </button>

                <button
                  type="button"
                  disabled={isSendingForApproval || queuedPayloads.length === 0}
                  onClick={async () => {
                    setIsSendingForApproval(true);
                    try {
                      const targetDate = getCalculatedScheduledDate().toISOString();
                      const res = await createApprovalPortal({
                        title: effectiveTitle,
                        clientName: "External Reviewer",
                        allowComments: true,
                        allowApprove: true,
                        posts: queuedPayloads.map((q) => ({
                          id: q.key,
                          title: q.title,
                          content: q.content,
                          platform: q.platform as SocialPlatform,
                          scheduledDate: targetDate,
                        })),
                      });
                      const portalUrl = getApprovalPortalUrl(res.portal.token);
                      await navigator.clipboard.writeText(portalUrl);
                      toast.success("1-click Client Approval Link created & copied!");
                    } catch {
                      toast.error("Could not generate approval link.");
                    } finally {
                      setIsSendingForApproval(false);
                    }
                  }}
                  className="w-full py-2 px-3 rounded-xl border border-border hover:bg-muted text-xs text-foreground font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isSendingForApproval ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Link2 className="w-3.5 h-3.5 text-[#5A54F9]" />
                  )}
                  <span>Generate &amp; Copy Client Approval Link</span>
                </button>

                <button
                  type="button"
                  disabled={
                    isSubmitting ||
                    unauthenticatedQueuedChannels.length > 0 ||
                    Boolean(rolePermissions && !rolePermissions.canPublishNow)
                  }
                  onClick={() => handleConfirmSchedule(true)}
                  className="w-full py-2 px-3 rounded-xl border border-border hover:bg-muted text-xs text-foreground transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Zap className="w-3.5 h-3.5 text-amber-500" />
                  <span>
                    {rolePermissions && !rolePermissions.canPublishNow
                      ? `Live Publish Locked for ${rolePermissions.label} Role`
                      : unauthenticatedQueuedChannels.length > 0
                      ? "Authenticate Accounts Above to Publish Live"
                      : "Publish Immediately Now"}
                  </span>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setCurrentStep(3)}
              className="w-full py-2 text-xs text-muted-foreground hover:text-foreground text-center cursor-pointer"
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
                Queued across {scheduledSummaryPlatforms.length} channel
                {scheduledSummaryPlatforms.length > 1 ? "s" : ""} with platform-native formatting:
              </p>
            </div>

            {scheduledSummaryPlatforms.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {scheduledSummaryPlatforms.map((item, idx) => (
                  <span
                    key={`${item.platform}-${idx}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-card border border-border text-xs font-medium text-foreground"
                  >
                    {renderPlatformIcon(item.platform, 14)}
                    <span>{item.label}</span>
                  </span>
                ))}
              </div>
            )}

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
                  setRepurposedDrafts([]);
                  setTickedPostTypes({});
                  setIncludeSourcePlatform(true);
                  lastInitializedPostKeyRef.current = "";
                }}
                className="px-4 py-2 rounded-xl border border-border text-xs font-semibold hover:bg-muted cursor-pointer"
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
