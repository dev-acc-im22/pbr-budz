import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  MessageCircle,
  ThumbsUp,
  MessageSquare,
  Share2,
  Send,
  CheckCircle2,
  Clock,
  Zap,
  Settings,
  History,
  Plus,
  FileText,
  Sparkles,
  Loader2,
  MoreHorizontal,
  Trash2,
  Link2,
  ExternalLink,
  AlertCircle,
} from "lucide-react";
import { useState, useEffect, useMemo, useCallback } from "react";
import { generateFirstComment } from "@/services/geminiService";
import {
  Post,
  subscribeToAllPosts,
  updatePostStatus,
  savePost,
  getUserSettings,
  saveUserSettings,
  CommentLibrarySnippet,
  getCommentLibrary,
  saveCommentLibrarySnippet,
  deleteCommentLibrarySnippet,
} from "@/services/firebaseService";
import { fetchTrackedLinks, subscribeToGrowthEvents, TrackedLink } from "@/services/growthService";
import { toast } from "sonner";

interface ServerDispatchLog {
  id: string;
  postId: string;
  postTitle: string;
  platform: string;
  status: "success" | "failed" | "simulated";
  publishedUrl?: string;
  errorMessage?: string;
  timestamp: string;
  hasFirstComment?: boolean;
  firstCommentStatus?: "posted" | "scheduled" | "failed" | "none";
}

interface PendingFirstCommentEntry {
  id: string;
  postId: string;
  postTitle: string;
  platform: string;
  comment: string;
  delayLabel: string;
  executeAt: string;
  status: "scheduled" | "posted" | "failed";
  createdAt: string;
  executedAt?: string;
  errorMessage?: string;
}

const DELAY_OPTIONS = [
  "Immediately",
  "5 minutes after posting",
  "15 minutes after posting",
  "1 hour after posting",
];

