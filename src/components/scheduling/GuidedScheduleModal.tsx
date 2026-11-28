import React, { useState, useEffect } from "react";
import {
  X,
  Calendar as CalendarIcon,
  Clock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Plus,
  Send,
  MessageSquare,
  ArrowRight,
  ArrowLeft,
  Filter,
  FileText,
  ExternalLink,
  Layers,
  AlertCircle,
  ThumbsUp,
  MessageCircle,
  Repeat2,
  Share2,
} from "lucide-react";
import {
  ConnectedChannel,
  SocialPlatformId,
  subscribeToConnectedChannels,
} from "@/services/socialChannelsService";
import {
  Post,
  savePost,
  subscribeToAllPosts,
  syncScheduledPostsToServer,
} from "@/services/firebaseService";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

interface GuidedScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialPlatform?: SocialPlatformId;
  initialDate?: Date | null;
  initialTime?: string;
  initialContent?: string;
  initialTitle?: string;
  initialStep?: 1 | 2 | 3 | 4;
  onScheduled?: (post: Post) => void;
}

export const GuidedScheduleModal: React.FC<GuidedScheduleModalProps> = ({
  isOpen,
  onClose,
  initialPlatform = "linkedin",
  initialDate = null,
  initialTime,
  initialContent = "",
  initialTitle = "",
  initialStep = 1,
  onScheduled,
}) => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState<number>(initialStep);
  const [channels, setChannels] = useState<ConnectedChannel[]>([]);
  const [selectedPlatformId, setSelectedPlatformId] = useState<SocialPlatformId>(initialPlatform);

  // Calendar / Date selection state
  const [calendarViewDate, setCalendarViewDate] = useState<Date>(initialDate || new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(() => {
    if (initialDate) return new Date(initialDate);
    const d = new Date();
    d.setDate(d.getDate() + 1); // Default to tomorrow
    d.setHours(8, 15, 0, 0);
    return d;
  });

  // Posts selection state
  const [availablePosts, setAvailablePosts] = useState<Post[]>([]);
  const [postSourceTab, setPostSourceTab] = useState<"existing" | "new">("existing");
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [filterDraftsByPlatform, setFilterDraftsByPlatform] = useState(true);

  // New post fields
  const [postTitle, setPostTitle] = useState(initialTitle);
  const [postContent, setPostContent] = useState(initialContent);

  // Timing state
  const [selectedPeakSlotIndex, setSelectedPeakSlotIndex] = useState<number>(0);
  const [isCustomTime, setIsCustomTime] = useState(Boolean(initialTime));
  const [customTimeValue, setCustomTimeValue] = useState(initialTime || "08:15");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load channels and posts on open
  useEffect(() => {
    if (!isOpen) return;
    const unsubChannels = subscribeToConnectedChannels(setChannels);
    const unsubPosts = subscribeToAllPosts(setAvailablePosts);

    setSelectedPlatformId(initialPlatform || "linkedin");
    setCurrentStep(initialStep || 1);
    setSelectedPeakSlotIndex(0);
    setSelectedPostId(null);

    if (initialContent) {
      setPostContent(initialContent);
      setPostSourceTab("new");
    } else {
      setPostContent("");
      setPostSourceTab("existing");
    }
    setPostTitle(initialTitle || "");

    if (initialDate) {
      const d = new Date(initialDate);
      setSelectedDate(d);
      setCalendarViewDate(d);
    } else {
      const d = new Date();
      d.setDate(d.getDate() + 1);
      d.setHours(8, 15, 0, 0);
      setSelectedDate(d);
      setCalendarViewDate(new Date());
    }

    if (initialTime) {
      setIsCustomTime(true);
      setCustomTimeValue(initialTime);
    } else {
      setIsCustomTime(false);
      setCustomTimeValue("08:15");
    }

    return () => {
      unsubChannels();
      unsubPosts();
    };
  }, [isOpen, initialPlatform, initialStep, initialContent, initialTitle, initialDate, initialTime]);

  if (!isOpen) return null;

  const currentChannel = channels.find((c) => c.id === selectedPlatformId) || channels[0] || {
    id: "linkedin",
    name: "LinkedIn",
    brandColor: "#0a66c2",
    brandBg: "bg-[#0a66c2]",
    charLimit: 3000,
    handle: "@user",
    displayName: "User",
    avatarUrl: "",
    isConnected: true,
    followerCount: "",
    assistUrl: "/linkedin-assist",
    formats: [],
    bestTimesDescription: "",
    peakSlots: [],
  };

  // Filter posts available to schedule
  const displayedDrafts = availablePosts.filter((p) => {
    if (filterDraftsByPlatform) {
      const normalizedPostPlatform = (p.platform as string) === "twitter" ? "x" : p.platform;
      return normalizedPostPlatform === selectedPlatformId;
    }
    return true;
  });

  // Calculate calendar days
  const year = calendarViewDate.getFullYear();
  const month = calendarViewDate.getMonth();
  const firstDayOfMonth = new Date(year, month, 1);
  const lastDayOfMonth = new Date(year, month + 1, 0);

  // Sunday = 0, Monday = 1, adjust to Monday start
  let startOffset = firstDayOfMonth.getDay() - 1;
  if (startOffset === -1) startOffset = 6;

  const daysInMonth = lastDayOfMonth.getDate();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const prevMonth = () => {
    setCalendarViewDate(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setCalendarViewDate(new Date(year, month + 1, 1));
  };

  const handleSelectDate = (dayNumber: number) => {
    const newDate = new Date(year, month, dayNumber);
    // Retain existing hour and minute
    newDate.setHours(selectedDate.getHours(), selectedDate.getMinutes(), 0, 0);
    setSelectedDate(newDate);
  };

  const isDaySelected = (dayNumber: number) => {
    return (
      selectedDate.getFullYear() === year &&
      selectedDate.getMonth() === month &&
      selectedDate.getDate() === dayNumber
    );
  };

  const isDayPast = (dayNumber: number) => {
    const d = new Date(year, month, dayNumber);
    d.setHours(23, 59, 59, 999);
    return d < today;
  };

  const isDayToday = (dayNumber: number) => {
    return (
      today.getFullYear() === year &&
      today.getMonth() === month &&
      today.getDate() === dayNumber
    );
  };

  // Quick date pickers
  const setQuickDate = (daysAhead: number) => {
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    d.setHours(selectedDate.getHours(), selectedDate.getMinutes(), 0, 0);
    setSelectedDate(d);
    setCalendarViewDate(new Date(d.getFullYear(), d.getMonth(), 1));
  };

  // Format date helper
  const formatSelectedDate = (d: Date) => {
    return d.toLocaleDateString("en-US", {
      weekday: "long",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  // Select existing post
  const handleSelectExistingPost = (post: Post) => {
    setSelectedPostId(post.id || null);
    setPostTitle(post.title);
    setPostContent(post.content);
  };

  // Handle final schedule submit
  const handleConfirmSchedule = async () => {
    if (!postContent.trim()) {
      toast.error("Post content cannot be empty");
      return;
    }

    setIsSubmitting(true);
    try {
      // Calculate final date and time
      const finalDate = new Date(selectedDate);
      if (isCustomTime) {
        const [hoursStr, minsStr] = (customTimeValue || "08:15").split(":");
        const parsedH = Number.isFinite(parseInt(hoursStr, 10)) ? parseInt(hoursStr, 10) : 8;
        const parsedM = Number.isFinite(parseInt(minsStr, 10)) ? parseInt(minsStr, 10) : 15;
        finalDate.setHours(parsedH, parsedM, 0, 0);
      } else {
        const slot = currentChannel.peakSlots[selectedPeakSlotIndex] || currentChannel.peakSlots[0] || {
          hours: 9,
          minutes: 0,
        };
        finalDate.setHours(slot.hours, slot.minutes, 0, 0);
      }

      const postData: Omit<Post, "id" | "authorUID" | "createdAt"> & { id?: string } = {
        id: selectedPostId || undefined,
        title: postTitle.trim() || `${currentChannel.name} Update`,
        content: postContent,
        platform: selectedPlatformId,
        status: "scheduled",
        scheduledDate: finalDate,
        profileName: currentChannel.displayName,
        profileHandle: currentChannel.handle,
        profileAvatar: currentChannel.avatarUrl,
        tags: [`From ${currentChannel.name} Assist`],
      };

      const result = await savePost(postData);
      syncScheduledPostsToServer([
        {
          ...postData,
          id: result.id,
          authorUID: "current",
          createdAt: new Date(),
        },
      ]);

      toast.success(
        `🎉 Successfully scheduled for ${currentChannel.name} on ${finalDate.toLocaleDateString()} at ${finalDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}!`
      );

      if (onScheduled) {
        onScheduled({
          ...postData,
          id: result.id,
          authorUID: "current",
          createdAt: new Date(),
        });
      }

      onClose();
    } catch (err) {
      console.error("Error scheduling post:", err);
      toast.error("Failed to schedule post. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-3xl w-full shadow-2xl border border-slate-200 flex flex-col max-h-[92vh] overflow-hidden">
        
        {/* Modal Top Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shadow-sm font-bold text-sm"
              style={{ backgroundColor: currentChannel.brandColor }}
            >
              {selectedPlatformId === "linkedin" && "in"}
              {selectedPlatformId === "instagram" && "IG"}
              {selectedPlatformId === "x" && "𝕏"}
              {selectedPlatformId === "youtube" && "YT"}
              {selectedPlatformId === "pinterest" && "Pin"}
              {selectedPlatformId === "reddit" && "rd"}
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                Guided Content Scheduler
                <span className="text-xs px-2 py-0.5 rounded-full font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
                  Step {currentStep} of 4
                </span>
              </h2>
              <p className="text-xs text-slate-500">
                {currentStep === 1 && "Choose which platform to publish to"}
                {currentStep === 2 && "Select your publishing date on the calendar"}
                {currentStep === 3 && "Pick an existing draft or compose new content"}
                {currentStep === 4 && "Choose optimal peak engagement time"}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200/50 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Multi-Step Visual Progress Bar */}
        <div className="bg-slate-100/80 px-6 py-2 border-b border-slate-200/60 flex items-center justify-between text-xs font-semibold">
          {[
            { step: 1, label: "Platform" },
            { step: 2, label: "Date" },
            { step: 3, label: "Select Post" },
            { step: 4, label: "Timing & Confirm" },
          ].map((item, idx) => (
            <React.Fragment key={item.step}>
              <button
                onClick={() => {
                  if (item.step < currentStep) setCurrentStep(item.step);
                }}
                disabled={item.step > currentStep}
                className={`flex items-center gap-1.5 transition-colors ${
                  currentStep === item.step
                    ? "text-[#0a66c2] font-bold"
                    : currentStep > item.step
                    ? "text-emerald-600 hover:underline cursor-pointer"
                    : "text-slate-400 cursor-not-allowed"
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                    currentStep === item.step
                      ? "bg-[#0a66c2] text-white shadow-xs"
                      : currentStep > item.step
                      ? "bg-emerald-500 text-white"
                      : "bg-slate-200 text-slate-500"
                  }`}
                >
                  {currentStep > item.step ? "✓" : item.step}
                </div>
                <span>{item.label}</span>
              </button>
              {idx < 3 && <div className="flex-1 max-w-8 h-0.5 bg-slate-200 mx-2" />}
            </React.Fragment>
          ))}
        </div>

        {/* Modal Body Container */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          
          {/* ================= STEP 1: SELECT PLATFORM ================= */}
          {currentStep === 1 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-sm text-slate-800">Select Target Platform</h3>
                  <p className="text-xs text-slate-500">
                    Pick where you want this post scheduled. Formatting & character limits adjust automatically.
                  </p>
                </div>
                <button
                  onClick={() => navigate(currentChannel.assistUrl)}
                  className="text-xs font-semibold text-[#0a66c2] hover:underline flex items-center gap-1"
                >
                  Open {currentChannel.name} Assist <ExternalLink className="w-3 h-3" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-1">
                {channels.map((channel) => {
                  const isSelected = selectedPlatformId === channel.id;
                  return (
                    <div
                      key={channel.id}
                      onClick={() => {
                        setSelectedPlatformId(channel.id);
                        setSelectedPeakSlotIndex(0);
                      }}
                      className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex flex-col justify-between gap-3 text-left relative group ${
                        isSelected
                          ? "border-[#0a66c2] bg-[#0a66c2]/5 shadow-sm"
                          : "border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50/50"
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2.5">
                          <div
                            className="w-8 h-8 rounded-xl flex items-center justify-center text-white text-xs font-bold shadow-xs"
                            style={{ backgroundColor: channel.brandColor }}
                          >
                            {channel.id === "linkedin" && "in"}
                            {channel.id === "instagram" && "IG"}
                            {channel.id === "x" && "𝕏"}
                            {channel.id === "youtube" && "YT"}
                            {channel.id === "pinterest" && "Pin"}
                            {channel.id === "reddit" && "rd"}
                          </div>
                          <div>
                            <h4 className="font-bold text-xs text-slate-900">{channel.name}</h4>
                            <p className="text-[11px] text-slate-500">{channel.handle}</p>
                          </div>
                        </div>
                        {isSelected ? (
                          <div className="w-5 h-5 rounded-full bg-[#0a66c2] text-white flex items-center justify-center text-xs">
                            ✓
                          </div>
                        ) : (
                          <div className="w-5 h-5 rounded-full border border-slate-300 group-hover:border-slate-400" />
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="text-slate-500 font-medium">Limit: {channel.charLimit.toLocaleString()} chars</span>
                          {channel.isConnected ? (
                            <span className="text-emerald-600 font-bold bg-emerald-50 px-1.5 py-0.5 rounded">
                              Authenticated
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onClose();
                                navigate(`/connect/${channel.id}?next=/tools/scheduling-calendar`);
                              }}
                              className="text-amber-700 font-bold bg-amber-50 hover:bg-amber-100 px-1.5 py-0.5 rounded cursor-pointer"
                            >
                              Authenticate →
                            </button>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {channel.formats.slice(0, 2).map((fmt, i) => (
                            <span key={i} className="text-[9px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-medium">
                              {fmt}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Channel Stats Callout */}
              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-2.5 h-2.5 rounded-full ${
                      currentChannel.isConnected ? "bg-emerald-500 animate-pulse" : "bg-amber-500"
                    }`}
                  />
                  <div>
                    {currentChannel.isConnected ? (
                      <>
                        <span className="font-bold text-slate-800">{currentChannel.name} Verified: </span>
                        <span className="text-slate-600">
                          {currentChannel.displayName} ({currentChannel.handle})
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="font-bold text-slate-800">{currentChannel.name} Not Authenticated: </span>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            navigate(`/connect/${currentChannel.id}?next=/tools/scheduling-calendar`);
                          }}
                          className="text-indigo-600 font-bold hover:underline cursor-pointer"
                        >
                          Sign in & verify account →
                        </button>
                      </>
                    )}
                  </div>
                </div>
                <span className="text-slate-500 text-[11px]">
                  Peak windows: {currentChannel.bestTimesDescription}
                </span>
              </div>
            </div>
          )}

          {/* ================= STEP 2: SELECT DATE (THE CALENDAR) ================= */}
          {currentStep === 2 && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                    <CalendarIcon className="w-4 h-4 text-[#0a66c2]" />
                    Select Publishing Date for {currentChannel.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Click any active day on the calendar to select when this post should go live.
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-bold text-slate-800 bg-slate-100 px-2.5 py-1 rounded-xl border border-slate-200">
                    Selected: {formatSelectedDate(selectedDate)}
                  </span>
                </div>
              </div>

              {/* Quick Pick Date Pills */}
              <div className="flex flex-wrap gap-2 pt-1">
                {[
                  { label: "Today", days: 0 },
                  { label: "Tomorrow", days: 1 },
                  { label: "In 2 Days", days: 2 },
                  { label: "In 3 Days", days: 3 },
                  { label: "Next Monday", days: (8 - new Date().getDay()) % 7 || 7 },
                ].map((pill) => (
                  <button
                    key={pill.label}
                    onClick={() => setQuickDate(pill.days)}
                    className="text-xs font-semibold px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition-colors"
                  >
                    {pill.label}
                  </button>
                ))}
              </div>

              {/* Interactive Month Calendar Grid */}
              <div className="border border-slate-200 rounded-2xl p-4 bg-white shadow-xs">
                {/* Month Navigation */}
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-bold text-sm text-slate-800">
                    {calendarViewDate.toLocaleString("default", { month: "long", year: "numeric" })}
                  </h4>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={prevMonth}
                      className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600"
                      title="Previous Month"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setCalendarViewDate(new Date())}
                      className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700"
                    >
                      Today
                    </button>
                    <button
                      onClick={nextMonth}
                      className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600"
                      title="Next Month"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Day of week headers */}
                <div className="grid grid-cols-7 gap-1 text-center font-bold text-[11px] text-slate-400 uppercase tracking-wider mb-2">
                  <span>Mon</span>
                  <span>Tue</span>
                  <span>Wed</span>
                  <span>Thu</span>
                  <span>Fri</span>
                  <span>Sat</span>
                  <span>Sun</span>
                </div>

                {/* Days Grid */}
                <div className="grid grid-cols-7 gap-1.5">
                  {/* Empty padding days */}
                  {Array.from({ length: startOffset }).map((_, i) => (
                    <div key={`empty-${i}`} className="h-10 sm:h-12" />
                  ))}

                  {/* Month Days */}
                  {Array.from({ length: daysInMonth }).map((_, i) => {
                    const dayNum = i + 1;
                    const past = isDayPast(dayNum);
                    const selected = isDaySelected(dayNum);
                    const isCurrentDay = isDayToday(dayNum);

                    // Check if there are scheduled posts on this day
                    const postsOnThisDay = availablePosts.filter((p) => {
                      if (!p.scheduledDate) return false;
                      const pDate = new Date(p.scheduledDate);
                      return (
                        pDate.getFullYear() === year &&
                        pDate.getMonth() === month &&
                        pDate.getDate() === dayNum
                      );
                    });

                    return (
                      <button
                        key={dayNum}
                        onClick={() => !past && handleSelectDate(dayNum)}
                        disabled={past}
                        className={`h-11 sm:h-12 rounded-xl flex flex-col items-center justify-center relative transition-all text-xs font-bold ${
                          selected
                            ? "bg-[#0a66c2] text-white shadow-md ring-2 ring-[#0a66c2]/30"
                            : past
                            ? "text-slate-300 bg-slate-50 cursor-not-allowed"
                            : "bg-slate-50 hover:bg-slate-100 text-slate-800 hover:border-slate-300"
                        }`}
                      >
                        <span>{dayNum}</span>
                        {isCurrentDay && !selected && (
                          <div className="w-1 h-1 rounded-full bg-[#0a66c2] mt-0.5" />
                        )}
                        {postsOnThisDay.length > 0 && (
                          <div className="absolute bottom-1 flex gap-0.5">
                            {postsOnThisDay.slice(0, 3).map((_, pIdx) => (
                              <div
                                key={pIdx}
                                className={`w-1 h-1 rounded-full ${
                                  selected ? "bg-white" : "bg-indigo-500"
                                }`}
                              />
                            ))}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Selection Confirmation Banner */}
              <div className="p-3.5 bg-indigo-50/70 border border-indigo-100 rounded-2xl flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-indigo-600" />
                  <span className="font-semibold text-indigo-950">
                    Target Date: <span className="font-bold">{formatSelectedDate(selectedDate)}</span>
                  </span>
                </div>
                <span className="text-[11px] text-indigo-600 font-medium">Click Next to pick your post content</span>
              </div>
            </div>
          )}

          {/* ================= STEP 3: SELECT SPECIFIC POST ================= */}
          {currentStep === 3 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h3 className="font-bold text-sm text-slate-800">
                    Select Post for {formatSelectedDate(selectedDate)}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Choose from drafts created in your Assist tools or write a new custom post right here.
                  </p>
                </div>

                {/* Source Tabs */}
                <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-bold">
                  <button
                    onClick={() => setPostSourceTab("existing")}
                    className={`px-3 py-1 rounded-lg transition-all ${
                      postSourceTab === "existing"
                        ? "bg-white text-[#0a66c2] shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Drafts & Assist Tools ({displayedDrafts.length})
                  </button>
                  <button
                    onClick={() => setPostSourceTab("new")}
                    className={`px-3 py-1 rounded-lg transition-all ${
                      postSourceTab === "new"
                        ? "bg-white text-[#0a66c2] shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    ✍️ Compose New
                  </button>
                </div>
              </div>

              {/* TAB 1: PICK FROM DRAFTS & AI GENERATED POSTS */}
              {postSourceTab === "existing" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <label className="flex items-center gap-2 font-medium text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={filterDraftsByPlatform}
                        onChange={(e) => setFilterDraftsByPlatform(e.target.checked)}
                        className="rounded text-[#0a66c2]"
                      />
                      <span>Only show {currentChannel.name} drafts</span>
                    </label>

                    <button
                      onClick={() => navigate(currentChannel.assistUrl)}
                      className="text-[#0a66c2] hover:underline font-semibold flex items-center gap-1 text-[11px]"
                    >
                      <Sparkles className="w-3 h-3" /> Generate more in {currentChannel.name} Assist
                    </button>
                  </div>

                  {/* List of drafts */}
                  <div className="grid grid-cols-1 gap-2.5 max-h-[320px] overflow-y-auto pr-1">
                    {displayedDrafts.map((post) => {
                      const isSelected = selectedPostId === post.id;
                      return (
                        <div
                          key={post.id}
                          onClick={() => handleSelectExistingPost(post)}
                          className={`p-3.5 rounded-2xl border-2 transition-all cursor-pointer flex flex-col gap-2 ${
                            isSelected
                              ? "border-[#0a66c2] bg-[#0a66c2]/5 shadow-sm"
                              : "border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50/50"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                                {post.platform}
                              </span>
                              {post.tags && post.tags[0] && (
                                <span className="text-[10px] text-indigo-700 bg-indigo-50 font-medium px-2 py-0.5 rounded">
                                  {post.tags[0]}
                                </span>
                              )}
                              <h4 className="font-bold text-xs text-slate-900 line-clamp-1">
                                {post.title}
                              </h4>
                            </div>

                            <div className="flex items-center gap-2">
                              <span className="text-[10px] text-slate-400 font-medium">
                                {post.content.length} chars
                              </span>
                              {isSelected ? (
                                <div className="w-5 h-5 rounded-full bg-[#0a66c2] text-white flex items-center justify-center text-xs font-bold">
                                  ✓
                                </div>
                              ) : (
                                <div className="w-5 h-5 rounded-full border border-slate-300" />
                              )}
                            </div>
                          </div>

                          <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed font-sans">
                            {post.content}
                          </p>
                        </div>
                      );
                    })}

                    {displayedDrafts.length === 0 && (
                      <div className="text-center py-10 bg-slate-50 border border-dashed border-slate-200 rounded-2xl p-6">
                        <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                        <h4 className="text-xs font-bold text-slate-700">
                          No drafts found for {currentChannel.name}
                        </h4>
                        <p className="text-[11px] text-slate-500 mt-1 max-w-sm mx-auto">
                          You can generate high-converting content with AI in seconds, or switch to the Compose tab above.
                        </p>
                        <div className="mt-4 flex justify-center gap-2">
                          <button
                            onClick={() => navigate(currentChannel.assistUrl)}
                            className="px-3 py-1.5 bg-[#0a66c2] text-white text-xs font-bold rounded-xl hover:bg-[#004182] transition-colors flex items-center gap-1.5"
                          >
                            <Sparkles className="w-3.5 h-3.5" /> Open {currentChannel.name} Assist
                          </button>
                          <button
                            onClick={() => setPostSourceTab("new")}
                            className="px-3 py-1.5 bg-white border border-slate-200 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-50 transition-colors"
                          >
                            Compose Now
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: COMPOSE NEW POST */}
              {postSourceTab === "new" && (
                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700 mb-1 block">
                      Post Title / Headline
                    </label>
                    <input
                      type="text"
                      value={postTitle}
                      onChange={(e) => setPostTitle(e.target.value)}
                      placeholder={`e.g. Scaling B2B outbound or 5 Lessons learned...`}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-800 outline-none focus:border-[#0a66c2]"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold text-slate-700">Post Content</label>
                      <span
                        className={`text-[11px] font-bold ${
                          postContent.length > currentChannel.charLimit
                            ? "text-red-500"
                            : "text-slate-400"
                        }`}
                      >
                        {postContent.length} / {currentChannel.charLimit} chars
                      </span>
                    </div>
                    <textarea
                      value={postContent}
                      onChange={(e) => setPostContent(e.target.value)}
                      placeholder={`Write or paste your post content formatted for ${currentChannel.name}...`}
                      rows={6}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs text-slate-800 outline-none focus:border-[#0a66c2] leading-relaxed resize-none"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= STEP 4: TIMING & CONFIRMATION ================= */}
          {currentStep === 4 && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#0a66c2]" />
                    Select Peak Publishing Time
                  </h3>
                  <p className="text-xs text-slate-500">
                    Choose high-conversion algorithmic windows or pick your own custom schedule.
                  </p>
                </div>
                <span className="text-xs font-bold text-slate-800 bg-slate-100 px-2.5 py-1 rounded-xl border border-slate-200">
                  {formatSelectedDate(selectedDate)}
                </span>
              </div>

              {/* Peak Time Slots Grid */}
              <div className="space-y-2.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                  Recommended Peak Windows for {currentChannel.name}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {currentChannel.peakSlots.map((slot, idx) => {
                    const isSelected = !isCustomTime && selectedPeakSlotIndex === idx;
                    return (
                      <div
                        key={idx}
                        onClick={() => {
                          setIsCustomTime(false);
                          setSelectedPeakSlotIndex(idx);
                        }}
                        className={`p-3.5 rounded-2xl border-2 cursor-pointer transition-all ${
                          isSelected
                            ? "border-[#0a66c2] bg-[#0a66c2]/5 shadow-sm"
                            : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-bold text-slate-900">{slot.time}</span>
                          {isSelected && (
                            <div className="w-4 h-4 rounded-full bg-[#0a66c2] text-white flex items-center justify-center text-[10px]">
                              ✓
                            </div>
                          )}
                        </div>
                        <h5 className="font-bold text-[11px] text-slate-700">{slot.label}</h5>
                        <p className="text-[10px] text-slate-500 mt-0.5 leading-tight">{slot.note}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Custom Time Selector */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                    <input
                      type="radio"
                      name="time_choice"
                      checked={isCustomTime}
                      onChange={() => setIsCustomTime(true)}
                      className="text-[#0a66c2]"
                    />
                    <span>Use Custom Time</span>
                  </label>
                  {isCustomTime && (
                    <input
                      type="time"
                      value={customTimeValue}
                      onChange={(e) => setCustomTimeValue(e.target.value)}
                      className="bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 outline-none"
                    />
                  )}
                </div>
              </div>

              {/* Social Preview Card */}
              <div className="border border-slate-200 rounded-2xl p-4 bg-white shadow-xs space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Live Feed Preview ({currentChannel.name})
                  </span>
                  <span className="text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">
                    Scheduled for: {formatSelectedDate(selectedDate)} at{" "}
                    {isCustomTime
                      ? customTimeValue
                      : currentChannel.peakSlots[selectedPeakSlotIndex]?.time || currentChannel.peakSlots[0]?.time || "08:15 AM"}
                  </span>
                </div>

                <div className="flex items-start gap-3">
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0 border border-slate-200"
                    style={{ backgroundColor: currentChannel.brandColor }}
                  >
                    {(currentChannel.displayName || currentChannel.name).charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-900">
                          {currentChannel.isConnected ? currentChannel.displayName : `${currentChannel.name} (Not Connected)`}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {currentChannel.isConnected ? currentChannel.handle : ""}
                        </span>
                      </div>
                      {!currentChannel.isConnected && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            navigate(`/connect/${currentChannel.id}?next=/tools/scheduling-calendar`);
                          }}
                          className="text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer"
                        >
                          Authenticate {currentChannel.name} →
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-slate-800 whitespace-pre-wrap mt-2 leading-relaxed">
                      {postContent || "Your scheduled post content will render here..."}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Modal Footer Controls */}
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between">
          <div>
            {currentStep > 1 && (
              <button
                onClick={() => setCurrentStep((prev) => prev - 1)}
                className="px-4 py-2 border border-slate-200 bg-white hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-700 transition-colors flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-200/50 transition-colors"
            >
              Cancel
            </button>

            {currentStep < 4 ? (
              <button
                onClick={() => {
                  if (currentStep === 3 && !postContent.trim()) {
                    toast.error("Please select or write a post before continuing");
                    return;
                  }
                  setCurrentStep((prev) => prev + 1);
                }}
                className="px-5 py-2 bg-[#0a66c2] text-white rounded-xl text-xs font-bold hover:bg-[#004182] transition-colors flex items-center gap-1.5 shadow-sm shadow-[#0a66c2]/20"
              >
                Next Step <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                onClick={handleConfirmSchedule}
                disabled={isSubmitting}
                className="px-6 py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition-colors flex items-center gap-2 shadow-md shadow-emerald-600/20 disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                {isSubmitting ? "Scheduling..." : "Confirm & Schedule Post"}
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
