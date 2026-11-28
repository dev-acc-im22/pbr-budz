import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { FileText, PenTool, ArrowRight, Search, Filter, Plus, Calendar as CalendarIcon, MessageSquare, ThumbsUp, Eye, MoreHorizontal, GripVertical } from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import NewPostModal from "@/components/NewPostModal";
import { Post, subscribeToAllPosts, updatePostStatus } from "@/services/firebaseService";
import { toast } from "sonner";

const IN_REVIEW_IDS_KEY = "brandpilot_in_review_ids";

const ContentManagement = () => {
  const [view, setView] = useState("board"); // board, list
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [posts, setPosts] = useState<Post[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [platformFilter, setPlatformFilter] = useState<string>("all");
  const [draggedPostId, setDraggedPostId] = useState<string | null>(null);
  const [inReviewIds, setInReviewIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(IN_REVIEW_IDS_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const unsubscribe = subscribeToAllPosts(setPosts);
    return () => unsubscribe();
  }, []);

  const persistInReviewIds = (nextIds: string[]) => {
    setInReviewIds(nextIds);
    try {
      localStorage.setItem(IN_REVIEW_IDS_KEY, JSON.stringify(nextIds));
    } catch {
      // Ignore storage quota errors
    }
  };

  const getColumnForPost = (post: Post): "drafts" | "review" | "approved" | "scheduled" => {
    if (post.status === "scheduled" || post.status === "publishing" || post.status === "published") {
      return "scheduled";
    }
    if (post.status === "approved") {
      return "approved";
    }
    if (post.id && inReviewIds.includes(post.id)) {
      return "review";
    }
    return "drafts";
  };

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((p) => {
      if (platformFilter !== "all" && p.platform !== platformFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.content.toLowerCase().includes(q) ||
        (p.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [posts, searchQuery, platformFilter]);

  const cards = useMemo(() => {
    return filteredPosts.map((p) => {
      const col = getColumnForPost(p);
      const displayTime = p.scheduledDate
        ? new Date(p.scheduledDate).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        : p.createdAt
        ? new Date(p.createdAt).toLocaleDateString([], { month: "short", day: "numeric" })
        : "Today";
      const authorInitials = (p.profileName || p.platform || "BP")
        .split(" ")
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();
      return {
        id: p.id || Math.random().toString(36).slice(2),
        col,
        time: displayTime,
        text: p.content || p.title,
        tags: (p.tags && p.tags.length > 0 ? p.tags : [p.platform.toUpperCase()]).slice(0, 3),
        author: authorInitials,
        viralityScore: p.viralityScore || 88,
        rawPost: p,
      };
    });
  }, [filteredPosts, inReviewIds]);

  const columns = useMemo(
    () => [
      { id: "drafts", title: "Drafts", color: "bg-slate-400", count: cards.filter((c) => c.col === "drafts").length },
      { id: "review", title: "In-Review", color: "bg-blue-400", count: cards.filter((c) => c.col === "review").length },
      { id: "approved", title: "Approved", color: "bg-green-400", count: cards.filter((c) => c.col === "approved").length },
      { id: "scheduled", title: "Scheduled", color: "bg-[#5A54F9]", count: cards.filter((c) => c.col === "scheduled").length },
    ],
    [cards]
  );

  const handleDropToColumn = async (targetCol: string) => {
    if (!draggedPostId) return;
    const post = posts.find((p) => p.id === draggedPostId);
    setDraggedPostId(null);
    if (!post?.id) return;

    if (targetCol === "review") {
      if (!inReviewIds.includes(post.id)) {
        persistInReviewIds([...inReviewIds, post.id]);
      }
      if (post.status !== "draft") {
        await updatePostStatus(post.id, "draft");
      }
      toast.success("Moved post to In-Review");
      return;
    }

    if (inReviewIds.includes(post.id)) {
      persistInReviewIds(inReviewIds.filter((id) => id !== post.id));
    }

    if (targetCol === "drafts") {
      await updatePostStatus(post.id, "draft");
      toast.success("Moved post to Drafts");
    } else if (targetCol === "approved") {
      await updatePostStatus(post.id, "approved");
      toast.success("Marked post as Approved");
    } else if (targetCol === "scheduled") {
      const nextDate = post.scheduledDate ? new Date(post.scheduledDate) : new Date(Date.now() + 24 * 60 * 60 * 1000);
      await updatePostStatus(post.id, "scheduled", { scheduledDate: nextDate });
      toast.success("Post scheduled into queue");
    }
  };

  const cycleFilterPlatform = () => {
    const order = ["all", "linkedin", "x", "instagram", "youtube", "pinterest", "reddit"];
    const next = order[(order.indexOf(platformFilter) + 1) % order.length];
    setPlatformFilter(next);
    toast.info(next === "all" ? "Showing all channels" : `Filtered to ${next.toUpperCase()}`);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <main className="flex-1 container mx-auto px-4 py-24 max-w-7xl flex flex-col gap-6">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="font-heading font-bold text-3xl md:text-4xl mb-2 flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-500/10 text-emerald-500 rounded-xl flex items-center justify-center">
                <FileText className="w-5 h-5" />
              </div>
              Content Management
            </h1>
            <p className="text-muted-foreground">Drag-and-drop Kanban board for every post.</p>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input 
                type="text" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search posts..." 
                className="pl-9 pr-4 py-2 bg-card border border-border/50 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 w-64"
              />
            </div>
            <button
              type="button"
              onClick={cycleFilterPlatform}
              title={`Filter by platform (${platformFilter})`}
              className="p-2 border border-border/50 rounded-lg text-muted-foreground hover:bg-muted transition-colors"
            >
              <Filter className="w-4 h-4" />
            </button>
            <div className="flex bg-muted/30 p-1 rounded-lg border border-border/50">
              <button 
                onClick={() => setView("board")}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${view === 'board' ? 'bg-background shadow-sm text-emerald-500' : 'text-muted-foreground hover:text-foreground'}`}
              >
                Board
              </button>
              <button 
                onClick={() => setView("list")}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${view === 'list' ? 'bg-background shadow-sm text-emerald-500' : 'text-muted-foreground hover:text-foreground'}`}
              >
                List
              </button>
            </div>
            <button 
              onClick={() => setIsModalOpen(true)}
              className="bg-emerald-600 text-white px-4 py-2 rounded-lg font-bold text-sm flex items-center gap-2 hover:bg-emerald-700 transition-colors shadow-md shadow-emerald-500/20"
            >
              <Plus className="w-4 h-4" />
              New Post
            </button>
          </div>
        </div>

        {/* Kanban Board */}
        <div className={`bg-card border border-border/50 rounded-xl p-6 flex-1 flex ${view === 'list' ? 'flex-col' : 'gap-6 overflow-x-auto'} min-h-[600px]`}>
          {columns.map(col => (
            <div
              key={col.id}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => void handleDropToColumn(col.id)}
              className={`bg-muted/20 rounded-xl p-4 flex flex-col border border-border/30 ${view === 'list' ? 'w-full mb-4' : 'flex-1 min-w-[320px] max-w-[350px]'}`}
            >
              
              {/* Column Header */}
              <div className="flex items-center justify-between mb-4 px-1">
                <h3 className="font-bold text-sm flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${col.color}`}></span>
                  {col.title}
                </h3>
                <div className="flex items-center gap-2">
                  <span className="bg-background border border-border/50 px-2 py-0.5 rounded-full text-xs font-bold text-muted-foreground">
                    {col.count}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(true)}
                    className="text-muted-foreground hover:text-foreground p-1 rounded hover:bg-muted transition-colors"
                  >
                    <MoreHorizontal className="w-4 h-4" />
                  </button>
                </div>
              </div>
              
              {/* Cards Container */}
              <div className="space-y-3 overflow-y-auto flex-1 pr-2 custom-scrollbar">
                {cards.filter(c => c.col === col.id).map((post) => (
                  <div 
                    key={post.id}
                    draggable
                    onDragStart={() => setDraggedPostId(post.id)}
                    onDragEnd={() => setDraggedPostId(null)}
                    className="bg-background border border-border/50 rounded-xl p-4 shadow-sm cursor-grab hover:border-emerald-500/50 hover:shadow-md transition-all group relative"
                  >
                    <div className="absolute left-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab">
                      <GripVertical className="w-4 h-4 text-muted-foreground/50" />
                    </div>
                    
                    <div className="pl-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex gap-1.5">
                          {post.tags.map(tag => (
                            <span key={tag} className="text-[10px] uppercase tracking-wider font-bold bg-muted text-muted-foreground px-2 py-0.5 rounded-sm">
                              {tag}
                            </span>
                          ))}
                        </div>
                        <div className="w-6 h-6 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-[10px] font-bold text-white shadow-sm">
                          {post.author}
                        </div>
                      </div>
                      
                      <p className="text-sm font-medium leading-snug mb-4 text-foreground/90 line-clamp-3">
                        {post.text}
                      </p>
                      
                      <div className="flex items-center justify-between pt-3 border-t border-border/50">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                          <CalendarIcon className="w-3.5 h-3.5" />
                          {post.time}
                        </div>
                        
                        {col.id === 'approved' || col.id === 'scheduled' ? (
                          <div className="flex gap-3 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1"><Eye className="w-3.5 h-3.5" /> {(post.viralityScore * 14).toLocaleString()}</span>
                            <span className="flex items-center gap-1"><ThumbsUp className="w-3.5 h-3.5" /> {Math.round(post.viralityScore * 0.6)}</span>
                            <span className="flex items-center gap-1"><MessageSquare className="w-3.5 h-3.5" /> {Math.round(post.viralityScore * 0.15)}</span>
                          </div>
                        ) : (
                          <div className="flex -space-x-2">
                            <div className="w-6 h-6 rounded-full border-2 border-background bg-slate-200"></div>
                            <div className="w-6 h-6 rounded-full border-2 border-background bg-slate-300"></div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                
                {/* Add Card Button */}
                <button
                  type="button"
                  onClick={() => setIsModalOpen(true)}
                  className="w-full py-3 border-2 border-dashed border-border/50 rounded-xl text-sm font-medium text-muted-foreground hover:border-emerald-500/50 hover:text-emerald-500 hover:bg-emerald-500/5 transition-colors flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" /> Add Post
                </button>
              </div>
            </div>
          ))}
        </div>
        <NewPostModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
      </main>
      <Footer />
    </div>
  );
};

export default ContentManagement;
