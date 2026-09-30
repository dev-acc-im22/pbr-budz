import React, { useState, useEffect } from "react";
import { 
  Calendar, Clock, Plus, Trash2, Send, Edit3, MessageSquare, 
  Sparkles, CheckCircle2, ChevronRight, ArrowUpRight, Target, 
  Layers, Check, ExternalLink, RefreshCw, BarChart2, ShieldCheck, Tag
} from "lucide-react";
import { Post, subscribeToPosts, updatePostStatus, deletePost } from "@/services/firebaseService";
import { LinkedInPostComposerModal } from "./LinkedInPostComposerModal";
import { useToast } from "@/components/ui/use-toast";
import { useNavigate } from "react-router-dom";

interface LinkedInSchedulerViewProps {
  onSelectPostForSimulation?: (content: string) => void;
  onSelectPostForRemix?: (content: string) => void;
}

export const LinkedInSchedulerView: React.FC<LinkedInSchedulerViewProps> = ({
  onSelectPostForSimulation,
  onSelectPostForRemix,
}) => {
  const { toast } = useToast();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<"scheduled" | "drafts" | "published" | "peak_slots">("scheduled");
  const [scheduledPosts, setScheduledPosts] = useState<Post[]>([]);
  const [draftPosts, setDraftPosts] = useState<Post[]>([]);
  const [publishedPosts, setPublishedPosts] = useState<Post[]>([]);
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [editingContent, setEditingContent] = useState("");
  const [editingDate, setEditingDate] = useState<Date | null>(null);

  useEffect(() => {
    const unsubScheduled = subscribeToPosts("scheduled", (posts) => {
      const linkedinPosts = posts.filter((p) => p.platform === "linkedin");
      setScheduledPosts(linkedinPosts.sort((a, b) => (a.scheduledDate?.getTime() || 0) - (b.scheduledDate?.getTime() || 0)));
    });

    const unsubDrafts = subscribeToPosts("draft", (posts) => {
      const linkedinPosts = posts.filter((p) => p.platform === "linkedin");
      setDraftPosts(linkedinPosts);
    });

    const unsubPublished = subscribeToPosts("published", (posts) => {
      const linkedinPosts = posts.filter((p) => p.platform === "linkedin");
      setPublishedPosts(linkedinPosts);
    });

    return () => {
      unsubScheduled();
      unsubDrafts();
      unsubPublished();
    };
  }, []);

  const handlePublishNow = async (postId: string) => {
    try {
      await updatePostStatus(postId, "published");
      toast({
        title: "Post Published!",
        description: "Your post has been broadcasted to your LinkedIn profile.",
      });
    } catch (e) {
      toast({ title: "Error", description: "Failed to publish post.", variant: "destructive" });
    }
  };

  const handleUnschedule = async (postId: string) => {
    try {
      await updatePostStatus(postId, "draft");
      toast({
        title: "Moved to Drafts",
        description: "Post unscheduled and stored in drafts.",
      });
    } catch (e) {
      toast({ title: "Error", description: "Failed to unschedule post.", variant: "destructive" });
    }
  };

  const handleDelete = async (postId: string) => {
    try {
      await deletePost(postId);
      toast({ title: "Deleted", description: "Post removed from queue." });
    } catch (e) {
      toast({ title: "Error", description: "Failed to delete post.", variant: "destructive" });
    }
  };

  const handleOpenComposerForNew = () => {
    setEditingContent("");
    setEditingDate(null);
    setIsComposerOpen(true);
  };

  const handleEditPost = (p: Post) => {
    setEditingContent(p.content);
    setEditingDate(p.scheduledDate || null);
    setIsComposerOpen(true);
  };

  const peakTimingCards = [
    {
      time: "8:15 AM – 9:00 AM",
      day: "Tuesday – Thursday",
      rate: "3.8x Reach Multiplier",
      reason: "Morning commute & pre-work executive desk review. Highest click-through on detailed industry insights.",
    },
    {
      time: "12:15 PM – 1:30 PM",
      day: "Monday – Friday",
      rate: "2.4x Engagement Multiplier",
      reason: "Lunch break browsing window. Ideal for short carousels, polls, and quick tactical frameworks.",
    },
    {
      time: "5:15 PM – 6:30 PM",
      day: "Monday & Wednesday",
      rate: "2.9x Discussion Multiplier",
      reason: "End of workday transition. High comment volume on thought leadership and career stories.",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-[2rem] bg-gradient-to-br from-[#0a66c2] to-[#004182] p-2 md:p-3 shadow-xl">
        <div className="rounded-[1.5rem] bg-white p-6 md:p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5 mb-1">
                <div className="w-8 h-8 rounded-lg bg-[#0a66c2]/10 text-[#0a66c2] flex items-center justify-center font-bold">
                  <Calendar className="w-4 h-4" />
                </div>
                <h2 className="text-2xl font-bold text-slate-900">LinkedIn Post Scheduler & Calendar</h2>
              </div>
              <p className="text-xs text-slate-500 max-w-xl">
                Smart scheduling queue with verified profile sync, optimal delivery, and peak algorithm timings.
              </p>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <button
                onClick={() => navigate("/tools/scheduling-calendar")}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all flex items-center gap-2"
              >
                <Calendar className="w-3.5 h-3.5" />
                Open Full Calendar
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={handleOpenComposerForNew}
                className="px-5 py-2.5 bg-[#0a66c2] hover:bg-[#004182] text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-[#0a66c2]/20 flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Schedule New Post
              </button>
            </div>
          </div>

          {/* Sub-tabs */}
          <div className="flex items-center gap-2 mt-6 pt-6 border-t border-slate-100 flex-wrap">
            {[
              { id: "scheduled", label: `Scheduled Queue (${scheduledPosts.length})`, icon: Clock },
              { id: "drafts", label: `Drafts (${draftPosts.length})`, icon: Layers },
              { id: "published", label: `Published History (${publishedPosts.length})`, icon: CheckCircle2 },
              { id: "peak_slots", label: "Peak Algorithm Slots", icon: Sparkles },
            ].map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as 'scheduled' | 'drafts' | 'published' | 'peak_slots')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    isSelected
                      ? "bg-[#0a66c2] text-white shadow-sm"
                      : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <tab.icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Tab Content */}
      {activeTab === "scheduled" && (
        <div className="space-y-4">
          {scheduledPosts.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center shadow-sm">
              <div className="w-14 h-14 rounded-2xl bg-[#0a66c2]/10 text-[#0a66c2] flex items-center justify-center mx-auto mb-4">
                <Calendar className="w-7 h-7" />
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-1">Your LinkedIn queue is empty</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mb-6">
                Schedule your thought leadership posts, carousels, and frameworks for upcoming peak engagement windows.
              </p>
              <button
                onClick={handleOpenComposerForNew}
                className="px-6 py-2.5 bg-[#0a66c2] hover:bg-[#004182] text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-[#0a66c2]/20 inline-flex items-center gap-2"
              >
                <Plus className="w-4 h-4" /> Schedule First Post
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {scheduledPosts.map((post) => (
                <div
                  key={post.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:border-[#0a66c2]/40 transition-all group flex flex-col md:flex-row md:items-start justify-between gap-5"
                >
                  {/* Left: Content & Meta */}
                  <div className="space-y-3 flex-1">
                    <div className="flex items-center gap-3 flex-wrap">
                      {/* Author pill */}
                      <div className="flex items-center gap-2 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200">
                        {post.profileAvatar ? (
                          <img
                            src={post.profileAvatar}
                            alt="avatar"
                            className="w-4 h-4 rounded-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="w-4 h-4 rounded-full bg-[#0a66c2] text-white text-[8px] flex items-center justify-center font-bold">
                            in
                          </div>
                        )}
                        <span className="text-xs font-bold text-slate-800">
                          {post.profileName || "Connected Profile"}
                        </span>
                      </div>

                      {/* Scheduled Time */}
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#0a66c2] bg-[#0a66c2]/10 px-2.5 py-1 rounded-lg">
                        <Clock className="w-3.5 h-3.5" />
                        <span>
                          {post.scheduledDate
                            ? post.scheduledDate.toLocaleString("en-US", {
                                weekday: "short",
                                month: "short",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              })
                            : "Scheduled"}
                        </span>
                      </div>

                      {/* Tag Pillar */}
                      {post.tags && post.tags.length > 0 && (
                        <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md flex items-center gap-1">
                          <Tag className="w-2.5 h-2.5" /> {post.tags[0]}
                        </span>
                      )}
                    </div>

                    {/* Title & Post Excerpt */}
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 mb-1">{post.title}</h4>
                      <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed whitespace-pre-wrap">
                        {post.content}
                      </p>
                    </div>
                  </div>

                  {/* Right: Actions */}
                  <div className="flex md:flex-col items-center justify-end gap-2 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
                    <button
                      onClick={() => handlePublishNow(post.id!)}
                      className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm whitespace-nowrap"
                      title="Broadcast to LinkedIn immediately"
                    >
                      <Send className="w-3 h-3" /> Publish Now
                    </button>

                    <button
                      onClick={() => handleEditPost(post)}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5"
                    >
                      <Edit3 className="w-3 h-3" /> Edit
                    </button>

                    {onSelectPostForSimulation && (
                      <button
                        onClick={() => {
                          onSelectPostForSimulation(post.content);
                          toast({ title: "Loaded in Algorithm Simulator!" });
                        }}
                        className="px-3 py-1.5 bg-[#0a66c2]/10 hover:bg-[#0a66c2]/20 text-[#0a66c2] rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5"
                        title="Simulate LinkedIn reach score"
                      >
                        <Target className="w-3 h-3" /> Test Algorithm
                      </button>
                    )}

                    <button
                      onClick={() => handleUnschedule(post.id!)}
                      className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all"
                      title="Move back to drafts"
                    >
                      <Layers className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => handleDelete(post.id!)}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                      title="Delete post"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Drafts Tab */}
      {activeTab === "drafts" && (
        <div className="space-y-4">
          {draftPosts.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center shadow-sm">
              <h3 className="text-base font-bold text-slate-900 mb-1">No drafts in storage</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mb-4">
                Saved ideas, unfinished posts, and AI outputs will appear here ready to schedule.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {draftPosts.map((post) => (
                <div
                  key={post.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:border-[#0a66c2]/30 transition-all flex flex-col justify-between"
                >
                  <div className="space-y-2 mb-4">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                        Draft
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {post.createdAt ? new Date(post.createdAt).toLocaleDateString() : ""}
                      </span>
                    </div>
                    <h4 className="text-xs font-bold text-slate-900">{post.title}</h4>
                    <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed whitespace-pre-wrap">
                      {post.content}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <button
                      onClick={() => handleEditPost(post)}
                      className="px-3.5 py-1.5 bg-[#0a66c2] text-white hover:bg-[#004182] rounded-lg text-xs font-bold transition-all flex items-center gap-1.5"
                    >
                      <Calendar className="w-3 h-3" /> Schedule Post
                    </button>
                    <button
                      onClick={() => handleDelete(post.id!)}
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Published History Tab */}
      {activeTab === "published" && (
        <div className="space-y-4">
          {publishedPosts.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center shadow-sm">
              <h3 className="text-base font-bold text-slate-900 mb-1">No published history yet</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Posts you broadcast will appear here with timestamps and delivery status.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {publishedPosts.map((post) => (
                <div
                  key={post.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                        Published
                      </span>
                      <span className="text-xs font-bold text-slate-900">{post.title}</span>
                    </div>
                    <p className="text-xs text-slate-600 line-clamp-1">{post.content}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xs text-slate-400 block">
                      {post.scheduledDate ? new Date(post.scheduledDate).toLocaleDateString() : "Just now"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Peak Algorithm Slots Tab */}
      {activeTab === "peak_slots" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {peakTimingCards.map((card, idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <span className="inline-block text-[11px] font-bold text-[#0a66c2] bg-[#0a66c2]/10 px-2.5 py-1 rounded-lg">
                  {card.rate}
                </span>
                <h4 className="text-base font-bold text-slate-900">{card.time}</h4>
                <p className="text-xs font-semibold text-slate-700">{card.day}</p>
                <p className="text-xs text-slate-500 leading-relaxed">{card.reason}</p>
              </div>

              <button
                onClick={handleOpenComposerForNew}
                className="w-full py-2.5 bg-slate-50 hover:bg-[#0a66c2] text-slate-700 hover:text-white border border-slate-200 hover:border-transparent rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> Fill This Slot
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Composer Modal */}
      <LinkedInPostComposerModal
        isOpen={isComposerOpen}
        onClose={() => setIsComposerOpen(false)}
        initialContent={editingContent}
        initialScheduledDate={editingDate}
      />
    </div>
  );
};
