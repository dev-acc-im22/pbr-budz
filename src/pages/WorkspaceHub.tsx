import React, { useState, useMemo, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useAuth } from "@/contexts/AuthContext";
import {
  Search,
  X,
  Calendar,
  CalendarClock,
  Repeat,
  Layers,
  FileText,
  Mic,
  Settings,
  BookOpen,
  Sparkles,
  MessageCircle,
  ArrowUpDown,
  Grid,
  Check,
  Lock,
  ShieldCheck,
  Fingerprint,
  BarChart3,
  Inbox,
  UserCheck,
} from "lucide-react";
import {
  ConnectedChannel,
  SocialPlatformId,
  subscribeToConnectedChannels,
} from "@/services/socialChannelsService";
import {
  LinkedInIcon,
  XIcon,
  InstagramIcon,
  YouTubeIcon,
  PinterestIcon,
  RedditIcon,
} from "@/components/channels/ChannelIcons";

type AppCategory = "all" | "social" | "scheduling" | "creation" | "workspace";

interface DrawerApp {
  id: string;
  name: string;
  subtitle: string;
  category: Exclude<AppCategory, "all">;
  path: string;
  platformId?: SocialPlatformId;
  iconBg: string;
  icon: React.ComponentType<{ className?: string; size?: number }>;
  logoSrc?: string;
}

const DRAWER_APPS: DrawerApp[] = [
  // Section 1: Social Media Platforms
  {
    id: "linkedin-assist",
    name: "LinkedIn",
    subtitle: "B2B posts & hooks",
    category: "social",
    path: "/linkedin-assist",
    platformId: "linkedin",
    iconBg: "bg-[#0A66C2]",
    icon: LinkedInIcon,
    logoSrc: "/logos/linkedin.svg",
  },
  {
    id: "instagram-assist",
    name: "Instagram",
    subtitle: "Reels & captions",
    category: "social",
    path: "/instagram-assist",
    platformId: "instagram",
    iconBg: "bg-gradient-to-tr from-[#f09433] via-[#dc2743] to-[#bc1888]",
    icon: InstagramIcon,
    logoSrc: "/logos/instagram.svg",
  },
  {
    id: "x-assist",
    name: "X (Twitter)",
    subtitle: "Threads & tweets",
    category: "social",
    path: "/x-assist",
    platformId: "x",
    iconBg: "bg-black ring-1 ring-black/10 dark:ring-white/15",
    icon: XIcon,
    logoSrc: "/logos/x.svg",
  },
  {
    id: "youtube-assist",
    name: "YouTube",
    subtitle: "Community & scripts",
    category: "social",
    path: "/youtube-assist",
    platformId: "youtube",
    iconBg: "bg-white ring-1 ring-black/10 dark:ring-white/15",
    icon: YouTubeIcon,
    logoSrc: "/logos/youtube.svg",
  },
  {
    id: "pinterest-assist",
    name: "Pinterest",
    subtitle: "SEO pins & boards",
    category: "social",
    path: "/pinterest-assist",
    platformId: "pinterest",
    iconBg: "bg-[#E60023]",
    icon: PinterestIcon,
    logoSrc: "/logos/pinterest.svg",
  },
  {
    id: "reddit-assist",
    name: "Reddit",
    subtitle: "Karma & AMAs",
    category: "social",
    path: "/reddit-assist",
    platformId: "reddit",
    iconBg: "bg-[#FF4500]",
    icon: RedditIcon,
    logoSrc: "/logos/reddit.svg",
  },

  // Section 2A: Scheduling & Distribution
  {
    id: "schedule",
    name: "Schedule",
    subtitle: "Multi-channel queue",
    category: "scheduling",
    path: "/schedule",
    iconBg: "bg-[#5A54F9]",
    icon: CalendarClock,
  },
  {
    id: "scheduling-calendar",
    name: "Content Calendar",
    subtitle: "Day, week & month",
    category: "scheduling",
    path: "/tools/scheduling-calendar",
    iconBg: "bg-indigo-600",
    icon: Calendar,
  },
  {
    id: "schedule-first-comment",
    name: "First Comment",
    subtitle: "Auto-plug links",
    category: "scheduling",
    path: "/tools/schedule-first-comment",
    iconBg: "bg-emerald-600",
    icon: MessageCircle,
  },
  {
    id: "evergreen-recycle",
    name: "Evergreen Queue",
    subtitle: "Auto-remix top posts",
    category: "scheduling",
    path: "/tools/evergreen-recycle",
    iconBg: "bg-teal-600",
    icon: Repeat,
  },
  {
    id: "analytics-links",
    name: "Analytics & Links",
    subtitle: "UTMs & best-time heatmap",
    category: "scheduling",
    path: "/tools/analytics-links",
    iconBg: "bg-violet-600",
    icon: BarChart3,
  },
  {
    id: "unified-inbox",
    name: "Unified Inbox",
    subtitle: "Comments & Auto-DM",
    category: "scheduling",
    path: "/tools/unified-inbox",
    iconBg: "bg-cyan-600",
    icon: Inbox,
  },

  // Section 2B: Content Creation Studios
  {
    id: "content-repurposing",
    name: "Repurpose Studio",
    subtitle: "1-to-5 transformer",
    category: "creation",
    path: "/tools/content-repurposing",
    iconBg: "bg-sky-600",
    icon: Sparkles,
  },
  {
    id: "carousel-maker",
    name: "Carousel Maker",
    subtitle: "Visual slide decks",
    category: "creation",
    path: "/tools/carousel-maker",
    iconBg: "bg-fuchsia-600",
    icon: Layers,
  },
  {
    id: "voice-to-post",
    name: "Voice to Post",
    subtitle: "Speech to drafts",
    category: "creation",
    path: "/tools/voice-to-post",
    iconBg: "bg-amber-600",
    icon: Mic,
  },
  {
    id: "content-management",
    name: "Content Library",
    subtitle: "Kanban board & drafts",
    category: "creation",
    path: "/tools/content-management",
    iconBg: "bg-slate-700",
    icon: FileText,
  },
  {
    id: "brand-voice",
    name: "Brand Voice & Vault",
    subtitle: "Voice DNA & swipe file",
    category: "creation",
    path: "/tools/brand-voice",
    iconBg: "bg-rose-600",
    icon: Fingerprint,
  },

  // Section 2C: Workspace & Guides
  {
    id: "team-approvals",
    name: "Team & Approvals",
    subtitle: "Roles & client portals",
    category: "workspace",
    path: "/tools/team-approvals",
    iconBg: "bg-emerald-700",
    icon: UserCheck,
  },
  {
    id: "settings",
    name: "Settings",
    subtitle: "Profiles & channels",
    category: "workspace",
    path: "/settings",
    iconBg: "bg-zinc-700",
    icon: Settings,
  },
  {
    id: "docs",
    name: "Playbooks & Docs",
    subtitle: "Guides & workflows",
    category: "workspace",
    path: "/docs",
    iconBg: "bg-blue-600",
    icon: BookOpen,
  },
];

