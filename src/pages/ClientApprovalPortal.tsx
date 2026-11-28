import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { toast } from "sonner";
import {
  CheckCircle2,
  MessageSquare,
  RotateCcw,
  Send,
  Loader2,
  Calendar,
  Sparkles,
} from "lucide-react";
import {
  ApprovalPortal,
  fetchPublicApprovalPortal,
  submitPublicApprovalAction,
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

const ClientApprovalPortal: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const [portal, setPortal] = useState<ApprovalPortal | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reviewerName, setReviewerName] = useState("");
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  const loadPortal = async () => {
    if (!token) return;
    try {
      const res = await fetchPublicApprovalPortal(token);
      setPortal(res.portal);
      if (!reviewerName && res.portal.clientName) {
        setReviewerName(res.portal.clientName);
      }
      setError("");
    } catch (err) {
      setError((err as Error).message || "Approval link not found.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPortal();
    const unsub = subscribeToGrowthEvents((evt) => {
      if (evt.type === "approval_updated") {
        loadPortal();
      }
    });
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleAction = async (
    postId: string,
    action: "approve" | "request_changes" | "comment"
  ) => {
    if (!token) return;
    const commentText = (commentDrafts[postId] || "").trim();
    if (action === "comment" && !commentText) {
      toast.error("Write a comment first.");
      return;
    }

    setSubmittingId(`${postId}:${action}`);
    try {
      const res = await submitPublicApprovalAction(token, {
        postId,
        action,
        authorName: reviewerName.trim() || portal?.clientName || "Client Reviewer",
        authorRole: "client",
        comment: commentText || undefined,
      });
      setPortal(res.portal);
      if (commentText) {
        setCommentDrafts((prev) => ({ ...prev, [postId]: "" }));
      }
      toast.success(
        action === "approve"
          ? "Post approved!"
          : action === "request_changes"
          ? "Edit request sent to the team."
          : "Comment posted."
      );
    } catch (err) {
      toast.error((err as Error).message || "Could not submit action.");
    } finally {
      setSubmittingId(null);
    }
  };

  const renderPlatformIcon = (platform: string) => {
    switch (platform) {
      case "linkedin":
        return <LinkedInIcon size={18} />;
      case "x":
        return <XIcon size={18} />;
      case "instagram":
        return <InstagramIcon size={18} />;
      case "youtube":
        return <YouTubeIcon size={18} />;
      case "pinterest":
        return <PinterestIcon size={18} />;
      case "reddit":
        return <RedditIcon size={18} />;
      default:
        return <Sparkles className="w-4 h-4 text-[#5A54F9]" />;
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Minimal Client Header */}
      <header className="border-b border-border bg-card">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#5A54F9] text-white flex items-center justify-center font-bold text-sm">
              B
            </div>
            <div>
              <div className="text-sm font-bold text-foreground">BrandPilot Client Review</div>
              <div className="text-[11px] text-muted-foreground">
                No account required · Updates sync live with the team
              </div>
            </div>
          </div>

          {portal && (
            <div className="flex items-center gap-2">
              <label className="text-xs text-muted-foreground whitespace-nowrap">Your Name:</label>
              <input
                type="text"
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                placeholder="Reviewer name"
                className="px-3 py-1.5 rounded-lg bg-background border border-border text-xs font-medium w-44"
              />
            </div>
          )}
        </div>
      </header>

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 py-8 space-y-6">
        {loading ? (
          <div className="py-20 flex items-center justify-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Loading client approval batch...</span>
          </div>
        ) : error || !portal ? (
          <div className="bg-card border border-border rounded-2xl p-10 text-center space-y-3">
            <h1 className="font-heading text-lg font-bold text-foreground">
              Approval Portal Unavailable
            </h1>
            <p className="text-xs text-muted-foreground">{error}</p>
            <Link
              to="/"
              className="inline-block px-4 py-2 rounded-xl bg-[#5A54F9] text-white text-xs font-semibold"
            >
              Return Home
            </Link>
          </div>
        ) : (
          <>
            {/* Batch Summary */}
            <div className="bg-card border border-border rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs text-muted-foreground">
                  Prepared for <span className="font-semibold text-foreground">{portal.clientName}</span>
                </div>
                <h1 className="font-heading text-xl sm:text-2xl font-bold text-foreground mt-0.5">
                  {portal.title}
                </h1>
              </div>

              <div className="text-xs text-muted-foreground tabular-nums shrink-0">
                <span className="font-semibold text-foreground">
                  {portal.posts.filter((p) => p.reviewStatus === "approved").length}/{portal.posts.length}
                </span>{" "}
                approved
              </div>
            </div>

            {/* Posts Queue */}
            <div className="space-y-5">
              {portal.posts.map((post, idx) => {
                const postComments = portal.comments.filter((c) => c.postId === post.id);
                return (
                  <article
                    key={post.id}
                    className="bg-card border border-border rounded-2xl p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        {renderPlatformIcon(post.platform)}
                        <div>
                          <div className="text-sm font-bold text-foreground">
                            {idx + 1}. {post.title}
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-muted-foreground capitalize mt-0.5">
                            <span>{post.platform}</span>
                            {post.scheduledDate && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-1">
                                  <Calendar className="w-3 h-3" />
                                  {new Date(post.scheduledDate).toLocaleDateString()}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="text-xs font-semibold shrink-0">
                        {post.reviewStatus === "approved" ? (
                          <span className="text-emerald-600 dark:text-emerald-400">Approved</span>
                        ) : post.reviewStatus === "changes_requested" ? (
                          <span className="text-amber-600 dark:text-amber-400">Changes Requested</span>
                        ) : (
                          <span className="text-muted-foreground">Pending Your Review</span>
                        )}
                      </div>
                    </div>

                    <div className="rounded-xl bg-secondary/30 border border-border/70 p-4 text-xs sm:text-sm text-foreground/90 leading-relaxed whitespace-pre-line">
                      {post.content}
                    </div>

                    {portal.allowApprove && (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={submittingId !== null}
                          onClick={() => handleAction(post.id, "approve")}
                          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                            post.reviewStatus === "approved"
                              ? "bg-emerald-600 text-white"
                              : "bg-emerald-600/10 hover:bg-emerald-600 hover:text-white text-emerald-700 dark:text-emerald-300 border border-emerald-600/30"
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{post.reviewStatus === "approved" ? "Approved" : "Approve Post"}</span>
                        </button>

                        <button
                          type="button"
                          disabled={submittingId !== null}
                          onClick={() => handleAction(post.id, "request_changes")}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border hover:bg-muted text-xs font-semibold text-foreground transition-colors cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5 text-amber-500" />
                          <span>Request Edits</span>
                        </button>
                      </div>
                    )}

                    {/* Inline Comments */}
                    {portal.allowComments && (
                      <div className="pt-3 border-t border-border/60 space-y-3">
                        {postComments.length > 0 && (
                          <div className="space-y-2">
                            {postComments.map((cmt) => (
                              <div key={cmt.id} className="text-xs bg-secondary/35 rounded-xl px-3.5 py-2.5">
                                <div className="flex items-center justify-between text-[11px] text-muted-foreground mb-0.5">
                                  <span className="font-semibold text-foreground">{cmt.authorName}</span>
                                  <span>{new Date(cmt.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                                </div>
                                <p className="text-foreground/90">{cmt.text}</p>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="flex items-center gap-2">
                          <div className="relative flex-1">
                            <MessageSquare className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              value={commentDrafts[post.id] || ""}
                              onChange={(e) =>
                                setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  handleAction(post.id, "comment");
                                }
                              }}
                              placeholder="Leave an inline comment for the team..."
                              className="w-full pl-8 pr-3 py-2 rounded-xl bg-background border border-border text-xs"
                            />
                          </div>
                          <button
                            type="button"
                            disabled={submittingId !== null}
                            onClick={() => handleAction(post.id, "comment")}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-foreground text-background text-xs font-semibold shrink-0 cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Post</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </>
        )}
      </main>
    </div>
  );
};

export default ClientApprovalPortal;
