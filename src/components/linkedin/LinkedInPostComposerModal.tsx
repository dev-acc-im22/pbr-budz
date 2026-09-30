import React, { useState, useEffect } from "react";
import { 
  X, Calendar, Clock, Sparkles, Loader2, Bold, Italic, List, 
  Send, CheckCircle2, Eye, Smartphone, Monitor, Tag, 
  ThumbsUp, MessageCircle, Repeat2, Share2, Globe, Check,
  ChevronRight, ArrowLeft
} from "lucide-react";
import { LinkedInProfile } from "@/types/linkedin";
import { getConnectedProfiles, getActiveProfile } from "@/services/linkedinProfileService";
import { savePost, Post, publishPostNow, syncScheduledPostsToServer } from "@/services/firebaseService";
import { generateLinkedInPosts } from "@/services/geminiService";
import { toUnicodeBold, toUnicodeItalic, getOptimalTimeSlots } from "@/utils/linkedinFormatters";
import { useToast } from "@/components/ui/use-toast";

interface LinkedInPostComposerModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialContent?: string;
  initialScheduledDate?: Date | null;
  onSaved?: (post: Post | Partial<Post>) => void;
}

export const LinkedInPostComposerModal: React.FC<LinkedInPostComposerModalProps> = ({
  isOpen,
  onClose,
  initialContent = "",
  initialScheduledDate = null,
  onSaved,
}) => {
  const { toast } = useToast();
  const [profiles, setProfiles] = useState<LinkedInProfile[]>([]);
  const [selectedProfile, setSelectedProfile] = useState<LinkedInProfile | null>(null);

  // Two-Step Flow: 1 = Compose & Preview, 2 = Schedule & Timing
  const [step, setStep] = useState<1 | 2>(1);

  // Content states
  const [title, setTitle] = useState("");
  const [content, setContent] = useState(initialContent);
  const [selectedTag, setSelectedTag] = useState("Thought Leadership");

  // Timing states for Step 2
  // 'publish_now' | 'peak_morning' | 'peak_midday' | 'peak_evening' | 'in_2_hours' | 'custom'
  const [timingOption, setTimingOption] = useState<string>("publish_now");
  const [customDate, setCustomDate] = useState(() => {
    if (initialScheduledDate) {
      return initialScheduledDate.toISOString().slice(0, 16);
    }
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(8, 15, 0, 0);
    return d.toISOString().slice(0, 16);
  });
  const [selectedPeakSlot, setSelectedPeakSlot] = useState(0);

  // Preview states
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");
  const [showFullPreview, setShowFullPreview] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const peakSlots = getOptimalTimeSlots();

  useEffect(() => {
    if (isOpen) {
      setStep(1);
      const list = getConnectedProfiles();
      setProfiles(list);
      const active = getActiveProfile();
      setSelectedProfile(active);
      if (initialContent) {
        setContent(initialContent);
        setTitle(initialContent.split("\n")[0].slice(0, 60));
      }
      if (initialScheduledDate) {
        setTimingOption("custom");
        setCustomDate(initialScheduledDate.toISOString().slice(0, 16));
      } else {
        setTimingOption("publish_now");
      }
    }
  }, [isOpen, initialContent, initialScheduledDate]);

  if (!isOpen) return null;

  const handleApplyBold = () => {
    const textarea = document.getElementById("linkedin-composer-textarea") as HTMLTextAreaElement;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    if (start === end) return;
    const selectedText = content.slice(start, end);
    const transformed = toUnicodeBold(selectedText);
    const newContent = content.slice(0, start) + transformed + content.slice(end);
    setContent(newContent);
  };

  const handleApplyItalic = () => {
    const textarea = document.getElementById("linkedin-composer-textarea") as HTMLTextAreaElement;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    if (start === end) return;
    const selectedText = content.slice(start, end);
    const transformed = toUnicodeItalic(selectedText);
    const newContent = content.slice(0, start) + transformed + content.slice(end);
    setContent(newContent);
  };

  const handleInsertBullet = () => {
    setContent((prev) => prev + "\n• ");
  };

  const handleInsertEmoji = (emoji: string) => {
    setContent((prev) => prev + emoji);
  };

  const handleAiGenerate = async () => {
    if (!title && !content) {
      toast({
        title: "Topic Required",
        description: "Please enter a topic or starter hook title to generate with AI.",
        variant: "destructive",
      });
      return;
    }

    setIsGenerating(true);
    try {
      const promptTopic = title || content.split("\n")[0];
      const persona = selectedProfile?.personaVoice || "High-converting thought leadership";
      const posts = await generateLinkedInPosts(promptTopic, persona);
      if (posts && posts.length > 0) {
        setContent(posts[0].text);
        if (!title) setTitle(promptTopic);
        toast({
          title: "Post Generated!",
          description: "Formatted and structured for LinkedIn organic reach.",
        });
      }
    } catch {
      toast({
        title: "Error",
        description: "Failed to generate AI post.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  // Step 1 -> Step 2 Handlers
  const handleProceedToPublish = () => {
    if (!content.trim()) {
      toast({
        title: "Content required",
        description: "Please write or generate your post before proceeding to publish.",
        variant: "destructive",
      });
      return;
    }
    setTimingOption("publish_now");
    setStep(2);
  };

  const handleProceedToSchedule = () => {
    if (!content.trim()) {
      toast({
        title: "Content required",
        description: "Please write or generate your post before scheduling.",
        variant: "destructive",
      });
      return;
    }
    setTimingOption("peak_morning");
    setSelectedPeakSlot(0);
    setStep(2);
  };

  const handleSelectPeakSlot = (index: number) => {
    setSelectedPeakSlot(index);
    if (index === 0) setTimingOption("peak_morning");
    else if (index === 1) setTimingOption("peak_midday");
    else if (index === 2) setTimingOption("peak_evening");
  };

  const handleTimingOptionChange = (value: string) => {
    setTimingOption(value);
    if (value === "peak_morning") setSelectedPeakSlot(0);
    else if (value === "peak_midday") setSelectedPeakSlot(1);
    else if (value === "peak_evening") setSelectedPeakSlot(2);
  };

  const resolveScheduledDate = (): Date | null => {
    if (timingOption === "publish_now") {
      return new Date();
    }
    if (timingOption === "peak_morning") {
      return peakSlots[0]?.date || new Date(Date.now() + 86400000);
    }
    if (timingOption === "peak_midday") {
      return peakSlots[1]?.date || new Date(Date.now() + 86400000);
    }
    if (timingOption === "peak_evening") {
      return peakSlots[2]?.date || new Date(Date.now() + 86400000);
    }
    if (timingOption === "in_2_hours") {
      return new Date(Date.now() + 2 * 60 * 60 * 1000);
    }
    if (timingOption === "custom") {
      return new Date(customDate);
    }
    return null;
  };

  const getTimingDisplayLabel = (): string => {
    if (timingOption === "publish_now") return "Immediately (Now)";
    if (timingOption === "peak_morning") return "Tomorrow Morning Peak (8:15 AM)";
    if (timingOption === "peak_midday") return "Tomorrow Midday Peak (12:30 PM)";
    if (timingOption === "peak_evening") return "Tomorrow Evening Peak (5:15 PM)";
    if (timingOption === "in_2_hours") return "In 2 Hours (Quick Queue)";
    if (timingOption === "custom") {
      try {
        const d = new Date(customDate);
        return d.toLocaleString("en-US", {
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });
      } catch {
        return customDate;
      }
    }
    return "Scheduled Time";
  };

  // Save as Draft
  const handleSaveDraft = async () => {
    if (!content.trim()) {
      toast({
        title: "Content required",
        description: "Please enter content before saving as draft.",
        variant: "destructive",
      });
      return;
    }

    setIsSaving(true);
    try {
      const postTitle = title.trim() || content.split("\n")[0].slice(0, 60) || "LinkedIn Draft";
      const saved = await savePost({
        title: postTitle,
        content,
        platform: "linkedin",
        status: "draft",
        scheduledDate: null,
        profileName: selectedProfile?.name,
        profileHeadline: selectedProfile?.headline,
        profileAvatar: selectedProfile?.avatarUrl,
        profileHandle: selectedProfile?.handle,
        tags: [selectedTag],
        mediaType: "text",
      });

      toast({
        title: "Draft Saved!",
        description: "Stored safely in your drafts folder.",
      });

      if (onSaved) {
        onSaved({ id: saved.id, title: postTitle, content, status: "draft" });
      }
      onClose();
    } catch (e) {
      console.error(e);
      toast({
        title: "Error saving draft",
        description: "Could not save your draft.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Final Submit (Publish immediately or Schedule)
  const handleFinalSubmit = async () => {
    if (!content.trim()) {
      toast({
        title: "Content required",
        description: "Please write or generate your post before publishing.",
        variant: "destructive",
      });
      return;
    }

    setIsSaving(true);
    try {
      const postTitle = title.trim() || content.split("\n")[0].slice(0, 60) || "LinkedIn Post";
      const isImmediate = timingOption === "publish_now";
      const scheduledDate = resolveScheduledDate();

      const saved = await savePost({
        title: postTitle,
        content,
        platform: "linkedin",
        status: "scheduled",
        scheduledDate,
        profileName: selectedProfile?.name,
        profileHeadline: selectedProfile?.headline,
        profileAvatar: selectedProfile?.avatarUrl,
        profileHandle: selectedProfile?.handle,
        tags: [selectedTag],
        mediaType: "text",
      });

      if (isImmediate) {
        toast({
          title: "Pushing to LinkedIn...",
          description: "Publishing engine is dispatching your post now.",
        });

        const publishResult = await publishPostNow(saved);
        if (publishResult.success) {
          toast({
            title: publishResult.isSimulated ? "Post Simulated via Sandbox" : "Successfully Published!",
            description: publishResult.isSimulated
              ? "No live LinkedIn credentials set. Engine verified payload & simulated UGC post."
              : "Your post is now live on LinkedIn!",
          });
        } else {
          toast({
            title: "Publishing Notice",
            description: `Post saved to schedule, dispatch note: ${publishResult.error}`,
          });
        }
      } else {
        await syncScheduledPostsToServer([saved]);
        toast({
          title: "Post Scheduled & Synced!",
          description: `Added to Content Calendar for ${
            scheduledDate
              ? scheduledDate.toLocaleString("en-US", {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "peak window"
          }.`,
        });
      }

      if (onSaved) {
        onSaved({ id: saved.id, title: postTitle, content, scheduledDate, status: isImmediate ? "published" : "scheduled" });
      }
      onClose();
    } catch (e) {
      console.error(e);
      toast({
        title: "Error saving",
        description: "An error occurred while saving your post.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Calculate cutoff text for live preview
  const lines = content.split("\n");
  const isCutoff = lines.length > 3 || content.length > 210;
  const previewCutoffText = isCutoff && !showFullPreview 
    ? content.slice(0, 200) + "..." 
    : content;

  return (
    <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-50 flex items-center justify-center p-3 md:p-6 overflow-y-auto">
      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-2xl border border-slate-200 flex flex-col max-h-[92vh] overflow-hidden">
        
        {/* Header with 2-Step Progress Indicator */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70 gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#0a66c2] text-white flex items-center justify-center font-bold shadow-md shadow-[#0a66c2]/20">
              in
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">LinkedIn Post Composer & Scheduler</h3>
              <p className="text-xs text-slate-500">AI-powered formatting, peak timing optimization, and calendar sync</p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {/* Step Navigation Badges */}
            <div className="flex items-center bg-white border border-slate-200 rounded-xl p-1 shadow-xs text-xs font-bold">
              <button
                type="button"
                onClick={() => setStep(1)}
                className={`px-3 py-1 rounded-lg transition-all flex items-center gap-1.5 ${
                  step === 1
                    ? "bg-[#0a66c2] text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                }`}
              >
                <span>1. Compose & Preview</span>
                {content.trim() && step === 2 && <Check className="w-3 h-3 text-emerald-500" />}
              </button>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
              <button
                type="button"
                onClick={() => {
                  if (content.trim()) setStep(2);
                }}
                disabled={!content.trim()}
                className={`px-3 py-1 rounded-lg transition-all flex items-center gap-1.5 ${
                  step === 2
                    ? "bg-[#0a66c2] text-white shadow-xs"
                    : "text-slate-400 hover:text-slate-600 disabled:opacity-40"
                }`}
              >
                <span>2. Schedule & Timing</span>
              </button>
            </div>

            {/* Profile Picker */}
            <div className="relative">
              <select
                value={selectedProfile?.id || ""}
                onChange={(e) => {
                  const found = profiles.find((p) => p.id === e.target.value);
                  if (found) setSelectedProfile(found);
                }}
                className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 shadow-sm focus:ring-2 focus:ring-[#0a66c2]/30 outline-none cursor-pointer pr-7"
              >
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} {p.isCompanyPage ? "(Company)" : "(Personal)"}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-700 p-1.5 rounded-full hover:bg-slate-200/60 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* STEP 1: Compose Post & Live Preview */}
        {step === 1 && (
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-y-auto divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
            {/* Left Column: Composer Controls (7 cols) */}
            <div className="lg:col-span-7 p-6 space-y-5 overflow-y-auto">
              
              {/* Title / Topic + AI Helper */}
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="text-xs font-bold text-slate-700">Topic / Hook Title</label>
                  <button
                    type="button"
                    onClick={handleAiGenerate}
                    disabled={isGenerating}
                    className="text-xs font-bold text-[#0a66c2] hover:text-[#004182] flex items-center gap-1.5 bg-[#0a66c2]/10 px-2.5 py-1 rounded-lg transition-all"
                  >
                    {isGenerating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                    {isGenerating ? "Generating..." : "AI Write Post"}
                  </button>
                </div>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. 5 lessons from scaling from $0 to $1M ARR..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-900 focus:ring-2 focus:ring-[#0a66c2]/30 outline-none"
                />
              </div>

              {/* Post Body & Rich Toolbar */}
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="text-xs font-bold text-slate-700">Post Content</label>
                  <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
                    <button
                      type="button"
                      onClick={handleApplyBold}
                      title="Bold selected text"
                      className="p-1 text-slate-600 hover:text-slate-900 hover:bg-white rounded transition-colors"
                    >
                      <Bold className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleApplyItalic}
                      title="Italicize selected text"
                      className="p-1 text-slate-600 hover:text-slate-900 hover:bg-white rounded transition-colors"
                    >
                      <Italic className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleInsertBullet}
                      title="Add bullet point"
                      className="p-1 text-slate-600 hover:text-slate-900 hover:bg-white rounded transition-colors"
                    >
                      <List className="w-3.5 h-3.5" />
                    </button>
                    <div className="w-[1px] h-3 bg-slate-300 mx-1"></div>
                    {["🔥", "🚀", "💡", "👇", "✨"].map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => handleInsertEmoji(em)}
                        className="p-1 text-xs hover:bg-white rounded transition-colors"
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                </div>

                <textarea
                  id="linkedin-composer-textarea"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Write your LinkedIn post here... Tip: Keep the first 2-3 lines punchy to maximize 'see more' clicks!"
                  rows={9}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs leading-relaxed text-slate-900 focus:ring-2 focus:ring-[#0a66c2]/30 outline-none font-sans"
                />

                <div className="flex justify-between items-center text-[11px] text-slate-400 mt-1 px-1">
                  <span>{content.length} characters • ~{Math.ceil(content.split(/\s+/).filter(Boolean).length)} words</span>
                  <span className={content.length > 3000 ? "text-red-500 font-bold" : ""}>
                    Max 3,000 chars
                  </span>
                </div>
              </div>

              {/* Content Pillar / Tag */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Tag className="w-3.5 h-3.5 text-slate-500" />
                  <span className="text-xs font-bold text-slate-700">Content Pillar:</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {["Thought Leadership", "Frameworks & Guides", "Case Study", "Founder Story", "Industry News"].map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setSelectedTag(tag)}
                      className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border transition-all ${
                        selectedTag === tag
                          ? "bg-[#0a66c2] text-white border-[#0a66c2]"
                          : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>

              {/* Next Steps Guide Callout */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 flex items-center justify-between text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#0a66c2]" />
                  <span>Ready to schedule or publish? Proceed to Step 2 for timing & peak algorithm windows.</span>
                </div>
              </div>
            </div>

            {/* Right Column: Live Feed Mockup & Cutoff Preview (5 cols) */}
            <div className="lg:col-span-5 p-6 bg-slate-100/70 flex flex-col justify-between overflow-y-auto space-y-4">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Eye className="w-4 h-4 text-[#0a66c2]" />
                    <span className="text-xs font-bold text-slate-900">Live LinkedIn Feed Preview</span>
                  </div>
                  <div className="flex items-center bg-white p-0.5 rounded-lg border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setPreviewDevice("desktop")}
                      className={`p-1 rounded text-xs ${previewDevice === "desktop" ? "bg-[#0a66c2] text-white" : "text-slate-500 hover:text-slate-900"}`}
                      title="Desktop Preview"
                    >
                      <Monitor className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewDevice("mobile")}
                      className={`p-1 rounded text-xs ${previewDevice === "mobile" ? "bg-[#0a66c2] text-white" : "text-slate-500 hover:text-slate-900"}`}
                      title="Mobile Preview"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Feed Card Mockup */}
                <div className={`bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3 transition-all ${previewDevice === "mobile" ? "max-w-xs mx-auto text-[11px]" : "w-full text-xs"}`}>
                  
                  {/* Author Info Header */}
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-2.5">
                      <img
                        src={selectedProfile?.avatarUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=250&auto=format&fit=crop&q=80"}
                        alt="avatar"
                        className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
                        referrerPolicy="no-referrer"
                      />
                      <div className="leading-tight">
                        <div className="flex items-center gap-1 font-bold text-slate-900">
                          <span>{selectedProfile?.name || "Your Name"}</span>
                          <span className="text-slate-400 font-normal">• 1st</span>
                        </div>
                        <p className="text-[10px] text-slate-500 line-clamp-1 max-w-[200px]">
                          {selectedProfile?.headline || "Your Professional Headline"}
                        </p>
                        <div className="flex items-center gap-1 text-[9px] text-slate-400 mt-0.5">
                          <span>Just now</span>
                          <span>•</span>
                          <Globe className="w-2.5 h-2.5" />
                        </div>
                      </div>
                    </div>
                    <button className="text-[#0a66c2] font-bold text-[11px] hover:bg-[#0a66c2]/10 px-2 py-0.5 rounded">
                      + Follow
                    </button>
                  </div>

                  {/* Post Content with See More Fold */}
                  <div className="text-slate-800 leading-relaxed whitespace-pre-wrap">
                    {content.trim() ? (
                      <div>
                        {previewCutoffText}
                        {isCutoff && (
                          <button
                            type="button"
                            onClick={() => setShowFullPreview(!showFullPreview)}
                            className="text-slate-400 hover:text-slate-600 font-bold ml-1"
                          >
                            {showFullPreview ? " (less)" : "...see more"}
                          </button>
                        )}
                      </div>
                    ) : (
                      <span className="text-slate-400 italic">Your post preview will appear here in real-time...</span>
                    )}
                  </div>

                  {/* Engagement Bar Mockup */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-slate-500 text-[11px]">
                    <span className="flex items-center gap-1 hover:text-[#0a66c2] cursor-pointer">
                      <ThumbsUp className="w-3.5 h-3.5" /> Like
                    </span>
                    <span className="flex items-center gap-1 hover:text-[#0a66c2] cursor-pointer">
                      <MessageCircle className="w-3.5 h-3.5" /> Comment
                    </span>
                    <span className="flex items-center gap-1 hover:text-[#0a66c2] cursor-pointer">
                      <Repeat2 className="w-3.5 h-3.5" /> Repost
                    </span>
                    <span className="flex items-center gap-1 hover:text-[#0a66c2] cursor-pointer">
                      <Share2 className="w-3.5 h-3.5" /> Send
                    </span>
                  </div>
                </div>
              </div>

              {/* Step 1 Action Buttons */}
              <div className="pt-4 border-t border-slate-200/60 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-white transition-colors"
                >
                  Cancel
                </button>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleSaveDraft}
                    disabled={isSaving || !content.trim()}
                    className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-white transition-colors disabled:opacity-50"
                  >
                    Save as Draft
                  </button>

                  {/* Schedule Post Button */}
                  <button
                    type="button"
                    onClick={handleProceedToSchedule}
                    disabled={!content.trim()}
                    className="px-4 py-2.5 rounded-xl border border-[#0a66c2] text-[#0a66c2] hover:bg-[#0a66c2]/10 text-xs font-bold transition-all flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Schedule Post</span>
                  </button>

                  {/* Publish Button */}
                  <button
                    type="button"
                    onClick={handleProceedToPublish}
                    disabled={!content.trim()}
                    className="px-5 py-2.5 rounded-xl bg-[#0a66c2] hover:bg-[#004182] text-white text-xs font-bold transition-all shadow-md shadow-[#0a66c2]/20 flex items-center gap-2 disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Publish Post</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: Timing Selection Dropdown & Peak Engagement Windows */}
        {step === 2 && (
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-y-auto divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
            {/* Left Column: Timing Controls (7 cols) */}
            <div className="lg:col-span-7 p-6 space-y-5 overflow-y-auto">
              
              <button
                type="button"
                onClick={() => setStep(1)}
                className="text-xs font-bold text-slate-500 hover:text-[#0a66c2] flex items-center gap-1.5 transition-colors mb-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Edit Content
              </button>

              <div>
                <h4 className="text-base font-bold text-slate-900">Select Publishing Timing</h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Publish immediately or select an algorithmic peak window to maximize impressions.
                </p>
              </div>

              {/* Timing Selection Dropdown */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
                <label className="text-xs font-bold text-slate-800 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#0a66c2]" />
                    <span>Publish Timing Dropdown</span>
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500">
                    Selected: <strong className="text-[#0a66c2]">{getTimingDisplayLabel()}</strong>
                  </span>
                </label>
                
                <select
                  value={timingOption}
                  onChange={(e) => handleTimingOptionChange(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-900 shadow-sm focus:ring-2 focus:ring-[#0a66c2]/30 outline-none cursor-pointer"
                >
                  <option value="publish_now">⚡ Publish Immediately (Right Now)</option>
                  <option value="peak_morning">🌅 Tomorrow Morning Peak (8:15 AM) — High Engagement</option>
                  <option value="peak_midday">☀️ Tomorrow Midday Peak (12:30 PM) — Lunchtime Readership</option>
                  <option value="peak_evening">🌆 Tomorrow Evening Peak (5:15 PM) — End of Day Wrap</option>
                  <option value="in_2_hours">⏱️ In 2 Hours (Quick Queue)</option>
                  <option value="custom">📅 Custom Date & Specific Time...</option>
                </select>

                <p className="text-[11px] text-slate-500 leading-relaxed pt-0.5">
                  {timingOption === "publish_now"
                    ? "Post will be dispatched live to your LinkedIn profile right now."
                    : "Post will be added to your queue and broadcasted at the chosen scheduled time."}
                </p>
              </div>

              {/* Peak Engagement Windows Card (Matching Reference Image 2) */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">Peak Engagement Window:</span>
                  <span className="text-xs font-semibold text-[#0a66c2]">Calculated from LinkedIn Algorithm Data</span>
                </div>

                <div className="space-y-2">
                  {peakSlots.map((slot, idx) => {
                    const isSelected = (
                      (timingOption === "peak_morning" && idx === 0) ||
                      (timingOption === "peak_midday" && idx === 1) ||
                      (timingOption === "peak_evening" && idx === 2) ||
                      (selectedPeakSlot === idx && timingOption !== "publish_now" && timingOption !== "custom" && timingOption !== "in_2_hours")
                    );

                    return (
                      <label
                        key={slot.label}
                        onClick={() => handleSelectPeakSlot(idx)}
                        className={`flex items-center justify-between p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                          isSelected
                            ? "bg-[#0a66c2]/10 border-[#0a66c2] text-[#0a66c2] font-bold"
                            : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100/70"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <input
                            type="radio"
                            name="peakSlotRadio"
                            checked={isSelected}
                            onChange={() => handleSelectPeakSlot(idx)}
                            className="text-[#0a66c2] focus:ring-[#0a66c2]"
                          />
                          <span className={isSelected ? "text-[#0a66c2] font-bold" : "text-slate-800 font-semibold"}>
                            {slot.label}
                          </span>
                        </div>
                        <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded">
                          {slot.tag}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Custom Date & Time Picker */}
              {timingOption === "custom" && (
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
                  <label className="text-xs font-bold text-slate-700 block">
                    Choose Specific Publish Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    value={customDate}
                    onChange={(e) => setCustomDate(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-[#0a66c2]/30 outline-none"
                  />
                </div>
              )}

              {/* Anti-Automation Policy Compliance Guarantee */}
              <div className="bg-blue-50/70 border border-blue-200/80 rounded-2xl p-3.5 space-y-1 text-xs">
                <div className="flex items-center gap-2 font-bold text-blue-950">
                  <CheckCircle2 className="w-4 h-4 text-[#0a66c2] shrink-0" />
                  <span>LinkedIn Platform Anti-Automation Compliance</span>
                </div>
                <p className="text-[11px] text-blue-800 leading-relaxed">
                  BrandPilot adheres strictly to LinkedIn Official API standards. Automated comments, automated DMs, and bot engagement tactics are completely excluded to protect your profile reputation and account safety.
                </p>
              </div>

            </div>

            {/* Right Column: Post Confirmation Summary (5 cols) */}
            <div className="lg:col-span-5 p-6 bg-slate-100/70 flex flex-col justify-between overflow-y-auto space-y-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900">Post Overview & Verification</span>
                  <span className="text-[11px] font-bold bg-[#0a66c2]/10 text-[#0a66c2] px-2.5 py-0.5 rounded-full">
                    {timingOption === "publish_now" ? "Instant Dispatch" : "Queued Slot"}
                  </span>
                </div>

                {/* Summary Card */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-xs">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={selectedProfile?.avatarUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=250&auto=format&fit=crop&q=80"}
                      alt="avatar"
                      className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
                      referrerPolicy="no-referrer"
                    />
                    <div>
                      <div className="font-bold text-xs text-slate-900">{selectedProfile?.name}</div>
                      <div className="text-[10px] text-slate-500 line-clamp-1">{selectedProfile?.headline}</div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs">
                    <div className="flex justify-between text-slate-500 text-[11px]">
                      <span>Content Pillar:</span>
                      <span className="font-bold text-slate-800">{selectedTag}</span>
                    </div>
                    <div className="flex justify-between text-slate-500 text-[11px]">
                      <span>Target Time:</span>
                      <span className="font-bold text-[#0a66c2]">{getTimingDisplayLabel()}</span>
                    </div>
                    <div className="flex justify-between text-slate-500 text-[11px]">
                      <span>Length:</span>
                      <span className="font-bold text-slate-800">{content.length} characters</span>
                    </div>
                  </div>

                  {/* Excerpt */}
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs text-slate-700 line-clamp-4 leading-relaxed whitespace-pre-wrap">
                    {content}
                  </div>
                </div>
              </div>

              {/* Step 2 Action Buttons */}
              <div className="pt-4 border-t border-slate-200/60 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-white transition-colors flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Edit Post</span>
                </button>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleSaveDraft}
                    disabled={isSaving}
                    className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-white transition-colors disabled:opacity-50"
                  >
                    Save as Draft
                  </button>

                  <button
                    type="button"
                    onClick={handleFinalSubmit}
                    disabled={isSaving}
                    className="px-6 py-2.5 rounded-xl bg-[#0a66c2] hover:bg-[#004182] text-white text-xs font-bold transition-all shadow-md shadow-[#0a66c2]/20 flex items-center gap-2 disabled:opacity-50"
                  >
                    {isSaving ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : timingOption === "publish_now" ? (
                      <Send className="w-3.5 h-3.5" />
                    ) : (
                      <Calendar className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {timingOption === "publish_now" ? "Publish to LinkedIn Now" : "Confirm & Schedule Post"}
                    </span>
                  </button>
                </div>
              </div>

            </div>
          </div>
        )}

      </div>
    </div>
  );
};

