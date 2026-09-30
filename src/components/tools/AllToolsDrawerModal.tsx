import React, { useState, useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  X,
  Sparkles,
  Calendar,
  Repeat,
  Layers,
  FileText,
  Mic,
  Settings,
  BookOpen,
  DollarSign,
  TrendingUp,
  Share2,
  ExternalLink,
  ChevronRight,
  Command,
} from "lucide-react";
import {
  LinkedInIcon,
  XIcon,
  InstagramIcon,
  YouTubeIcon,
  PinterestIcon,
  RedditIcon,
} from "@/components/channels/ChannelIcons";

export interface ToolItem {
  id: string;
  name: string;
  subtitle: string;
  category: "assist" | "creation" | "automation" | "system";
  path: string;
  badge?: string;
  badgeColor?: string;
  gradient: string;
  icon: React.ComponentType<{ className?: string; size?: number }>;
  description: string;
  hotkey?: string;
}

const ALL_BRANDPILOT_TOOLS: ToolItem[] = [
  {
    id: "multi-step-schedule",
    name: "Schedule",
    subtitle: "Multi-Platform Flow",
    category: "automation",
    path: "/schedule",
    badge: "Step-by-Step",
    badgeColor: "bg-blue-600 text-white",
    gradient: "from-blue-600 via-indigo-600 to-violet-600",
    icon: Calendar,
    description: "Select BrandPilot AI created content and schedule across multiple social channels in 4 easy steps.",
  },
  {
    id: "evergreen-recycle",
    name: "Evergreen Queue",
    subtitle: "AI Content Recycling",
    category: "automation",
    path: "/tools/evergreen-recycle",
    badge: "AI 30-90d",
    badgeColor: "bg-emerald-500 text-white",
    gradient: "from-emerald-500 via-teal-500 to-cyan-600",
    icon: Repeat,
    description: "Auto-repost & remix top-performing posts after 30, 60, or 90 days with fresh Gemini viral hooks.",
  },
  {
    id: "scheduling-calendar",
    name: "Calendar",
    subtitle: "Unified Multi-Channel",
    category: "automation",
    path: "/tools/scheduling-calendar",
    badge: "Publish",
    badgeColor: "bg-indigo-500 text-white",
    gradient: "from-indigo-600 via-indigo-500 to-violet-600",
    icon: Calendar,
    description: "Day, Week, and Month scheduling grid with automated publishing queues and timezone syncing.",
  },
  {
    id: "content-repurposing",
    name: "Repurpose",
    subtitle: "1-to-5 Transformer",
    category: "creation",
    path: "/tools/content-repurposing",
    badge: "1-Click",
    badgeColor: "bg-cyan-500 text-white",
    gradient: "from-cyan-500 via-blue-500 to-indigo-600",
    icon: Sparkles,
    description: "Turn 1 core idea, article, or video into 5 platform-native posts in 30 seconds.",
  },
  {
    id: "carousel-maker",
    name: "Carousels",
    subtitle: "Slide Deck Studio",
    category: "creation",
    path: "/tools/carousel-maker",
    badge: "Visuals",
    badgeColor: "bg-fuchsia-500 text-white",
    gradient: "from-fuchsia-500 via-purple-600 to-pink-600",
    icon: Layers,
    description: "Design high-converting PDF carousels with custom styles, typography, and viral templates.",
  },
  {
    id: "voice-to-post",
    name: "Voice to Post",
    subtitle: "Audio Thought Studio",
    category: "creation",
    path: "/tools/voice-to-post",
    badge: "Audio AI",
    badgeColor: "bg-amber-500 text-white",
    gradient: "from-amber-500 via-orange-500 to-rose-500",
    icon: Mic,
    description: "Record spontaneous voice memos and convert them into structured, high-hook posts.",
  },
  {
    id: "linkedin-assist",
    name: "LinkedIn",
    subtitle: "B2B Operating System",
    category: "assist",
    path: "/linkedin-assist",
    badge: "High ROI",
    badgeColor: "bg-[#0A66C2] text-white",
    gradient: "from-[#0A66C2] via-blue-600 to-sky-600",
    icon: LinkedInIcon,
    description: "Algorithm simulator, persona modeling, viral hook generator, and ghostwriting engine.",
  },
  {
    id: "x-assist",
    name: "xAssist",
    subtitle: "X / Twitter Threads",
    category: "assist",
    path: "/x-assist",
    badge: "Viral",
    badgeColor: "bg-zinc-800 text-white",
    gradient: "from-zinc-900 via-neutral-900 to-zinc-800",
    icon: XIcon,
    description: "Thread architect, viral tweet remixer, hook analyzer, and tweet scheduling manager.",
  },
  {
    id: "instagram-assist",
    name: "Instagram",
    subtitle: "Reels & Carousels",
    category: "assist",
    path: "/instagram-assist",
    badge: "Reels",
    badgeColor: "bg-pink-500 text-white",
    gradient: "from-[#f09433] via-[#dc2743] to-[#bc1888]",
    icon: InstagramIcon,
    description: "Reel script outlines, caption hooks, carousel outlines, and trending hashtag optimizer.",
  },
  {
    id: "youtube-assist",
    name: "YouTube",
    subtitle: "Video & Shorts Studio",
    category: "assist",
    path: "/youtube-assist",
    badge: "Scripts",
    badgeColor: "bg-red-600 text-white",
    gradient: "from-red-600 via-rose-600 to-red-700",
    icon: YouTubeIcon,
    description: "Video script outlines, timestamps, community tab posts, and high-CTR thumbnail concepts.",
  },
  {
    id: "pinterest-assist",
    name: "Pinterest",
    subtitle: "SEO & Traffic Pins",
    category: "assist",
    path: "/pinterest-assist",
    badge: "SEO",
    badgeColor: "bg-[#BD081C] text-white",
    gradient: "from-[#BD081C] via-red-600 to-rose-700",
    icon: PinterestIcon,
    description: "Search-optimized pin descriptions, keyword strategy, and long-tail traffic scheduler.",
  },
  {
    id: "reddit-assist",
    name: "Reddit",
    subtitle: "Karma & Community",
    category: "assist",
    path: "/reddit-assist",
    badge: "Karma",
    badgeColor: "bg-[#FF4500] text-white",
    gradient: "from-[#FF4500] via-orange-500 to-amber-600",
    icon: RedditIcon,
    description: "High-karma case studies, AMA blueprints, anti-self-promotion guides, and markdown posts.",
  },
  {
    id: "content-management",
    name: "Content Library",
    subtitle: "Kanban Board & Assets",
    category: "automation",
    path: "/tools/content-management",
    badge: "Kanban",
    badgeColor: "bg-emerald-600 text-white",
    gradient: "from-emerald-600 via-teal-600 to-green-600",
    icon: FileText,
    description: "Manage drafts, reviews, approvals, and scheduled posts in a clean drag-and-drop board.",
  },
  {
    id: "settings",
    name: "Settings",
    subtitle: "Profiles & Accounts",
    category: "system",
    path: "/settings",
    gradient: "from-zinc-600 via-zinc-700 to-zinc-800",
    icon: Settings,
    description: "Connected social accounts, time slot preferences, brand voice calibration, and team info.",
  },
  {
    id: "docs",
    name: "Playbooks",
    subtitle: "Guides & Algorithms",
    category: "system",
    path: "/docs",
    gradient: "from-sky-500 via-indigo-600 to-blue-700",
    icon: BookOpen,
    description: "Platform growth playbooks, 2026 algorithm breakdowns, and step-by-step scheduling guides.",
  },
  {
    id: "pricing",
    name: "Upgrade",
    subtitle: "Plans & Credits",
    category: "system",
    path: "/pricing",
    badge: "PRO",
    badgeColor: "bg-gradient-to-r from-amber-400 to-yellow-500 text-black font-extrabold",
    gradient: "from-amber-400 via-yellow-500 to-amber-600",
    icon: DollarSign,
    description: "Unlimited AI generations, 30 channels, team workspaces, and advanced analytics.",
  },
];