const CATEGORY_TABS: Array<{ id: AppCategory; label: string }> = [
  { id: "all", label: "All Apps" },
  { id: "social", label: "Social Platforms" },
  { id: "scheduling", label: "Scheduling & Queue" },
  { id: "creation", label: "Creation Studios" },
  { id: "workspace", label: "Workspace" },
];

const TOOL_TOPICS: Array<{
  id: Exclude<AppCategory, "all" | "social">;
  title: string;
  subtitle: string;
  headerGradient: string;
}> = [
  {
    id: "scheduling",
    title: "Scheduling & Distribution",
    subtitle: "Queue posts across channels, manage your calendar, and automate follow-ups",
    headerGradient:
      "bg-gradient-to-r from-[#4338CA] via-[#5A54F9] to-[#0284C7] dark:from-[#3730A3] dark:via-[#4F46E5] dark:to-[#0369A1]",
  },
  {
    id: "creation",
    title: "Creation & Repurposing Studios",
    subtitle: "Turn ideas, voice memos, and long-form articles into ready-to-publish assets",
    headerGradient:
      "bg-gradient-to-r from-[#0369A1] via-[#2563EB] to-[#7C3AED] dark:from-[#075985] dark:via-[#1D4ED8] dark:to-[#6D28D9]",
  },
  {
    id: "workspace",
    title: "Workspace & Guides",
    subtitle: "Account preferences, connected channel settings, and publishing playbooks",
    headerGradient:
      "bg-gradient-to-r from-[#334155] via-[#4338CA] to-[#5A54F9] dark:from-[#1E293B] dark:via-[#3730A3] dark:to-[#4F46E5]",
  },
];

