import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Link } from "react-router-dom";
import NewPostModal from "@/components/NewPostModal";
import { LinkedInPostComposerModal } from "@/components/linkedin/LinkedInPostComposerModal";
import { PublishingInfrastructureModal } from "@/components/publishing/PublishingInfrastructureModal";
import { ConnectedChannelsBar } from "@/components/scheduling/ConnectedChannelsBar";
import { GuidedScheduleModal } from "@/components/scheduling/GuidedScheduleModal";
import { SocialPlatformId } from "@/services/socialChannelsService";
import {
  Calendar,
  Grid3X3,
  ChevronDown,
  CheckCircle2,
  X as XIcon,
  Clock,
  Settings,
  Plus,
  List,
  Filter,
  MoreHorizontal,
  Trash2,
  MessageSquare,
  Sparkles,
  User,
  Tag,
  Zap,
  ExternalLink,
  Loader2,
  AlertCircle,
  Send,
  Repeat,
} from "lucide-react";
import { useState, useEffect } from "react";
import {
  subscribeToAllPosts,
  Post,
  auth,
  updatePostSchedule,
  getUserSettings,
  saveUserSettings,
  UserSettings,
  updatePostStatus,
  deletePost,
  publishPostNow,
  syncScheduledPostsToServer,
  getNextAvailableSlot,
  triggerSchedulerRun,
  getQueueSlots,
} from "@/services/firebaseService";
import { getConnectedProfiles, getActiveProfile } from "@/services/linkedinProfileService";
import { LinkedInProfile } from "@/types/linkedin";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

const defaultTimeSlots = [
  { time: "08:15 AM", hours: 8, days: [true, true, true, true, true, false, false] },
  { time: "12:15 PM", hours: 12, days: [true, true, true, true, true, false, false] },
  { time: "05:15 PM", hours: 17, days: [true, true, true, true, true, true, true] },
];

const getPlatformInfo = (platform?: string) => {
  switch (platform) {
    case 'x':
      return { badge: '𝕏', color: '#0f1419', label: 'X', border: 'border-slate-800/20' };
    case 'instagram':
      return { badge: 'IG', color: '#e1306c', label: 'Instagram', border: 'border-pink-500/20' };
    case 'youtube':
      return { badge: 'YT', color: '#ef4444', label: 'YouTube', border: 'border-red-500/20' };
    case 'pinterest':
      return { badge: 'Pin', color: '#e60023', label: 'Pinterest', border: 'border-red-600/20' };
    case 'reddit':
      return { badge: 'rd', color: '#ff4500', label: 'Reddit', border: 'border-orange-500/20' };
    default:
      return { badge: 'in', color: '#0a66c2', label: 'LinkedIn', border: 'border-[#0a66c2]/20' };
  }
};