const DOCK_TOOL_IDS = ["evergreen-recycle", "scheduling-calendar", "content-repurposing", "carousel-maker"];

interface AllToolsDrawerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AllToolsDrawerModal: React.FC<AllToolsDrawerModalProps> = ({ isOpen, onClose }) => {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<"all" | "assist" | "creation" | "automation">("all");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  // Focus search input on open
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 100);
      return () => clearTimeout(timer);
    } else {
      setSearch("");
      setSelectedCategory("all");
    }
  }, [isOpen]);

  // Keyboard shortcut: Escape to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Filter tools based on search and category
  const filteredTools = useMemo(() => {
    return ALL_BRANDPILOT_TOOLS.filter((tool) => {
      const matchesSearch =
        tool.name.toLowerCase().includes(search.toLowerCase()) ||
        tool.subtitle.toLowerCase().includes(search.toLowerCase()) ||
        tool.description.toLowerCase().includes(search.toLowerCase());

      const matchesCategory =
        selectedCategory === "all" ||
        (selectedCategory === "assist" && tool.category === "assist") ||
        (selectedCategory === "creation" && tool.category === "creation") ||
        (selectedCategory === "automation" && (tool.category === "automation" || tool.category === "system"));

      return matchesSearch && matchesCategory;
    });
  }, [search, selectedCategory]);

  const dockTools = useMemo(() => {
    return ALL_BRANDPILOT_TOOLS.filter((t) => DOCK_TOOL_IDS.includes(t.id));
  }, []);

  const handleSelectTool = (path: string) => {
    onClose();
    navigate(path);
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[99995] flex items-center justify-center p-3 sm:p-6 overflow-hidden">
          {/* iOS Springboard Frosted Glass Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/75 backdrop-blur-2xl cursor-default"
            onClick={onClose}
          />

          {/* iPhone Home Screen App Drawer Window */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 15 }}
            transition={{ type: "spring", damping: 26, stiffness: 320 }}
            className="relative z-10 w-full max-w-4xl max-h-[92vh] flex flex-col rounded-[32px] sm:rounded-[38px] border border-white/20 bg-gradient-to-b from-zinc-900/95 via-zinc-950/98 to-black/95 shadow-[0_25px_70px_rgba(0,0,0,0.85)] text-white overflow-hidden"
          >
            {/* iOS Dynamic Status Bar Header */}
            <div className="pt-4 px-6 pb-3 flex items-center justify-between border-b border-white/10 shrink-0">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-zinc-300">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>BrandPilot OS</span>
                </div>
                <h2 className="text-sm sm:text-base font-bold text-white tracking-tight">
                  All Tools & Studios
                </h2>
                <span className="hidden sm:inline-block text-[11px] text-zinc-400 bg-white/[0.06] px-2 py-0.5 rounded-md border border-white/10">
                  {ALL_BRANDPILOT_TOOLS.length} Apps
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-zinc-400 font-mono bg-white/[0.08] px-2 py-1 rounded-lg border border-white/10">
                  <Command className="w-3 h-3" />
                  <span>Esc to Close</span>
                </span>
                <button
                  type="button"
                  onClick={onClose}
                  className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-zinc-300 hover:text-white transition-colors cursor-pointer"
                  title="Close launcher"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* iOS Spotlight Search & Category Filter */}
            <div className="px-5 sm:px-8 pt-4 pb-2 shrink-0 space-y-3">
              {/* Search Bar */}
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search tools, platforms, or AI engines..."
                  className="w-full pl-10 pr-10 py-2.5 rounded-2xl bg-white/[0.07] border border-white/15 text-xs sm:text-sm text-white placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-400/80 transition-all shadow-inner"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white p-1 rounded-full cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Category Segment Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                {[
                  { id: "all", label: "All Tools" },
                  { id: "automation", label: "Queue & Automation" },
                  { id: "creation", label: "Creation Studios" },
                  { id: "assist", label: "Platform Assists" },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id as typeof selectedCategory)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                      selectedCategory === cat.id
                        ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30"
                        : "bg-white/[0.05] text-zinc-300 hover:bg-white/10 hover:text-white border border-white/10"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* iOS Home Screen App Grid (Scrollable) */}
            <div className="flex-1 overflow-y-auto px-5 sm:px-8 py-4 scrollbar-thin scrollbar-thumb-white/20">
              {filteredTools.length === 0 ? (
                <div className="py-16 text-center">
                  <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mx-auto mb-3 text-zinc-400">
                    <Search className="w-6 h-6" />
                  </div>
                  <h3 className="text-sm font-bold text-white mb-1">No tools matched "{search}"</h3>
                  <p className="text-xs text-zinc-400">Try searching for "repurpose", "evergreen", "calendar", or a platform.</p>
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-y-6 gap-x-3 sm:gap-x-4">
                  {filteredTools.map((tool) => {
                    const IconComponent = tool.icon;
                    return (
                      <motion.button
                        key={tool.id}
                        type="button"
                        onClick={() => handleSelectTool(tool.path)}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="group flex flex-col items-center text-center cursor-pointer p-1 rounded-2xl hover:bg-white/[0.04] transition-colors"
                      >
                        {/* iOS Squircle App Icon */}
                        <div className="relative">
                          <div
                            className={`w-14 h-14 sm:w-16 sm:h-16 rounded-[22%] bg-gradient-to-br ${tool.gradient} p-3.5 flex items-center justify-center shadow-lg shadow-black/40 border border-white/25 group-hover:shadow-indigo-500/25 transition-all`}
                          >
                            <IconComponent size={28} className="w-7 h-7 sm:w-8 sm:h-8 text-white drop-shadow-sm" />
                          </div>

                          {/* App Badge */}
                          {tool.badge && (
                            <span
                              className={`absolute -top-1.5 -right-1 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-tight shadow-sm border border-white/30 ${
                                tool.badgeColor || "bg-indigo-600 text-white"
                              }`}
                            >
                              {tool.badge}
                            </span>
                          )}
                        </div>

                        {/* App Label */}
                        <div className="mt-2 w-full max-w-[84px] sm:max-w-[96px]">
                          <span className="block text-[11px] sm:text-xs font-semibold text-zinc-100 group-hover:text-white truncate">
                            {tool.name}
                          </span>
                          <span className="block text-[9px] text-zinc-400 truncate opacity-80 group-hover:opacity-100">
                            {tool.subtitle}
                          </span>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* iOS Frosted Bottom Dock (Quick Launcher) */}
            <div className="p-3 sm:p-4 bg-white/[0.03] border-t border-white/10 shrink-0">
              <div className="max-w-md mx-auto rounded-[24px] bg-white/[0.08] backdrop-blur-2xl border border-white/20 p-2 flex items-center justify-around shadow-xl">
                {dockTools.map((tool) => {
                  const Icon = tool.icon;
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => handleSelectTool(tool.path)}
                      title={`${tool.name} - ${tool.subtitle}`}
                      className="group flex flex-col items-center gap-1 p-1 rounded-xl hover:bg-white/10 transition-all cursor-pointer"
                    >
                      <div
                        className={`w-10 h-10 rounded-[22%] bg-gradient-to-br ${tool.gradient} flex items-center justify-center shadow-md border border-white/25 group-hover:scale-105 transition-transform`}
                      >
                        <Icon size={20} className="w-5 h-5 text-white" />
                      </div>
                      <span className="text-[10px] font-medium text-zinc-300 group-hover:text-white truncate max-w-[64px]">
                        {tool.name}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* iOS Home Indicator Bar */}
              <div
                onClick={onClose}
                className="w-28 h-1 bg-white/30 hover:bg-white/60 rounded-full mx-auto mt-3 cursor-pointer transition-colors"
                title="Swipe or click to close"
              />
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
};