const WorkspaceHub: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<AppCategory>("all");
  const [sortAlphabetical, setSortAlphabetical] = useState(false);
  const [channels, setChannels] = useState<ConnectedChannel[]>([]);

  const displayName = user?.name || "Creator";

  useEffect(() => {
    const unsub = subscribeToConnectedChannels(setChannels);
    return () => unsub();
  }, []);

  const authenticatedCount = useMemo(
    () => channels.filter((c) => c.isConnected).length,
    [channels]
  );

  // Keyboard shortcut '/' to focus app search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const filteredApps = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = DRAWER_APPS.filter((app) => {
      const matchesCategory = activeCategory === "all" || app.category === activeCategory;
      const matchesQuery =
        !query ||
        app.name.toLowerCase().includes(query) ||
        app.subtitle.toLowerCase().includes(query);
      return matchesCategory && matchesQuery;
    });

    if (sortAlphabetical) {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [searchQuery, activeCategory, sortAlphabetical]);

  const socialApps = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return DRAWER_APPS.filter(
      (app) =>
        app.category === "social" &&
        (!query ||
          app.name.toLowerCase().includes(query) ||
          app.subtitle.toLowerCase().includes(query))
    );
  }, [searchQuery]);

  const groupedToolTopics = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return TOOL_TOPICS.map((topic) => ({
      ...topic,
      apps: DRAWER_APPS.filter(
        (app) =>
          app.category === topic.id &&
          (!query ||
            app.name.toLowerCase().includes(query) ||
            app.subtitle.toLowerCase().includes(query))
      ),
    })).filter((group) => group.apps.length > 0);
  }, [searchQuery]);

  const handleLaunchApp = (app: DrawerApp) => {
    if (app.platformId) {
      const channel = channels.find((c) => c.id === app.platformId);
      if (!channel?.isConnected) {
        navigate(`/connect/${app.platformId}?next=${encodeURIComponent(app.path)}`);
        return;
      }
    }
    navigate(app.path);
  };

  const renderAppTile = (app: DrawerApp) => {
    const IconComponent = app.icon;
    const isSocialBrandIcon = app.category === "social";
    const linkedChannel = app.platformId
      ? channels.find((c) => c.id === app.platformId)
      : undefined;
    const isChannelConnected = Boolean(linkedChannel?.isConnected);

    return (
      <button
        key={app.id}
        type="button"
        onClick={() => handleLaunchApp(app)}
        title={
          app.platformId
            ? isChannelConnected
              ? `Open ${app.name} Studio (${linkedChannel?.handle})`
              : `Sign in to ${app.name} to verify and schedule content`
            : `Open ${app.name}`
        }
        className="group flex flex-col items-center text-center p-3 sm:p-4 rounded-2xl transition-colors duration-150 hover:bg-muted/60 dark:hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5A54F9] cursor-pointer"
      >
        <div className="relative">
          <div
            className={`w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-full ${app.iconBg} flex items-center justify-center shadow-sm transition-transform duration-150 ease-out group-hover:-translate-y-1 group-hover:scale-105 group-active:scale-95 overflow-hidden`}
          >
            {isSocialBrandIcon && app.logoSrc ? (
              <img
                src={app.logoSrc}
                alt={`${app.name} logo`}
                draggable={false}
                className="w-full h-full object-cover scale-[1.04]"
              />
            ) : isSocialBrandIcon ? (
              <IconComponent size={64} className="w-full h-full scale-[1.06]" />
            ) : (
              <IconComponent size={28} className="w-7 h-7 text-white" />
            )}
          </div>
          {app.platformId && (
            <span
              className={`absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full border-2 border-card dark:border-zinc-900 flex items-center justify-center shadow-xs ${
                isChannelConnected
                  ? "bg-emerald-500 text-white"
                  : "bg-zinc-200 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-200"
              }`}
              aria-hidden="true"
            >
              {isChannelConnected ? (
                <Check className="w-2.5 h-2.5 stroke-[3]" />
              ) : (
                <Lock className="w-2.5 h-2.5" />
              )}
            </span>
          )}
        </div>

        <span className="mt-3 text-xs sm:text-[13px] font-semibold text-foreground leading-tight tracking-tight line-clamp-1">
          {app.name}
        </span>
        {app.platformId ? (
          <span
            className={`mt-0.5 text-[11px] leading-tight line-clamp-1 ${
              isChannelConnected
                ? "text-emerald-600 dark:text-emerald-400 font-medium"
                : "text-muted-foreground"
            }`}
          >
            {isChannelConnected ? linkedChannel?.handle : "Sign in to connect"}
          </span>
        ) : (
          <span className="mt-0.5 text-[11px] text-muted-foreground leading-tight line-clamp-1">
            {app.subtitle}
          </span>
        )}
      </button>
    );
  };

  const isGroupedOverview = activeCategory === "all" && !sortAlphabetical;
  const totalToolsCount = groupedToolTopics.reduce((acc, g) => acc + g.apps.length, 0);

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground selection:bg-[#5A54F9] selection:text-white">
      <Navbar />

      <main className="flex-1 pt-24 sm:pt-28 pb-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto space-y-6">
          {/* Gradient Headline Strip */}
          <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-r from-[#3730A3] via-[#5A54F9] to-[#7C3AED] dark:from-[#312E81] dark:via-[#4F46E5] dark:to-[#6D28D9] text-white p-6 sm:p-7 shadow-sm">
            <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div className="max-w-2xl space-y-1.5">
                <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-white text-balance">
                  Sign in to your platforms. Schedule everywhere.
                </h1>
                <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
                  Welcome back, {displayName}. Connect your social accounts to verify ownership and
                  publish directly, then launch any scheduling or creation studio below.
                </p>
                <div className="pt-1 flex flex-wrap items-center gap-2 text-xs text-white/85">
                  <span className="tabular-nums font-semibold text-white">
                    {authenticatedCount}/6 channels connected
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{DRAWER_APPS.length} apps ready</span>
                </div>
              </div>

              <div className="flex items-center gap-2 self-start md:self-auto shrink-0">
                <button
                  type="button"
                  onClick={() => navigate("/settings?tab=channels")}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white/15 hover:bg-white/25 text-white border border-white/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-white" />
                  <span>Manage Accounts</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSortAlphabetical((prev) => !prev)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    sortAlphabetical
                      ? "bg-white text-[#4338CA] border-white"
                      : "bg-white/15 hover:bg-white/25 text-white border-white/25"
                  }`}
                >
                  {sortAlphabetical ? (
                    <>
                      <Grid className="w-3.5 h-3.5" />
                      <span>Grouped View</span>
                    </>
                  ) : (
                    <>
                      <ArrowUpDown className="w-3.5 h-3.5" />
                      <span>Sort A–Z</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Search & Category Filter Controls */}
          <div className="flex flex-col gap-3">
            <div className="relative">
              <Search className="w-4 h-4 sm:w-5 sm:h-5 absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search social platforms, scheduling tools, or studios..."
                aria-label="Search apps"
                className="w-full pl-11 pr-12 py-3 sm:py-3.5 rounded-2xl bg-card dark:bg-zinc-900/80 border border-border text-sm text-foreground placeholder:text-muted-foreground shadow-xs focus:outline-none focus:ring-2 focus:ring-[#5A54F9]/40 focus:border-[#5A54F9] transition-all"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              ) : (
                <span className="hidden sm:inline-block absolute right-4 top-1/2 -translate-y-1/2 text-[11px] font-mono text-muted-foreground/70 pointer-events-none">
                  Press /
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {CATEGORY_TABS.map((tab) => {
                const isActive = activeCategory === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveCategory(tab.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isActive
                        ? "bg-foreground text-background"
                        : "bg-card dark:bg-zinc-900/70 border border-border/80 text-muted-foreground hover:text-foreground hover:bg-secondary"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Topic-Containerized App Sections */}
          {filteredApps.length === 0 ? (
            <section className="bg-card dark:bg-zinc-900/70 border border-border rounded-2xl sm:rounded-3xl p-8 sm:p-12 shadow-xs">
              <div className="text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center mx-auto text-muted-foreground">
                  <Search className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-foreground">
                    No apps matched &ldquo;{searchQuery}&rdquo;
                  </h2>
                  <p className="text-xs text-muted-foreground mt-1">
                    Try searching for LinkedIn, Schedule, Carousels, or Calendar.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setActiveCategory("all");
                  }}
                  className="px-4 py-2 rounded-xl bg-secondary hover:bg-muted text-xs font-semibold text-foreground transition-colors cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            </section>
          ) : isGroupedOverview ? (
            <div className="space-y-6">
              {/* CONTAINER 1: Social Media Platforms */}
              {socialApps.length > 0 && (
                <section
                  aria-label="Social Media Platforms"
                  className="overflow-hidden bg-card dark:bg-zinc-900/70 border border-border rounded-2xl sm:rounded-3xl shadow-xs"
                >
                  <div className="bg-gradient-to-r from-[#3730A3] via-[#5A54F9] to-[#7C3AED] dark:from-[#312E81] dark:via-[#4F46E5] dark:to-[#6D28D9] px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-white">
                    <div>
                      <h2 className="font-heading text-base sm:text-lg font-bold tracking-tight text-white">
                        Social Media Platforms
                      </h2>
                      <p className="text-xs text-white/90 mt-0.5">
                        Click any network to sign in with your account and open its content studio
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-white/95 tabular-nums shrink-0">
                      {authenticatedCount}/{socialApps.length} connected
                    </span>
                  </div>

                  <div className="p-5 sm:p-6 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 sm:gap-3">
                    {socialApps.map((app) => renderAppTile(app))}
                  </div>
                </section>
              )}

              {/* CONTAINERIZED TOPIC SECTIONS: Content, Scheduling & Workspace Tools */}
              {groupedToolTopics.length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-baseline justify-between px-1 pt-1">
                    <h2 className="font-heading text-sm font-semibold tracking-tight text-muted-foreground uppercase">
                      Content, Scheduling & Workspace Tools
                    </h2>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {totalToolsCount} tools
                    </span>
                  </div>

                  <div className="space-y-4">
                    {groupedToolTopics.map((topic) => (
                      <section
                        key={topic.id}
                        aria-label={topic.title}
                        className="overflow-hidden bg-card dark:bg-zinc-900/70 border border-border rounded-2xl sm:rounded-3xl shadow-xs"
                      >
                        <div
                          className={`${topic.headerGradient} px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-white`}
                        >
                          <div>
                            <h3 className="font-heading text-sm sm:text-base font-bold tracking-tight text-white">
                              {topic.title}
                            </h3>
                            <p className="text-xs text-white/90 mt-0.5">
                              {topic.subtitle}
                            </p>
                          </div>
                          <span className="text-xs font-semibold text-white/95 tabular-nums shrink-0">
                            {topic.apps.length} {topic.apps.length === 1 ? "tool" : "tools"}
                          </span>
                        </div>

                        <div className="p-5 sm:p-6 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-3">
                          {topic.apps.map((app) => renderAppTile(app))}
                        </div>
                      </section>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Filtered or A-Z Sorted Container */
            <section className="overflow-hidden bg-card dark:bg-zinc-900/70 border border-border rounded-2xl sm:rounded-3xl shadow-xs">
              <div className="bg-gradient-to-r from-[#3730A3] via-[#5A54F9] to-[#7C3AED] dark:from-[#312E81] dark:via-[#4F46E5] dark:to-[#6D28D9] px-5 sm:px-6 py-4 flex items-center justify-between text-white">
                <span className="font-heading text-sm sm:text-base font-bold tracking-tight text-white">
                  {sortAlphabetical
                    ? "All Apps (A–Z)"
                    : CATEGORY_TABS.find((t) => t.id === activeCategory)?.label ?? "Apps"}
                </span>
                <span className="text-xs font-semibold text-white/95 tabular-nums">
                  {filteredApps.length} apps
                </span>
              </div>

              <div className="p-5 sm:p-6 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-4">
                {filteredApps.map((app) => renderAppTile(app))}
              </div>
            </section>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default WorkspaceHub;