const SchedulingCalendar = () => {
  const navigate = useNavigate();
  const [showSettings, setShowSettings] = useState(false);
  const [showNewPost, setShowNewPost] = useState(false);
  const [showComposerModal, setShowComposerModal] = useState(false);
  const [showInfrastructureModal, setShowInfrastructureModal] = useState(false);
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [selectedSlotDate, setSelectedSlotDate] = useState<Date | null>(null);
  const [selectedSlotHour, setSelectedSlotHour] = useState<number | undefined>(undefined);

  // Guided Schedule Modal State
  const [showGuidedModal, setShowGuidedModal] = useState(false);
  const [guidedInitialPlatform, setGuidedInitialPlatform] = useState<SocialPlatformId>("linkedin");
  const [guidedInitialDate, setGuidedInitialDate] = useState<Date | null>(null);
  const [guidedInitialTime, setGuidedInitialTime] = useState<string | undefined>(undefined);
  const [guidedInitialStep, setGuidedInitialStep] = useState<1 | 2 | 3 | 4>(1);
  const [isCalculatingNextSlot, setIsCalculatingNextSlot] = useState(false);

  const [view, setView] = useState("week"); // week, month
  const [scheduledPosts, setScheduledPosts] = useState<Post[]>([]);
  const [draftPosts, setDraftPosts] = useState<Post[]>([]);
  const [userSettings, setUserSettings] = useState<UserSettings>({
    timezone: "(GMT+5:30) India Standard Time",
    timeSlots: defaultTimeSlots,
  });
  const [tempSettings, setTempSettings] = useState<UserSettings>(userSettings);
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([
    "linkedin",
    "youtube",
    "x",
    "instagram",
    "pinterest",
    "reddit",
  ]);
  const [currentDate, setCurrentDate] = useState(new Date());

  // Profiles
  const [profiles, setProfiles] = useState<LinkedInProfile[]>([]);
  const [activeProfile, setActiveProfile] = useState<LinkedInProfile | null>(null);
  const [filterProfileId, setFilterProfileId] = useState<string>("all");

  useEffect(() => {
    // Load profiles
    const list = getConnectedProfiles();
    setProfiles(list);
    setActiveProfile(getActiveProfile());

    const fetchSettings = async () => {
      try {
        const settings = await getUserSettings();
        if (settings) {
          setUserSettings(settings);
          setTempSettings(settings);
        } else {
          const serverSlots = await getQueueSlots().catch(() => ({ slots: [] }));
          const mappedSlots = Array.isArray(serverSlots?.slots) && serverSlots.slots.length > 0
            ? serverSlots.slots.map((s: { time: string; days?: boolean[] }) => {
                const match = String(s.time || "08:15").match(/(\d+):(\d+)\s*(AM|PM)?/i);
                let h = match ? parseInt(match[1], 10) : 8;
                const ampm = match?.[3]?.toUpperCase();
                if (ampm === "PM" && h < 12) h += 12;
                if (ampm === "AM" && h === 12) h = 0;
                const daysArr = Array.isArray(s.days) && s.days.length === 7
                  ? s.days
                  : [true, true, true, true, true, false, false];
                return { time: s.time, hours: h, days: daysArr };
              })
            : defaultTimeSlots;
          const fallback = {
            timezone: "(GMT+5:30) India Standard Time",
            timeSlots: mappedSlots,
          };
          setUserSettings(fallback);
          setTempSettings(fallback);
        }
      } catch (e) {
        console.warn("Using default settings", e);
      }
    };
    void fetchSettings();

    const handleSettingsUpdated = () => {
      void fetchSettings();
    };
    window.addEventListener("brandpilot_settings_updated", handleSettingsUpdated);

    const unsubscribe = subscribeToAllPosts((posts) => {
      const drafts = posts.filter((p) => p.status === "draft");
      const scheduledOrPublished = posts.filter((p) => p.status !== "draft");
      setDraftPosts(drafts);
      setScheduledPosts(scheduledOrPublished);

      // Automatically sync scheduled posts with the background server scheduler
      const scheduledOnly = posts.filter((p) => p.status === "scheduled");
      void syncScheduledPostsToServer(scheduledOnly, true);
    });

    return () => {
      window.removeEventListener("brandpilot_settings_updated", handleSettingsUpdated);
      unsubscribe();
    };
  }, []);

  const handlePublishNow = async (post: Post) => {
    if (!post.id) return;
    setPublishingId(post.id);
    toast.loading(`Pushing to ${post.platform || "LinkedIn"}...`, { id: `push-${post.id}` });
    try {
      const result = await publishPostNow(post);
      if (result.success) {
        toast.success(
          result.isSimulated
            ? `Sandbox: Successfully simulated post delivery!`
            : `Successfully published to ${post.platform}!`,
          { id: `push-${post.id}` }
        );
      } else {
        toast.error(`Publish failed: ${result.error}`, { id: `push-${post.id}` });
      }
    } catch (err: unknown) {
      const error = err as Error;
      toast.error(`Error: ${error.message}`, { id: `push-${post.id}` });
    } finally {
      setPublishingId(null);
    }
  };

  const handleAutoScheduleNextSlot = async () => {
    setIsCalculatingNextSlot(true);
    try {
      const nextSlot = await getNextAvailableSlot();
      const date = new Date(nextSlot.nextSlotTime);
      const hours = String(date.getHours()).padStart(2, "0");
      const minutes = String(date.getMinutes()).padStart(2, "0");
      const timeStr = `${hours}:${minutes}`;

      setGuidedInitialPlatform("linkedin");
      setGuidedInitialDate(date);
      setGuidedInitialTime(timeStr);
      setGuidedInitialStep(3);
      setShowGuidedModal(true);
      toast.success(
        `Next peak slot selected: ${date.toLocaleDateString([], {
          weekday: "short",
          month: "short",
          day: "numeric",
        })} at ${nextSlot.formatted}`
      );
    } catch (e) {
      console.error(e);
      setGuidedInitialStep(1);
      setShowGuidedModal(true);
    } finally {
      setIsCalculatingNextSlot(false);
    }
  };

  const handleSaveSettings = async () => {
    try {
      await saveUserSettings(tempSettings);
      setUserSettings(tempSettings);
      setShowSettings(false);
      toast.success("Calendar settings saved!");
    } catch (error) {
      console.error("Failed to save settings:", error);
      toast.error("Failed to save settings");
    }
  };

  const handleAddTimeSlot = () => {
    setTempSettings(prev => ({
      ...prev,
      timeSlots: [...prev.timeSlots, { time: "10:00 AM", hours: 10, days: [true, true, true, true, true, false, false] }]
    }));
  };

  const handleRemoveTimeSlot = (index: number) => {
    setTempSettings(prev => ({
      ...prev,
      timeSlots: prev.timeSlots.filter((_, i) => i !== index)
    }));
  };

  const handleToggleDay = (slotIndex: number, dayIndex: number) => {
    setTempSettings(prev => ({
      ...prev,
      timeSlots: prev.timeSlots.map((slot, idx) =>
        idx === slotIndex
          ? { ...slot, days: slot.days.map((d, dIdx) => (dIdx === dayIndex ? !d : d)) }
          : slot
      ),
    }));
  };

  const handleTimeChange = (slotIndex: number, newTime: string) => {
    const parts = newTime.split(":");
    let hours = parseInt(parts[0], 10);
    if (Number.isNaN(hours)) hours = 9;
    if (newTime.toUpperCase().includes("PM") && hours < 12) hours += 12;
    if (newTime.toUpperCase().includes("AM") && hours === 12) hours = 0;

    setTempSettings(prev => ({
      ...prev,
      timeSlots: prev.timeSlots.map((slot, idx) =>
        idx === slotIndex ? { ...slot, time: newTime, hours } : slot
      ),
    }));
  };

  const handleDragStart = (e: React.DragEvent, post: Post) => {
    if (!post.id) return;
    e.dataTransfer.setData("postId", post.id);
  };

  const handleDrop = async (e: React.DragEvent, targetDate: Date, targetHour: number, targetMinutes = 0) => {
    e.preventDefault();
    const postId = e.dataTransfer.getData("postId");
    if (!postId) return;

    const scheduledDate = new Date(targetDate);
    scheduledDate.setHours(targetHour, targetMinutes, 0, 0);

    try {
      await updatePostSchedule(postId, scheduledDate);
      toast.success("Post rescheduled successfully");
    } catch (error) {
      console.error("Failed to reschedule post:", error);
      toast.error("Failed to reschedule post");
    }
  };

  const handleUnschedule = async (postId: string) => {
    try {
      await updatePostStatus(postId, 'draft');
      toast.success("Post moved to drafts");
    } catch (error) {
      console.error("Failed to unschedule post:", error);
      toast.error("Failed to unschedule post");
    }
  };

  const handleDelete = async (postId: string) => {
    try {
      await deletePost(postId);
      toast.success("Post deleted");
    } catch (error) {
      console.error("Failed to delete post:", error);
      toast.error("Failed to delete post");
    }
  };

  const handleSlotClick = (date: Date, hour: number, minutes = 0) => {
    const d = new Date(date);
    d.setHours(hour, minutes, 0, 0);
    const timeStr = `${String(hour).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
    setSelectedSlotDate(d);
    setSelectedSlotHour(hour);
    setGuidedInitialDate(d);
    setGuidedInitialTime(timeStr);
    setGuidedInitialStep(3);
    setShowGuidedModal(true);
  };

  // Get week days based on currentDate
  const getWeekDays = (baseDate: Date) => {
    const days = [];
    const current = new Date(baseDate);
    // Start from Monday (or Sunday if preferred)
    const day = current.getDay();
    const diff = current.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
    current.setDate(diff);

    for (let i = 0; i < 7; i++) {
      days.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }
    return days;
  };

  // Get month days based on currentDate
  const getMonthDays = (baseDate: Date) => {
    const days = [];
    const year = baseDate.getFullYear();
    const month = baseDate.getMonth();
    
    // First day of month
    const firstDay = new Date(year, month, 1);
    // Last day of month
    const lastDay = new Date(year, month + 1, 0);
    
    // Padding for days before first day of month (start from Sunday or Monday)
    const startingDay = firstDay.getDay(); // 0 is Sunday
    for (let i = startingDay; i > 0; i--) {
      days.push(new Date(year, month, 1 - i));
    }
    
    // Days of current month
    for (let i = 1; i <= lastDay.getDate(); i++) {
      days.push(new Date(year, month, i));
    }
    
    // Padding for days after last day of month to complete grid
    const remainingDays = 35 - days.length > 0 ? 35 - days.length : 42 - days.length;
    for (let i = 1; i <= remainingDays; i++) {
      days.push(new Date(year, month + 1, i));
    }
    
    return days;
  };

  const weekDays = getWeekDays(currentDate);
  const monthDays = getMonthDays(currentDate);

  // Filter posts by platform and profile
  const filteredScheduledPosts = scheduledPosts.filter((p) => {
    if (!selectedPlatforms.includes(p.platform)) return false;
    if (filterProfileId !== "all" && p.platform === "linkedin") {
      const selected = profiles.find((prof) => prof.id === filterProfileId);
      if (selected && p.profileName && p.profileName !== selected.name) return false;
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <Navbar />
      
      <div className="flex-1 flex pt-24 md:pt-28 pb-8 px-4 md:px-6 max-w-7xl w-full mx-auto gap-6">
        {/* Unified Sidebar */}
        <aside className="w-72 xl:w-80 hidden lg:flex flex-col bg-white border border-slate-200/80 rounded-3xl p-5 shadow-2xs shrink-0 divide-y divide-slate-100 gap-5">
          {/* Section 1: Account Scope */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Account Scope</span>
              <button
                onClick={() => navigate("/tools/linkedin-assist")}
                className="text-[10px] font-semibold text-indigo-600 hover:underline"
              >
                Manage
              </button>
            </div>
            <select
              value={filterProfileId}
              onChange={(e) => setFilterProfileId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="all">All Connected Accounts</option>
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} {p.isCompanyPage ? "(Company)" : "(Personal)"}
                </option>
              ))}
            </select>
          </div>

          {/* Section 2: Platform Filter */}
          <div className="pt-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Filter className="w-3 h-3" /> Platforms
              </span>
              <button
                onClick={() => {
                  if (selectedPlatforms.length === 6) {
                    setSelectedPlatforms([]);
                  } else {
                    setSelectedPlatforms(['linkedin', 'instagram', 'x', 'youtube', 'pinterest', 'reddit']);
                  }
                }}
                className="text-[10px] font-semibold text-indigo-600 hover:underline"
              >
                {selectedPlatforms.length === 6 ? "Deselect All" : "Select All"}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {[
                { id: 'linkedin', name: 'LinkedIn', color: '#0a66c2', badge: 'in' },
                { id: 'x', name: 'X', color: '#0f1419', badge: '𝕏' },
                { id: 'instagram', name: 'Instagram', color: '#e1306c', badge: 'IG' },
                { id: 'youtube', name: 'YouTube', color: '#ef4444', badge: 'YT' },
                { id: 'pinterest', name: 'Pinterest', color: '#e60023', badge: 'Pin' },
                { id: 'reddit', name: 'Reddit', color: '#ff4500', badge: 'rd' },
              ].map((plat) => {
                const isSelected = selectedPlatforms.includes(plat.id);
                const count = scheduledPosts.filter(p => p.platform === plat.id).length;
                return (
                  <button
                    key={plat.id}
                    type="button"
                    onClick={() => {
                      if (isSelected) {
                        setSelectedPlatforms(selectedPlatforms.filter(id => id !== plat.id));
                      } else {
                        setSelectedPlatforms([...selectedPlatforms, plat.id]);
                      }
                    }}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
                      isSelected
                        ? 'bg-slate-50 border-slate-200 text-slate-800'
                        : 'bg-white border-transparent text-slate-400 opacity-60 hover:opacity-100'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 truncate">
                      <span
                        className="w-4 h-4 rounded-md flex items-center justify-center text-white text-[8px] font-bold shrink-0"
                        style={{ backgroundColor: plat.color }}
                      >
                        {plat.badge}
                      </span>
                      <span className="truncate text-[11px]">{plat.name}</span>
                    </div>
                    {count > 0 && (
                      <span className="text-[10px] font-bold text-slate-400 ml-1 shrink-0">
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 3: Drafts Queue */}
          <div className="pt-4 flex-1 flex flex-col min-h-0 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Drafts Queue
                </span>
                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-600">
                  {draftPosts.length}
                </span>
              </div>
              <span className="text-[10px] text-slate-400 font-medium">Drag to slot</span>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 max-h-[340px] pr-1">
              {draftPosts.map((post) => (
                <div
                  key={post.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, post)}
                  className="border border-slate-200/80 rounded-xl p-2.5 bg-slate-50/70 hover:bg-white hover:border-indigo-300 transition-all cursor-grab shadow-2xs group relative space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.2 rounded uppercase">
                      {post.platform}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => { e.stopPropagation(); handlePublishNow(post); }}
                        disabled={publishingId === post.id}
                        className="text-indigo-600 hover:text-indigo-800 p-1 rounded hover:bg-indigo-50 transition-colors"
                        title="Publish immediately"
                      >
                        {publishingId === post.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
                      </button>
                      <button
                        onClick={() => handleDelete(post.id!)}
                        className="text-slate-400 hover:text-red-500 p-1 rounded hover:bg-red-50 transition-colors"
                        title="Delete draft"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  <h4 className="text-xs font-bold text-slate-800 line-clamp-1">{post.title}</h4>
                  <p className="text-[11px] text-slate-500 line-clamp-2 leading-tight">{post.content}</p>
                </div>
              ))}
              {draftPosts.length === 0 && (
                <div className="text-center py-6 px-3 rounded-xl border border-dashed border-slate-200/80 bg-slate-50/40">
                  <p className="text-xs font-medium text-slate-500">No pending drafts</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Generate copy in an Assist tool</p>
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* Main Calendar View */}
        <div className="flex-1 flex flex-col gap-4">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="font-bold text-2xl text-slate-900 flex items-center gap-2.5">
                <div className="w-8 h-8 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center">
                  <Calendar className="w-4 h-4" />
                </div>
                Content Calendar
              </h1>
              <p className="text-xs text-slate-500">Plan and auto-dispatch content across your connected channels.</p>
            </div>
            
            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={() => setShowInfrastructureModal(true)}
                className="px-3 py-1.5 border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100/70 rounded-xl font-semibold text-xs text-emerald-800 transition-all flex items-center gap-2 shadow-2xs"
                title="Publishing Engine & API Credentials"
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span>Engine Active</span>
              </button>

              <Link
                to="/tools/evergreen-recycle"
                className="px-3 py-1.5 border border-emerald-300/80 bg-emerald-50 hover:bg-emerald-100 rounded-xl font-semibold text-xs text-emerald-800 transition-all flex items-center gap-1.5 shadow-2xs"
                title="Cross-Platform Content Recycling / Evergreen Auto-Queue"
              >
                <Repeat className="w-3.5 h-3.5 text-emerald-600" />
                <span>Evergreen Queue</span>
              </Link>

              <button 
                onClick={() => {
                  setTempSettings({
                    ...userSettings,
                    timeSlots: userSettings.timeSlots.map((s) => ({ ...s, days: [...s.days] })),
                  });
                  setShowSettings(!showSettings);
                }}
                className="px-3 py-1.5 border border-slate-200 bg-white rounded-xl font-semibold text-xs text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-1.5 shadow-2xs"
              >
                <Clock className="w-3.5 h-3.5 text-slate-500" /> Timing Slots
              </button>

              <button
                onClick={handleAutoScheduleNextSlot}
                disabled={isCalculatingNextSlot}
                className="px-3 py-1.5 border border-amber-300/80 bg-amber-50/80 hover:bg-amber-100 rounded-xl font-semibold text-xs text-amber-900 transition-all flex items-center gap-1.5 shadow-2xs disabled:opacity-60"
                title="Automatically calculate the next high-engagement queue slot"
              >
                {isCalculatingNextSlot ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-600" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 text-amber-600 fill-amber-500/20" />
                )}
                <span>Auto Next Slot</span>
              </button>

              <button 
                onClick={() => {
                  setGuidedInitialPlatform("linkedin");
                  setGuidedInitialDate(null);
                  setGuidedInitialTime(undefined);
                  setGuidedInitialStep(1);
                  setShowGuidedModal(true);
                }}
                className="px-3.5 py-1.5 bg-indigo-600 text-white rounded-xl font-semibold text-xs hover:bg-indigo-700 transition-all flex items-center gap-1.5 shadow-sm shadow-indigo-600/20"
              >
                <Plus className="w-3.5 h-3.5" /> <span>Schedule Post</span>
              </button>
            </div>
          </div>

          {/* Connected Social Media Channels Bar for Onboarding & Fast Scheduling */}
          <ConnectedChannelsBar
            onScheduleForPlatform={(platformId) => {
              setGuidedInitialPlatform(platformId);
              setGuidedInitialDate(null);
              setGuidedInitialTime(undefined);
              setGuidedInitialStep(2); // Direct to step 2 (Calendar) with platform selected
              setShowGuidedModal(true);
            }}
            draftsCount={draftPosts.length}
            scheduledCount={scheduledPosts.length}
          />

          {/* Calendar Card */}
          <div className="bg-white border border-slate-200/80 rounded-3xl p-5 relative flex-1 flex flex-col min-h-[580px] shadow-2xs">
            
            {/* Calendar Controls */}
            <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
              <div className="flex items-center gap-2.5">
                <h2 className="text-base font-bold text-slate-900">
                  {currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
                </h2>
                <div className="flex items-center gap-0.5 bg-slate-50 p-0.5 rounded-xl border border-slate-200/80">
                  <button 
                    onClick={() => {
                      const newDate = new Date(currentDate);
                      if (view === 'week') newDate.setDate(newDate.getDate() - 7);
                      else newDate.setMonth(newDate.getMonth() - 1);
                      setCurrentDate(newDate);
                    }}
                    className="p-1 rounded-lg hover:bg-white text-slate-600 transition-colors"
                  >
                    <ChevronDown className="w-3.5 h-3.5 rotate-90" />
                  </button>
                  <button 
                    onClick={() => setCurrentDate(new Date())}
                    className="px-2.5 py-0.5 text-[11px] font-semibold rounded-lg hover:bg-white text-slate-800 transition-colors"
                  >
                    Today
                  </button>
                  <button 
                    onClick={() => {
                      const newDate = new Date(currentDate);
                      if (view === 'week') newDate.setDate(newDate.getDate() + 7);
                      else newDate.setMonth(newDate.getMonth() + 1);
                      setCurrentDate(newDate);
                    }}
                    className="p-1 rounded-lg hover:bg-white text-slate-600 transition-colors"
                  >
                    <ChevronDown className="w-3.5 h-3.5 -rotate-90" />
                  </button>
                </div>
              </div>
              
              <div className="flex bg-slate-100 p-0.5 rounded-xl">
                <button 
                  onClick={() => setView("week")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${view === 'week' ? 'bg-white shadow-2xs text-indigo-600' : 'text-slate-500 hover:text-slate-900'}`}
                >
                  <List className="w-3.5 h-3.5" /> Week View
                </button>
                <button 
                  onClick={() => setView("month")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${view === 'month' ? 'bg-white shadow-2xs text-indigo-600' : 'text-slate-500 hover:text-slate-900'}`}
                >
                  <Grid3X3 className="w-3.5 h-3.5" /> Month View
                </button>
              </div>
            </div>

            {/* Week View Grid */}
            {view === 'week' ? (
              <div className="grid grid-cols-7 gap-2.5 flex-1 overflow-x-auto">
                {weekDays.map((date) => {
                  const isToday = date.toDateString() === new Date().toDateString();
                  return (
                    <div key={date.toString()} className="flex flex-col min-w-[125px]">
                      {/* Refined Day Header */}
                      <div
                        className={`text-center py-2 px-1.5 rounded-2xl mb-2.5 transition-all ${
                          isToday
                            ? 'bg-indigo-600 text-white shadow-2xs'
                            : 'bg-slate-50 border border-slate-200/60 text-slate-700'
                        }`}
                      >
                        <span className="text-[10px] font-bold uppercase tracking-wider block opacity-75">
                          {date.toLocaleDateString('en-US', { weekday: 'short' })}
                        </span>
                        <span className="text-sm font-extrabold block leading-tight mt-0.5">
                          {date.getDate()}
                        </span>
                      </div>
                      
                      <div className="space-y-2.5 flex-1">
                        {userSettings.timeSlots.map((slot, j) => {
                          const dayIndex = date.getDay() === 0 ? 6 : date.getDay() - 1;
                          if (!slot.days[dayIndex]) return null;

                          const activeDaySlots = userSettings.timeSlots
                            .map((s, idx) => ({ s, idx }))
                            .filter((item) => item.s.days[dayIndex]);

                          const getSlotHourMinute = (s: { time: string; hours: number }) => {
                            const m = String(s.time || "").match(/(\d+):(\d+)\s*(AM|PM)?/i);
                            if (!m) return { hours: s.hours, minutes: 0 };
                            let h = parseInt(m[1], 10);
                            const mins = parseInt(m[2], 10);
                            const ampm = m[3]?.toUpperCase();
                            if (ampm === "PM" && h < 12) h += 12;
                            if (ampm === "AM" && h === 12) h = 0;
                            return { hours: h, minutes: mins };
                          };

                          const currentSlotHM = getSlotHourMinute(slot);

                          const postsInSlot = filteredScheduledPosts.filter((post) => {
                            if (!post.scheduledDate) return false;
                            if (post.scheduledDate.toDateString() !== date.toDateString()) return false;
                            const postMinutes =
                              post.scheduledDate.getHours() * 60 + post.scheduledDate.getMinutes();
                            let nearestIdx = activeDaySlots[0]?.idx ?? j;
                            let minDiff = Infinity;
                            for (const item of activeDaySlots) {
                              const hm = getSlotHourMinute(item.s);
                              const diff = Math.abs(postMinutes - (hm.hours * 60 + hm.minutes));
                              if (diff < minDiff) {
                                minDiff = diff;
                                nearestIdx = item.idx;
                              }
                            }
                            return nearestIdx === j;
                          });

                          return (
                            <div
                              key={j}
                              className="flex flex-col gap-1"
                              onDragOver={(e) => e.preventDefault()}
                              onDrop={(e) => handleDrop(e, date, currentSlotHM.hours, currentSlotHM.minutes)}
                            >
                              <div className="text-[10px] font-bold text-slate-400 flex items-center justify-between px-0.5">
                                <span className="flex items-center gap-1">
                                  <Clock className="w-2.5 h-2.5" /> {slot.time}
                                </span>
                                <span className="text-[8px] uppercase tracking-wider font-semibold text-slate-400/80">Peak</span>
                              </div>
                              
                              {postsInSlot.map(post => {
                                const platInfo = getPlatformInfo(post.platform);
                                return (
                                  <div 
                                    key={post.id}
                                    draggable={post.status === 'scheduled'}
                                    onDragStart={(e) => handleDragStart(e, post)}
                                    className={`w-full border rounded-xl p-2.5 transition-all shadow-2xs group relative bg-white ${
                                      post.status === 'published'
                                        ? 'border-emerald-200 bg-emerald-50/20'
                                        : post.status === 'failed'
                                        ? 'border-rose-200 bg-rose-50/20'
                                        : post.status === 'publishing'
                                        ? 'border-amber-200 bg-amber-50/20'
                                        : `${platInfo.border} hover:border-slate-400`
                                    }`}
                                  >
                                    <div className="flex items-center justify-between mb-1.5">
                                      <div className="flex items-center gap-1.5 min-w-0">
                                        <span
                                          className="w-4 h-4 rounded-md flex items-center justify-center text-white text-[8px] font-bold shrink-0"
                                          style={{ backgroundColor: platInfo.color }}
                                        >
                                          {platInfo.badge}
                                        </span>
                                        <span className="text-[10px] font-bold text-slate-700 truncate max-w-[55px]">
                                          {post.profileName || platInfo.label}
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-1">
                                        {post.status === 'published' && (
                                          <span className="text-[8px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1 py-0.2 rounded-full flex items-center gap-0.5">
                                            <CheckCircle2 className="w-2 h-2" /> Live
                                          </span>
                                        )}
                                        {post.status === 'publishing' && (
                                          <span className="text-[8px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1 py-0.2 rounded-full flex items-center gap-0.5">
                                            <Loader2 className="w-2 h-2 animate-spin" />
                                          </span>
                                        )}
                                        {post.status === 'failed' && (
                                          <span className="text-[8px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-1 py-0.2 rounded-full flex items-center gap-0.5" title={post.errorMessage || "Publish failed"}>
                                            <AlertCircle className="w-2 h-2" />
                                          </span>
                                        )}
                                        <button 
                                          onClick={(e) => { e.stopPropagation(); handleUnschedule(post.id!); }}
                                          className="text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity p-0.5"
                                          title="Unschedule to drafts"
                                        >
                                          <Trash2 className="w-3 h-3" />
                                        </button>
                                      </div>
                                    </div>

                                    <p className="text-xs font-semibold text-slate-900 leading-snug line-clamp-2">{post.title}</p>
                                    
                                    {post.autoFirstComment && (
                                      <div className="flex items-center gap-1 text-[8px] text-emerald-700 font-semibold mt-1 bg-emerald-50 px-1.5 py-0.5 rounded w-fit">
                                        <MessageSquare className="w-2.5 h-2.5" /> 1st Comment
                                      </div>
                                    )}

                                    {post.status === 'published' && post.publishedUrl ? (
                                      <a
                                        href={post.publishedUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        onClick={(e) => e.stopPropagation()}
                                        className="mt-2 w-full py-1 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold flex items-center justify-center gap-1 transition-colors"
                                      >
                                        <span>View Live</span>
                                        <ExternalLink className="w-2.5 h-2.5" />
                                      </a>
                                    ) : (
                                      <button
                                        onClick={(e) => { e.stopPropagation(); handlePublishNow(post); }}
                                        disabled={publishingId === post.id}
                                        className="mt-2 w-full py-1 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-semibold flex items-center justify-center gap-1 shadow-2xs transition-colors disabled:opacity-50"
                                        title="Publish immediately"
                                      >
                                        {publishingId === post.id ? (
                                          <>
                                            <Loader2 className="w-2.5 h-2.5 animate-spin" />
                                            <span>Pushing...</span>
                                          </>
                                        ) : (
                                          <>
                                            <Zap className="w-2.5 h-2.5 text-amber-400 fill-current" />
                                            <span>Push Now</span>
                                          </>
                                        )}
                                      </button>
                                    )}
                                  </div>
                                );
                              })}
                              
                              {postsInSlot.length === 0 && (
                                <div 
                                  onClick={() => handleSlotClick(date, currentSlotHM.hours, currentSlotHM.minutes)}
                                  className="w-full h-11 border border-dashed border-slate-200/80 rounded-xl bg-slate-50/40 hover:bg-indigo-50/30 hover:border-indigo-300 transition-all cursor-pointer flex items-center justify-center gap-1 group text-slate-400 hover:text-indigo-600"
                                >
                                  <Plus className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 transition-opacity" />
                                  <span className="text-[10px] font-medium opacity-0 group-hover:opacity-100 transition-opacity">Schedule</span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* Month View Grid */
              <div className="flex-1 flex flex-col">
                <div className="grid grid-cols-7 gap-2 mb-2">
                  {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map(day => (
                    <div key={day} className="text-[10px] font-bold text-center py-1 rounded-lg text-slate-400 bg-slate-50">
                      {day}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-2 flex-1">
                  {monthDays.map((date, i) => {
                    const isCurrentMonth = date.getMonth() === currentDate.getMonth();
                    const isToday = date.toDateString() === new Date().toDateString();
                    const dayPosts = filteredScheduledPosts.filter(post => post.scheduledDate?.toDateString() === date.toDateString());

                    return (
                      <div 
                        key={i} 
                        onClick={() => handleSlotClick(date, 9)}
                        className={`border border-slate-200/80 rounded-2xl p-2.5 min-h-[105px] flex flex-col cursor-pointer transition-all hover:border-indigo-300 ${!isCurrentMonth ? 'opacity-40 bg-slate-50/40' : 'bg-white'} ${isToday ? 'ring-2 ring-indigo-600' : ''}`}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          const dayIndex = date.getDay() === 0 ? 6 : date.getDay() - 1;
                          const availableSlot = userSettings.timeSlots.find(slot => slot.days[dayIndex]);
                          const m = String(availableSlot?.time || "").match(/(\d+):(\d+)\s*(AM|PM)?/i);
                          let h = m ? parseInt(m[1], 10) : (availableSlot ? availableSlot.hours : 9);
                          const mins = m ? parseInt(m[2], 10) : 0;
                          const ampm = m?.[3]?.toUpperCase();
                          if (ampm === "PM" && h < 12) h += 12;
                          if (ampm === "AM" && h === 12) h = 0;
                          handleDrop(e, date, h, mins);
                        }}
                      >
                        <div className="flex justify-between items-center mb-1">
                          <span className={`text-xs font-bold ${isToday ? 'text-indigo-600' : 'text-slate-700'}`}>{date.getDate()}</span>
                          {dayPosts.length > 0 && (
                            <span className="text-[9px] font-bold bg-indigo-50 text-indigo-700 px-1.5 py-0.2 rounded-full">
                              {dayPosts.length}
                            </span>
                          )}
                        </div>
                        <div className="flex-1 space-y-1 overflow-y-auto">
                          {dayPosts.map(post => {
                            const platInfo = getPlatformInfo(post.platform);
                            return (
                              <div key={post.id} className="text-[10px] font-semibold truncate bg-slate-50/80 p-1 rounded-lg border border-slate-200/70 flex items-center gap-1 group relative">
                                <span
                                  className="w-2 h-2 rounded-full shrink-0"
                                  style={{ backgroundColor: platInfo.color }}
                                />
                                <span className="truncate text-slate-800">{post.title}</span>
                                <button 
                                  onClick={(e) => { e.stopPropagation(); handleUnschedule(post.id!); }}
                                  className="absolute right-1 text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity bg-white px-1 rounded shadow-2xs"
                                >
                                  <XIcon className="w-2.5 h-2.5" />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 md:p-8 max-w-lg w-full border border-slate-200 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Custom Peak Time Slots</h3>
              <button onClick={() => setShowSettings(false)} className="text-slate-400 hover:text-slate-700">
                <XIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <p className="text-xs text-slate-500">
                Set repeating weekly distribution slots. Posts added to your queue will automatically fill the next open slot.
              </p>

              <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                {tempSettings.timeSlots.map((slot, idx) => (
                  <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                    <input
                      type="text"
                      value={slot.time}
                      onChange={(e) => handleTimeChange(idx, e.target.value)}
                      className="w-24 bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs font-bold text-slate-800"
                    />
                    <div className="flex items-center gap-1">
                      {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, dIdx) => (
                        <button
                          key={dIdx}
                          type="button"
                          onClick={() => handleToggleDay(idx, dIdx)}
                          className={`w-5 h-5 rounded text-[9px] font-bold transition-all ${
                            slot.days[dIdx]
                              ? 'bg-[#0a66c2] text-white'
                              : 'bg-white border border-slate-200 text-slate-400'
                          }`}
                        >
                          {day}
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={() => handleRemoveTimeSlot(idx)}
                      className="text-slate-400 hover:text-red-500 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <button
                onClick={handleAddTimeSlot}
                className="w-full py-2 border border-dashed border-slate-300 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> Add Timing Slot
              </button>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                onClick={() => setShowSettings(false)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveSettings}
                className="px-5 py-2 bg-[#0a66c2] text-white rounded-xl text-xs font-bold hover:bg-[#004182]"
              >
                Save Slots
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Guided Multi-Step Scheduler Modal */}
      <GuidedScheduleModal
        isOpen={showGuidedModal}
        onClose={() => setShowGuidedModal(false)}
        initialPlatform={guidedInitialPlatform}
        initialDate={guidedInitialDate}
        initialTime={guidedInitialTime}
        initialStep={guidedInitialStep}
        onScheduled={() => {
          // Scheduled
        }}
      />

      {/* Composer Modal */}
      <LinkedInPostComposerModal
        isOpen={showComposerModal}
        onClose={() => setShowComposerModal(false)}
        initialScheduledDate={selectedSlotDate}
      />

      {/* Publishing & Scheduling Infrastructure Modal */}
      <PublishingInfrastructureModal
        isOpen={showInfrastructureModal}
        onClose={() => setShowInfrastructureModal(false)}
      />

      <Footer />
    </div>
  );
};

export default SchedulingCalendar;