const ScheduleFirstComment = () => {
  const [autoPlug, setAutoPlug] = useState(true);
  const [comment, setComment] = useState("");
  const [delay, setDelay] = useState("Immediately");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [sidebarTab, setSidebarTab] = useState<"active" | "logs" | "settings">("active");
  const [posts, setPosts] = useState<Post[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [libraryItems, setLibraryItems] = useState<CommentLibrarySnippet[]>(() => getCommentLibrary());
  const [trackedLinks, setTrackedLinks] = useState<TrackedLink[]>([]);
  const [selectedLinkId, setSelectedLinkId] = useState("");

  // Logs & Settings state
  const [serverLogs, setServerLogs] = useState<ServerDispatchLog[]>([]);
  const [pendingComments, setPendingComments] = useState<PendingFirstCommentEntry[]>([]);
  const [defaultDelay, setDefaultDelay] = useState("Immediately");
  const [defaultAutoEnabled, setDefaultAutoEnabled] = useState(true);
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  const fallbackPostContent = `The biggest mistake I see founders make on LinkedIn? They treat it like a resume.\n\nStop broadcasting.\nStart connecting.\n\nShare your failures, your lessons, your process. That's what people actually want to read.`;

  const loadServerFirstCommentStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/publish/status");
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.recentLogs)) {
          setServerLogs(data.recentLogs);
        }
        if (Array.isArray(data?.pendingFirstComments)) {
          setPendingComments(data.pendingFirstComments);
        }
      }
    } catch {
      // Non-fatal offline fallback
    }
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeToAllPosts((all) => {
      const sorted = [...all].sort((a, b) => {
        const aTime = a.scheduledDate ? new Date(a.scheduledDate).getTime() : 0;
        const bTime = b.scheduledDate ? new Date(b.scheduledDate).getTime() : 0;
        return bTime - aTime;
      });
      setPosts(sorted);
    });

    void loadServerFirstCommentStatus();

    void getUserSettings().then((s) => {
      if (s) {
        const dDelay = s.defaultFirstCommentDelay || "Immediately";
        const dEnabled = s.defaultAutoFirstComment ?? true;
        setDefaultDelay(dDelay);
        setDefaultAutoEnabled(dEnabled);
      }
    });

    void fetchTrackedLinks()
      .then((res) => setTrackedLinks(res.links || []))
      .catch(() => {});

    const unsubEvents = subscribeGrowthEvents((evt) => {
      if (
        evt.type === "first_comment_updated" ||
        evt.type === "post_status_updated" ||
        evt.type === "queue_updated" ||
        evt.type === "links_updated"
      ) {
        void loadServerFirstCommentStatus();
        if (evt.type === "links_updated") {
          void fetchTrackedLinks()
            .then((res) => setTrackedLinks(res.links || []))
            .catch(() => {});
        }
      }
    });

    return () => {
      unsubscribe();
      unsubEvents();
    };
  }, [loadServerFirstCommentStatus]);

  const selectablePosts = useMemo(() => {
    const upcoming = posts.filter(
      (p) => p.status === "scheduled" || p.status === "draft" || p.status === "approved"
    );
    return upcoming.length > 0 ? upcoming : posts;
  }, [posts]);

  const activeCount = useMemo(
    () => posts.filter((p) => Boolean(p.autoFirstComment !== false && p.firstComment?.trim())).length,
    [posts]
  );

  const safeIndex = selectablePosts.length > 0 ? Math.min(selectedIndex, selectablePosts.length - 1) : 0;
  const selectedPost = selectablePosts[safeIndex] || null;
  const postContent = selectedPost?.content || fallbackPostContent;
  const authorName = selectedPost?.profileName || "Alex Morgan";
  const authorHeadline = selectedPost?.profileHeadline || "Founder at BrandPilot AI";
  const authorInitials =
    authorName
      .split(" ")
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "AM";
  const scheduledDisplay = selectedPost?.scheduledDate
    ? new Date(selectedPost.scheduledDate).toLocaleString([], {
        weekday: "short",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Tomorrow at 09:00 AM";

  useEffect(() => {
    if (selectedPost) {
      setComment(selectedPost.firstComment || "");
      setAutoPlug(selectedPost.autoFirstComment ?? defaultAutoEnabled);
      setDelay(selectedPost.firstCommentDelay || defaultDelay);
    }
  }, [selectedPost?.id, defaultAutoEnabled, defaultDelay]);

  const handleCyclePost = () => {
    if (selectablePosts.length <= 1) {
      toast.info("Create or schedule another post to switch targets.");
      return;
    }
    setSelectedIndex((prev) => (prev + 1) % selectablePosts.length);
  };

  const handleLoadTemplate = () => {
    const pool = libraryItems.length > 0 ? libraryItems : getCommentLibrary();
    const nextTpl = pool[Math.floor(Math.random() * pool.length)];
    setComment(nextTpl.desc);
    toast.success(`Loaded "${nextTpl.title}" template`);
  };

  const handleAddLibrarySnippet = () => {
    if (!comment.trim()) {
      toast.error("Write a comment first to save it to your Comment Library.");
      return;
    }
    const snippetTitle = comment.trim().slice(0, 28) + (comment.trim().length > 28 ? "..." : "");
    const updated = saveCommentLibrarySnippet(snippetTitle, comment.trim());
    setLibraryItems(updated);
    toast.success("Saved comment to Comment Library!");
  };

  const handleDeleteLibrarySnippet = (id: string) => {
    const updated = deleteCommentLibrarySnippet(id);
    setLibraryItems(updated);
    toast.success("Removed snippet from library.");
  };

  const handleInsertTrackedLink = (linkId: string) => {
    setSelectedLinkId(linkId);
    const link = trackedLinks.find((l) => l.id === linkId);
    if (!link) return;
    const shortUrl = `${window.location.origin}/r/${link.code}`;
    setComment((prev) => (prev.trim() ? `${prev.trim()}\n\n${shortUrl}` : `${link.title}: ${shortUrl}`));
    toast.success(`Inserted tracked link /r/${link.code}`);
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const generated = await generateFirstComment(postContent);
      setComment(generated);
      toast.success("Generated high-converting first comment!");
    } catch (error) {
      console.error("Failed to generate comment:", error);
      toast.error("Could not generate comment right now.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveAutomation = async () => {
    if (!comment.trim() && autoPlug) {
      toast.error("Enter or generate a first comment before saving.");
      return;
    }
    setIsSaving(true);
    try {
      if (selectedPost?.id) {
        await updatePostStatus(selectedPost.id, selectedPost.status, {
          firstComment: comment.trim(),
          autoFirstComment: autoPlug,
          firstCommentDelay: delay,
        });
      } else {
        await savePost({
          title: "First Comment Follow-Up",
          content: postContent,
          platform: "linkedin",
          status: "scheduled",
          scheduledDate: new Date(Date.now() + 24 * 60 * 60 * 1000),
          firstComment: comment.trim(),
          autoFirstComment: autoPlug,
          firstCommentDelay: delay,
          profileName: authorName,
          profileHeadline: authorHeadline,
        });
      }
      toast.success(
        autoPlug
          ? `First comment automation saved (${delay}) and synced to scheduler!`
          : "First comment saved (paused for this post)."
      );
      void loadServerFirstCommentStatus();
    } catch (err) {
      console.error("Failed to save first comment automation:", err);
      toast.error("Failed to save automation.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveDefaultSettings = async () => {
    setIsSavingSettings(true);
    try {
      await saveUserSettings({
        defaultFirstCommentDelay: defaultDelay,
        defaultAutoFirstComment: defaultAutoEnabled,
      });
      toast.success("Default first-comment preferences saved.");
    } catch {
      toast.error("Failed to save default preferences.");
    } finally {
      setIsSavingSettings(false);
    }
  };

  const commentLogs = useMemo(() => {
    return serverLogs.filter((log) => log.hasFirstComment || log.firstCommentStatus !== "none");
  }, [serverLogs]);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <main className="flex-1 container mx-auto px-4 py-24 max-w-7xl flex flex-col lg:flex-row gap-8">
        {/* Sidebar */}
        <aside className="w-full lg:w-72 shrink-0 flex flex-col gap-6">
          <div className="bg-card border border-border/50 rounded-xl p-4">
            <h3 className="font-bold text-sm mb-4 text-muted-foreground uppercase tracking-wider">Automations</h3>
            <nav className="grid grid-cols-3 lg:grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => {
                  setSidebarTab("active");
                  setSelectedIndex(0);
                }}
                className={`w-full flex items-center justify-center lg:justify-start gap-2.5 px-3 py-2 rounded-lg font-medium text-sm transition-colors whitespace-nowrap ${
                  sidebarTab === "active"
                    ? "bg-gradient-to-r from-green-500 to-green-600 text-white font-bold shadow-md border border-transparent"
                    : "bg-transparent text-muted-foreground hover:bg-secondary hover:text-foreground border border-transparent"
                }`}
              >
                <Zap className="w-4 h-4 shrink-0" /> <span className="truncate">Active ({activeCount})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSidebarTab("logs");
                  void loadServerFirstCommentStatus();
                }}
                className={`w-full flex items-center justify-center lg:justify-start gap-2.5 px-3 py-2 rounded-lg font-medium text-sm transition-colors whitespace-nowrap ${
                  sidebarTab === "logs"
                    ? "bg-gradient-to-r from-green-500 to-green-600 text-white font-bold shadow-md border border-transparent"
                    : "bg-transparent text-muted-foreground hover:bg-secondary hover:text-foreground border border-transparent"
                }`}
              >
                <History className="w-4 h-4 shrink-0" />{" "}
                <span className="truncate">Past Logs ({pendingComments.length + commentLogs.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setSidebarTab("settings")}
                className={`w-full flex items-center justify-center lg:justify-start gap-2.5 px-3 py-2 rounded-lg font-medium text-sm transition-colors whitespace-nowrap ${
                  sidebarTab === "settings"
                    ? "bg-gradient-to-r from-green-500 to-green-600 text-white font-bold shadow-md border border-transparent"
                    : "bg-transparent text-muted-foreground hover:bg-secondary hover:text-foreground border border-transparent"
                }`}
              >
                <Settings className="w-4 h-4 shrink-0" /> <span className="truncate">Settings</span>
              </button>
            </nav>
          </div>

          <div className="bg-card border border-border/50 rounded-xl p-4 flex-1 hidden lg:block">
            <h3 className="font-bold text-sm mb-4 text-muted-foreground uppercase tracking-wider flex justify-between items-center">
              Comment Library
              <button
                type="button"
                onClick={handleAddLibrarySnippet}
                className="p-1 hover:bg-muted rounded text-green-500"
                title="Save current comment to library"
              >
                <Plus className="w-4 h-4" />
              </button>
            </h3>
            <div className="space-y-3">
              {libraryItems.map((item) => (
                <div
                  key={item.id}
                  onClick={() => {
                    setComment(item.desc);
                    if (sidebarTab !== "active") setSidebarTab("active");
                    toast.success(`Inserted "${item.title}"`);
                  }}
                  className="group cursor-pointer p-3 border border-border/50 rounded-lg hover:border-green-500/50 transition-colors bg-muted/30 relative"
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <p className="text-sm font-bold truncate group-hover:text-green-500 transition-colors">
                      {item.title}
                    </p>
                    {!item.isDefault && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteLibrarySnippet(item.id);
                        }}
                        className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-opacity"
                        title="Delete saved snippet"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <div className="flex-1 flex flex-col gap-6">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-heading font-bold text-3xl md:text-4xl mb-2 flex items-center gap-3">
                <div className="w-10 h-10 bg-green-500/10 text-green-500 rounded-xl flex items-center justify-center">
                  <MessageCircle className="w-5 h-5" />
                </div>
                Schedule First Comment
              </h1>
              <p className="text-muted-foreground">
                Auto-publish a follow-up comment right when your post goes live or on a smart delay.
              </p>
            </div>
            {sidebarTab === "active" && (
              <button
                type="button"
                onClick={() => void handleSaveAutomation()}
                disabled={isSaving}
                className="px-4 py-2 bg-green-600 text-white rounded-lg font-bold text-sm hover:bg-green-700 transition-colors flex items-center gap-2 shadow-lg shadow-green-500/20 disabled:opacity-50"
              >
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                {isSaving ? "Saving..." : "Save Automation"}
              </button>
            )}
          </div>

          {sidebarTab === "active" && (
            <div className="grid md:grid-cols-2 gap-8 h-full">
              {/* Post Selection & Preview */}
              <div className="bg-card border border-border/50 rounded-xl p-6 flex flex-col shadow-sm">
                <div className="flex items-center justify-between gap-3 mb-4">
                  <h3 className="font-bold text-lg flex items-center gap-2">
                    <FileText className="w-5 h-5 text-muted-foreground" />
                    1. Select Post
                  </h3>
                  <button
                    type="button"
                    onClick={handleCyclePost}
                    className="text-sm font-bold text-green-500 hover:text-green-600 transition-colors"
                  >
                    Next Post
                  </button>
                </div>

                {selectablePosts.length > 0 && (
                  <div className="mb-4">
                    <select
                      value={safeIndex}
                      onChange={(e) => setSelectedIndex(Number(e.target.value))}
                      className="w-full bg-background border border-border/60 rounded-lg px-3 py-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-green-500/40"
                    >
                      {selectablePosts.map((p, idx) => (
                        <option key={p.id || idx} value={idx}>
                          [{p.platform.toUpperCase()}] {(p.title || p.content).slice(0, 60)} ({p.status})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="border border-border/50 rounded-xl p-6 mb-4 bg-muted/10 shadow-sm flex-1 relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-full h-1 bg-green-500"></div>

                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center text-white font-bold text-lg shadow-md">
                        {authorInitials}
                      </div>
                      <div>
                        <p className="font-bold text-base">{authorName}</p>
                        <p className="text-xs text-muted-foreground">
                          {authorHeadline} • {selectedPost?.platform || "linkedin"}
                        </p>
                      </div>
                    </div>
                    <MoreHorizontal className="w-5 h-5 text-muted-foreground" />
                  </div>

                  <p className="text-sm mb-6 leading-relaxed whitespace-pre-line">{postContent}</p>

                  <div className="flex items-center justify-between border-b border-border/50 pb-3 mb-3">
                    <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                      <div className="bg-blue-500/10 p-1.5 rounded-full">
                        <ThumbsUp className="w-3.5 h-3.5 text-blue-500" />
                      </div>{" "}
                      You and 124 others
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {comment.trim() && autoPlug ? "1 Auto-Comment Queued" : "0 Comments"}
                    </div>
                  </div>

                  <div className="flex justify-between px-2">
                    <div className="flex items-center gap-2 text-sm font-bold text-muted-foreground">
                      <ThumbsUp className="w-5 h-5" /> Like
                    </div>
                    <div className="flex items-center gap-2 text-sm font-bold text-muted-foreground">
                      <MessageSquare className="w-5 h-5" /> Comment
                    </div>
                    <div className="flex items-center gap-2 text-sm font-bold text-muted-foreground">
                      <Share2 className="w-5 h-5" /> Share
                    </div>
                    <div className="flex items-center gap-2 text-sm font-bold text-muted-foreground">
                      <Send className="w-5 h-5" /> Send
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground bg-muted/50 p-3 rounded-lg border border-border/50">
                  <Clock className="w-4 h-4 text-orange-500 shrink-0" />
                  Post scheduled for: <strong className="text-foreground">{scheduledDisplay}</strong>
                </div>
              </div>

              {/* Comment Configuration */}
              <div className="bg-card border border-border/50 rounded-xl p-6 flex flex-col shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-lg flex items-center gap-2">
                    <MessageCircle className="w-5 h-5 text-green-500" />
                    2. Configure Comment
                  </h3>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold text-muted-foreground">
                      {autoPlug ? "Enabled" : "Paused"}
                    </span>
                    <button
                      type="button"
                      onClick={() => setAutoPlug(!autoPlug)}
                      aria-label="Toggle auto first comment"
                      className={`w-12 h-6 rounded-full relative transition-colors shadow-inner ${
                        autoPlug ? "bg-green-500" : "bg-muted border border-border/50"
                      }`}
                    >
                      <div
                        className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-all shadow-sm ${
                          autoPlug ? "right-1" : "left-1"
                        }`}
                      ></div>
                    </button>
                  </div>
                </div>

                <p className="text-sm text-muted-foreground mb-5">
                  Add CTAs, links, or context that drives clicks without hurting post reach.
                </p>

                <div className="space-y-4 flex-1 flex flex-col">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold mb-1.5 block text-muted-foreground uppercase tracking-wider">
                        Delay After Publish
                      </label>
                      <select
                        value={delay}
                        onChange={(e) => setDelay(e.target.value)}
                        className="w-full bg-background border border-border/50 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500/50 cursor-pointer hover:border-green-500/50 transition-colors"
                      >
                        {DELAY_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-bold mb-1.5 block text-muted-foreground uppercase tracking-wider">
                        Insert Tracked Link
                      </label>
                      <div className="relative">
                        <select
                          value={selectedLinkId}
                          onChange={(e) => handleInsertTrackedLink(e.target.value)}
                          className="w-full bg-background border border-border/50 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500/50 cursor-pointer hover:border-green-500/50 transition-colors"
                        >
                          <option value="">
                            {trackedLinks.length > 0 ? "Choose UTM link..." : "No tracked links yet"}
                          </option>
                          {trackedLinks.map((link) => (
                            <option key={link.id} value={link.id}>
                              /r/{link.code} — {link.title}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="border border-border/50 rounded-xl p-5 bg-muted/10 flex-1 flex flex-col shadow-inner">
                    <div className="flex flex-wrap justify-between items-center gap-2 mb-4">
                      <span className="text-sm font-bold flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-green-500/20 text-green-600 flex items-center justify-center text-xs">
                          1
                        </div>
                        Comment Content
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleGenerate}
                          disabled={isGenerating}
                          className="text-xs font-bold text-green-600 hover:text-green-700 transition-colors bg-green-500/10 px-3 py-1.5 rounded-md flex items-center gap-1 disabled:opacity-50"
                        >
                          {isGenerating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                          {isGenerating ? "Generating..." : "Auto-Generate"}
                        </button>
                        <button
                          type="button"
                          onClick={handleLoadTemplate}
                          className="text-xs font-bold text-green-600 hover:text-green-700 transition-colors bg-green-500/10 px-3 py-1.5 rounded-md flex items-center gap-1"
                        >
                          <Plus className="w-3 h-3" /> Load Template
                        </button>
                      </div>
                    </div>

                    <textarea
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="P.S. If you want to learn how to build a personal brand that actually generates revenue, check out my free guide here: [link]"
                      className="w-full min-h-[160px] bg-background border border-border/50 rounded-lg p-4 text-sm flex-1 mb-4 focus:outline-none focus:ring-2 focus:ring-green-500/50 resize-none shadow-sm"
                    ></textarea>

                    <div className="mt-auto flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-green-600 bg-green-500/10 px-3 py-2 rounded-lg">
                        <Link2 className="w-4 h-4" />
                        {delay === "Immediately"
                          ? "Fires immediately on publish"
                          : `Delayed queue (${delay})`}
                      </div>
                      <span className="text-xs text-muted-foreground">{comment.length}/1250</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {sidebarTab === "logs" && (
            <div className="space-y-6">
              {pendingComments.length > 0 && (
                <div className="bg-card border border-border/60 rounded-xl p-6 shadow-sm">
                  <h2 className="font-bold text-lg mb-1 flex items-center gap-2">
                    <Clock className="w-5 h-5 text-amber-500" />
                    Delayed First Comment Queue
                  </h2>
                  <p className="text-xs text-muted-foreground mb-4">
                    Delayed follow-up comments automatically executed by the background scheduler.
                  </p>
                  <div className="space-y-3">
                    {pendingComments.map((entry) => (
                      <div
                        key={entry.id}
                        className="border border-border/60 rounded-xl p-4 bg-muted/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded bg-secondary text-foreground">
                              {entry.platform}
                            </span>
                            <span className="text-sm font-bold truncate">{entry.postTitle}</span>
                            <span
                              className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                                entry.status === "posted"
                                  ? "bg-green-500/15 text-green-600"
                                  : entry.status === "failed"
                                  ? "bg-red-500/15 text-red-600"
                                  : "bg-amber-500/15 text-amber-600"
                              }`}
                            >
                              {entry.status === "scheduled" ? `Queued (${entry.delayLabel})` : entry.status}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground line-clamp-2">{entry.comment}</p>
                        </div>
                        <div className="text-xs text-muted-foreground shrink-0">
                          {entry.status === "scheduled"
                            ? `Runs ${new Date(entry.executeAt).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}`
                            : entry.executedAt
                            ? `Executed ${new Date(entry.executedAt).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}`
                            : ""}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-card border border-border/60 rounded-xl p-6 shadow-sm">
                <h2 className="font-bold text-lg mb-1 flex items-center gap-2">
                  <History className="w-5 h-5 text-green-500" />
                  Published First Comment History
                </h2>
                <p className="text-xs text-muted-foreground mb-4">
                  Live dispatch log of published posts with auto-plug comments attached.
                </p>

                {commentLogs.length === 0 ? (
                  <div className="text-center py-10 border border-dashed border-border/60 rounded-xl">
                    <MessageCircle className="w-8 h-8 text-muted-foreground mx-auto mb-2 opacity-60" />
                    <p className="text-sm font-semibold">No first comment dispatches recorded yet</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Save an active first comment automation and publish or schedule a post to see logs here.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {commentLogs.map((log) => (
                      <div
                        key={log.id}
                        className="border border-border/60 rounded-xl p-4 bg-background flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded bg-secondary">
                              {log.platform}
                            </span>
                            <span className="text-sm font-bold truncate">{log.postTitle}</span>
                            <span
                              className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                                log.firstCommentStatus === "posted"
                                  ? "bg-green-500/15 text-green-600"
                                  : log.firstCommentStatus === "scheduled"
                                  ? "bg-amber-500/15 text-amber-600"
                                  : "bg-red-500/15 text-red-600"
                              }`}
                            >
                              Comment {log.firstCommentStatus}
                            </span>
                          </div>
                          {log.errorMessage && (
                            <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                              <AlertCircle className="w-3.5 h-3.5" /> {log.errorMessage}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground shrink-0">
                          <span>{new Date(log.timestamp).toLocaleString()}</span>
                          {log.publishedUrl && (
                            <a
                              href={log.publishedUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-semibold text-green-600 hover:underline"
                            >
                              View <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {sidebarTab === "settings" && (
            <div className="bg-card border border-border/60 rounded-xl p-6 shadow-sm max-w-2xl space-y-6">
              <div>
                <h2 className="font-bold text-xl mb-1 flex items-center gap-2">
                  <Settings className="w-5 h-5 text-green-500" />
                  Default First Comment Settings
                </h2>
                <p className="text-sm text-muted-foreground">
                  Set workspace-wide defaults for newly configured first comment automations.
                </p>
              </div>

              <div className="flex items-center justify-between p-4 rounded-xl border border-border/60 bg-muted/20">
                <div>
                  <p className="text-sm font-bold">Auto-enable first comment on new posts</p>
                  <p className="text-xs text-muted-foreground">
                    When disabled, new follow-up comments start paused until you toggle them on.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDefaultAutoEnabled((v) => !v)}
                  className={`w-12 h-6 rounded-full relative transition-colors ${
                    defaultAutoEnabled ? "bg-green-500" : "bg-muted border border-border/50"
                  }`}
                >
                  <div
                    className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-all shadow-sm ${
                      defaultAutoEnabled ? "right-1" : "left-1"
                    }`}
                  ></div>
                </button>
              </div>

              <div>
                <label className="text-sm font-bold block mb-2">Default Publish Delay</label>
                <select
                  value={defaultDelay}
                  onChange={(e) => setDefaultDelay(e.target.value)}
                  className="w-full bg-background border border-border/60 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500/40"
                >
                  {DELAY_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => void handleSaveDefaultSettings()}
                  disabled={isSavingSettings}
                  className="px-5 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-bold flex items-center gap-2 disabled:opacity-50"
                >
                  {isSavingSettings ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  {isSavingSettings ? "Saving Preferences..." : "Save Default Settings"}
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default ScheduleFirstComment;
