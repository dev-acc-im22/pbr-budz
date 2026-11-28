import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { MessageCircle, ThumbsUp, MessageSquare, Share2, Send, CheckCircle2, X as XIcon, Clock, Zap, Settings, History, Plus, FileText, Sparkles, Loader2, MoreHorizontal } from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import { generateFirstComment } from "@/services/geminiService";
import { Post, subscribeToAllPosts, updatePostStatus, savePost } from "@/services/firebaseService";
import { toast } from "sonner";

const COMMENT_TEMPLATES = [
  {
    id: "tpl_1",
    title: "Newsletter Plug",
    desc: "Join 10k+ founders getting my weekly playbook here: https://brandpilot.ai/newsletter",
  },
  {
    id: "tpl_2",
    title: "Course Link",
    desc: "Want the full step-by-step system? Grab the walkthrough + templates here: https://brandpilot.ai/academy",
  },
  {
    id: "tpl_3",
    title: "Free Resource",
    desc: "Grab my free checklist + swipe file right here (no opt-in needed): https://brandpilot.ai/resources",
  },
];

const ScheduleFirstComment = () => {
  const [autoPlug, setAutoPlug] = useState(true);
  const [comment, setComment] = useState("");
  const [delay, setDelay] = useState("Immediately");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [sidebarTab, setSidebarTab] = useState("active");
  const [posts, setPosts] = useState<Post[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [libraryItems, setLibraryItems] = useState(COMMENT_TEMPLATES);

  const fallbackPostContent = `The biggest mistake I see founders make on LinkedIn? They treat it like a resume.\n\nStop broadcasting.\nStart connecting.\n\nShare your failures, your lessons, your process. That's what people actually want to read.`;

  useEffect(() => {
    const unsubscribe = subscribeToAllPosts((all) => {
      const sorted = [...all].sort((a, b) => {
        const aTime = a.scheduledDate ? new Date(a.scheduledDate).getTime() : 0;
        const bTime = b.scheduledDate ? new Date(b.scheduledDate).getTime() : 0;
        return bTime - aTime;
      });
      setPosts(sorted);
    });
    return () => unsubscribe();
  }, []);

  const selectablePosts = useMemo(() => {
    if (sidebarTab === "logs") {
      const publishedWithComments = posts.filter((p) => p.status === "published");
      return publishedWithComments.length > 0 ? publishedWithComments : posts;
    }
    if (sidebarTab === "active") {
      const upcoming = posts.filter((p) => p.status === "scheduled" || p.status === "draft" || p.status === "approved");
      return upcoming.length > 0 ? upcoming : posts;
    }
    return posts;
  }, [posts, sidebarTab]);

  const activeCount = useMemo(
    () => posts.filter((p) => Boolean(p.autoFirstComment && p.firstComment)).length,
    [posts]
  );

  const safeIndex = selectablePosts.length > 0 ? selectedIndex % selectablePosts.length : 0;
  const selectedPost = selectablePosts[safeIndex] || null;
  const postContent = selectedPost?.content || fallbackPostContent;
  const authorName = selectedPost?.profileName || "Alex Morgan";
  const authorHeadline = selectedPost?.profileHeadline || "Founder at BrandPilot AI";
  const authorInitials = authorName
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
      setAutoPlug(selectedPost.autoFirstComment ?? true);
      setDelay(selectedPost.firstCommentDelay || "Immediately");
    }
  }, [selectedPost?.id]);

  const handleCyclePost = () => {
    if (selectablePosts.length <= 1) {
      toast.info("Create or schedule another post to switch targets.");
      return;
    }
    setSelectedIndex((prev) => (prev + 1) % selectablePosts.length);
  };

  const handleLoadTemplate = () => {
    const nextTpl = COMMENT_TEMPLATES[Math.floor(Math.random() * COMMENT_TEMPLATES.length)];
    setComment(nextTpl.desc);
    toast.success(`Loaded "${nextTpl.title}" template`);
  };

  const handleAddLibrarySnippet = () => {
    if (!comment.trim()) {
      toast.error("Write a comment first to save it to your Comment Library.");
      return;
    }
    const snippetTitle = comment.trim().slice(0, 28) + (comment.trim().length > 28 ? "..." : "");
    setLibraryItems((prev) => [
      { id: "tpl_" + Date.now(), title: snippetTitle, desc: comment.trim() },
      ...prev,
    ]);
    toast.success("Saved comment to Comment Library!");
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
    } catch (err) {
      console.error("Failed to save first comment automation:", err);
      toast.error("Failed to save automation.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <main className="flex-1 container mx-auto px-4 py-24 max-w-7xl flex gap-8">
        
        {/* Sidebar */}
        <aside className="w-72 shrink-0 hidden lg:flex flex-col gap-6">
          <div className="bg-card border border-border/50 rounded-xl p-4">
            <h3 className="font-bold text-sm mb-4 text-muted-foreground uppercase tracking-wider">Automations</h3>
            <nav className="space-y-2">
              <button 
                onClick={() => { setSidebarTab("active"); setSelectedIndex(0); }}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg font-medium text-sm transition-colors whitespace-nowrap ${sidebarTab === 'active' ? 'bg-gradient-to-r from-green-500 to-green-600 text-white font-bold shadow-md border border-transparent' : 'bg-transparent text-muted-foreground hover:bg-secondary hover:text-foreground border border-transparent'}`}
              >
                <Zap className="w-4 h-4 shrink-0" /> <span className="truncate">Active ({activeCount})</span>
              </button>
              <button 
                onClick={() => { setSidebarTab("logs"); setSelectedIndex(0); }}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg font-medium text-sm transition-colors whitespace-nowrap ${sidebarTab === 'logs' ? 'bg-gradient-to-r from-green-500 to-green-600 text-white font-bold shadow-md border border-transparent' : 'bg-transparent text-muted-foreground hover:bg-secondary hover:text-foreground border border-transparent'}`}
              >
                <History className="w-4 h-4 shrink-0" /> <span className="truncate">Past Logs</span>
              </button>
              <button 
                onClick={() => { setSidebarTab("settings"); setSelectedIndex(0); }}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg font-medium text-sm transition-colors whitespace-nowrap ${sidebarTab === 'settings' ? 'bg-gradient-to-r from-green-500 to-green-600 text-white font-bold shadow-md border border-transparent' : 'bg-transparent text-muted-foreground hover:bg-secondary hover:text-foreground border border-transparent'}`}
              >
                <Settings className="w-4 h-4 shrink-0" /> <span className="truncate">Settings</span>
              </button>
            </nav>
          </div>

          <div className="bg-card border border-border/50 rounded-xl p-4 flex-1">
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
                    toast.success(`Inserted "${item.title}"`);
                  }}
                  className="group cursor-pointer p-3 border border-border/50 rounded-lg hover:border-green-500/50 transition-colors bg-muted/30"
                >
                  <p className="text-sm font-bold truncate group-hover:text-green-500 transition-colors mb-1">{item.title}</p>
                  <p className="text-xs text-muted-foreground line-clamp-2">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <div className="flex-1 flex flex-col gap-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h1 className="font-heading font-bold text-3xl md:text-4xl mb-2 flex items-center gap-3">
                <div className="w-10 h-10 bg-green-500/10 text-green-500 rounded-xl flex items-center justify-center">
                  <MessageCircle className="w-5 h-5" />
                </div>
                Schedule First Comment
              </h1>
              <p className="text-muted-foreground">Auto-publish a follow-up comment the moment your post goes live.</p>
            </div>
            <button
              type="button"
              onClick={() => void handleSaveAutomation()}
              disabled={isSaving}
              className="px-4 py-2 bg-green-600 text-white rounded-lg font-bold text-sm hover:bg-green-700 transition-colors flex items-center gap-2 shadow-lg shadow-green-500/20 disabled:opacity-50"
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              {isSaving ? "Saving..." : "Save Automation"}
            </button>
          </div>

          <div className="grid md:grid-cols-2 gap-8 h-full">
            {/* Post Selection & Preview */}
            <div className="bg-card border border-border/50 rounded-xl p-6 flex flex-col shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-bold text-lg flex items-center gap-2">
                  <FileText className="w-5 h-5 text-muted-foreground" />
                  1. Select Post
                </h3>
                <button
                  type="button"
                  onClick={handleCyclePost}
                  className="text-sm font-bold text-green-500 hover:text-green-600 transition-colors"
                >
                  Change Post
                </button>
              </div>
              
              <div className="border border-border/50 rounded-xl p-6 mb-4 bg-muted/10 shadow-sm flex-1 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-green-500"></div>
                
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center text-white font-bold text-lg shadow-md">{authorInitials}</div>
                    <div>
                      <p className="font-bold text-base">{authorName}</p>
                      <p className="text-xs text-muted-foreground">{authorHeadline} • 1h</p>
                    </div>
                  </div>
                  <MoreHorizontal className="w-5 h-5 text-muted-foreground cursor-pointer" />
                </div>
                
                <p className="text-sm mb-6 leading-relaxed whitespace-pre-line">
                  {postContent}
                </p>
                
                <div className="flex items-center justify-between border-b border-border/50 pb-3 mb-3">
                  <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                    <div className="bg-blue-500/10 p-1.5 rounded-full"><ThumbsUp className="w-3.5 h-3.5 text-blue-500" /></div> You and 124 others
                  </div>
                  <div className="text-xs text-muted-foreground hover:underline cursor-pointer">
                    {comment.trim() ? "1 Comment" : "0 Comments"}
                  </div>
                </div>
                
                <div className="flex justify-between px-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground cursor-pointer transition-colors"><ThumbsUp className="w-5 h-5" /> Like</div>
                  <div className="flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground cursor-pointer transition-colors"><MessageSquare className="w-5 h-5" /> Comment</div>
                  <div className="flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground cursor-pointer transition-colors"><Share2 className="w-5 h-5" /> Share</div>
                  <div className="flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground cursor-pointer transition-colors"><Send className="w-5 h-5" /> Send</div>
                </div>
              </div>
              
              <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground bg-muted/50 p-3 rounded-lg border border-border/50">
                <Clock className="w-4 h-4 text-orange-500" />
                Post scheduled for: <strong className="text-foreground">{scheduledDisplay}</strong>
              </div>
            </div>

            {/* Comment Configuration */}
            <div className="bg-card border border-border/50 rounded-xl p-6 flex flex-col shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-bold text-lg flex items-center gap-2">
                  <MessageCircle className="w-5 h-5 text-green-500" />
                  2. Configure Comment
                </h3>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-muted-foreground">Status:</span>
                  <button 
                    type="button"
                    onClick={() => setAutoPlug(!autoPlug)}
                    className={`w-12 h-6 rounded-full relative transition-colors shadow-inner ${autoPlug ? 'bg-green-500' : 'bg-muted border border-border/50'}`}
                  >
                    <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-all shadow-sm ${autoPlug ? 'right-1' : 'left-1'}`}></div>
                  </button>
                </div>
              </div>
              
              <p className="text-sm text-muted-foreground mb-6">Add CTAs, links, or context that drives clicks without hurting post reach.</p>
              
              <div className="space-y-6 flex-1 flex flex-col">
                <div>
                  <label className="text-sm font-bold mb-2 block">Delay</label>
                  <select 
                    value={delay}
                    onChange={(e) => setDelay(e.target.value)}
                    className="w-full bg-background border border-border/50 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500/50 appearance-none cursor-pointer hover:border-green-500/50 transition-colors"
                  >
                    <option>Immediately</option>
                    <option>5 minutes after posting</option>
                    <option>15 minutes after posting</option>
                    <option>1 hour after posting</option>
                  </select>
                </div>
                
                <div className="border border-border/50 rounded-xl p-5 bg-muted/10 flex-1 flex flex-col shadow-inner">
                  <div className="flex justify-between items-center mb-4">
                    <span className="text-sm font-bold flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-green-500/20 text-green-600 flex items-center justify-center text-xs">1</div>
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
                    className="w-full bg-background border border-border/50 rounded-lg p-4 text-sm flex-1 mb-4 focus:outline-none focus:ring-2 focus:ring-green-500/50 resize-none shadow-sm"
                  ></textarea>
                  
                  <div className="mt-auto flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold text-green-600 bg-green-500/10 px-3 py-2 rounded-lg">
                      <CheckCircle2 className="w-4 h-4" /> First comment advantage
                    </div>
                    <span className="text-xs text-muted-foreground">{comment.length}/1250</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default ScheduleFirstComment;
