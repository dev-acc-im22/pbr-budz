import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { toast } from "sonner";
import {
  Send,
  Sparkles,
  Plus,
  Zap,
  Trash2,
  Loader2,
  ArrowRight,
  ArrowLeft,
  Check,
  Power,
  X,
  MessageSquare,
  Search,
  CheckCircle2,
  RotateCcw,
  Webhook,
  Copy,
  ShieldCheck,
} from "lucide-react";
import {
  AutoDmLog,
  AutoDmRule,
  InboxThread,
  SocialPlatform,
  TrackedLink,
  WebhooksConfigResponse,
  createAutoDmRule,
  deleteAutoDmRule,
  draftAiInboxReply,
  fetchInboxState,
  fetchTrackedLinks,
  fetchWebhooksConfig,
  sendInboxReply,
  simulateInboundInteraction,
  subscribeToGrowthEvents,
  toggleAutoDmRule,
  updateInboxThreadStatus,
} from "@/services/growthService";

type InboxTab = "inbox" | "automations";
type ThreadFilter = "all" | "unread" | "auto_replied" | "replied" | "resolved";

const UnifiedInbox: React.FC = () => {
  const [activeTab, setActiveTab] = useState<InboxTab>("inbox");
  const [threads, setThreads] = useState<InboxThread[]>([]);
  const [rules, setRules] = useState<AutoDmRule[]>([]);
  const [logs, setLogs] = useState<AutoDmLog[]>([]);
  const [links, setLinks] = useState<TrackedLink[]>([]);
  const [selectedThreadId, setSelectedThreadId] = useState<string>("");
  const [filterStatus, setFilterStatus] = useState<ThreadFilter>("all");
  const [platformFilter, setPlatformFilter] = useState<"all" | Exclude<SocialPlatform, "pinterest">>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [draftsByThread, setDraftsByThread] = useState<Record<string, string>>({});
  const [isDraftingAi, setIsDraftingAi] = useState(false);
  const [isSendingReply, setIsSendingReply] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [loading, setLoading] = useState(true);

  // Test Inbound Interaction Modal (shows real-time Auto-DM firing)
  const [showTestInbound, setShowTestInbound] = useState(false);
  const [testPlatform, setTestPlatform] = useState<Exclude<SocialPlatform, "pinterest">>("linkedin");
  const [testInteractionType, setTestInteractionType] = useState<"comment" | "dm" | "mention">("comment");
  const [testSender, setTestSender] = useState("Taylor Brooks");
  const [testHandle, setTestHandle] = useState("@taylor_growth");
  const [testContent, setTestContent] = useState("Awesome post! Please send me the GUIDE!");
  const [isSimulating, setIsSimulating] = useState(false);

  // 3-Step Auto-DM Rule Wizard
  const [showRuleWizard, setShowRuleWizard] = useState(false);
  const [ruleStep, setRuleStep] = useState<1 | 2 | 3>(1);
  const [ruleName, setRuleName] = useState("");
  const [rulePlatform, setRulePlatform] = useState<"all" | Exclude<SocialPlatform, "pinterest">>("all");
  const [ruleKeyword, setRuleKeyword] = useState("CHECKLIST");
  const [ruleMatchType, setRuleMatchType] = useState<"contains" | "exact">("contains");
  const [ruleTemplate, setRuleTemplate] = useState(
    "Hey {{name}}! Thanks for reaching out — here is the resource link: {{link}}"
  );
  const [ruleShortCode, setRuleShortCode] = useState("bp_guide");
  const [isSavingRule, setIsSavingRule] = useState(false);

  const [showWebhookModal, setShowWebhookModal] = useState(false);
  const [webhooksConfig, setWebhooksConfig] = useState<WebhooksConfigResponse | null>(null);
  const [copiedWebhookKey, setCopiedWebhookKey] = useState<string | null>(null);

  const loadData = async () => {
    try {
      const [inboxRes, linksRes, webhookRes] = await Promise.all([
        fetchInboxState(),
        fetchTrackedLinks(),
        fetchWebhooksConfig().catch(() => null),
      ]);
      setThreads(inboxRes.threads);
      setRules(inboxRes.rules);
      setLogs(inboxRes.logs);
      setLinks(linksRes.links);
      if (webhookRes) setWebhooksConfig(webhookRes);
      setSelectedThreadId((prev) => prev || inboxRes.threads[0]?.id || "");
    } catch (err) {
      console.error("Failed to load unified inbox:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const unsub = subscribeToGrowthEvents((evt) => {
      if (
        evt.type === "inbox_updated" ||
        evt.type === "automations_updated" ||
        evt.type === "webhook_received"
      ) {
        loadData();
      }
    });
    return () => unsub();
  }, []);

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return threads.filter((t) => {
      if (filterStatus !== "all" && t.status !== filterStatus) return false;
      if (platformFilter !== "all" && t.platform !== platformFilter) return false;
      if (q) {
        const hay = `${t.senderName} ${t.senderHandle} ${t.content} ${t.postTitle || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [threads, filterStatus, platformFilter, searchQuery]);

  const activeThread = useMemo(
    () => threads.find((t) => t.id === selectedThreadId) || filteredThreads[0] || null,
    [threads, selectedThreadId, filteredThreads]
  );

  const replyText = activeThread ? draftsByThread[activeThread.id] || "" : "";
  const setReplyTextForActive = (val: string) => {
    if (!activeThread) return;
    setDraftsByThread((prev) => ({ ...prev, [activeThread.id]: val }));
  };

  const handleDraftAiReply = async () => {
    if (!activeThread) return;
    setIsDraftingAi(true);
    try {
      const res = await draftAiInboxReply(activeThread.id);
      setReplyTextForActive(res.reply);
      toast.success("AI reply drafted using your active Brand Voice DNA.");
    } catch {
      toast.error("Could not generate AI reply.");
    } finally {
      setIsDraftingAi(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !replyText.trim()) return;
    setIsSendingReply(true);
    try {
      await sendInboxReply(activeThread.id, replyText.trim());
      setReplyTextForActive("");
      toast.success("Reply sent.");
      loadData();
    } catch {
      toast.error("Failed to send reply.");
    } finally {
      setIsSendingReply(false);
    }
  };

  const handleCopyWebhookUrl = async (url: string, key: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedWebhookKey(key);
      toast.success("Webhook endpoint copied.");
      setTimeout(() => setCopiedWebhookKey(null), 1800);
    } catch {
      toast.error("Copy failed.");
    }
  };

  const handleToggleResolve = async () => {
    if (!activeThread) return;
    setIsUpdatingStatus(true);
    try {
      const nextStatus: InboxThread["status"] =
        activeThread.status === "resolved" ? (activeThread.replies.length > 0 ? "replied" : "unread") : "resolved";
      await updateInboxThreadStatus(activeThread.id, nextStatus);
      toast.success(nextStatus === "resolved" ? "Marked conversation resolved." : "Reopened conversation.");
      loadData();
    } catch {
      toast.error("Failed to update conversation status.");
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleSimulateInbound = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testContent.trim()) return;
    setIsSimulating(true);
    try {
      const res = await simulateInboundInteraction({
        platform: testPlatform,
        senderName: testSender.trim() || "Reader",
        senderHandle: testHandle.trim() || "@reader",
        interactionType: testInteractionType,
        content: testContent.trim(),
        postTitle: "Live Engagement Stream",
      });
      setSelectedThreadId(res.thread.id);
      setShowTestInbound(false);
      if (res.triggeredRule) {
        toast.success(`Incoming ${testInteractionType} matched "${res.triggeredRule.keyword}" — Auto-DM dispatched!`);
      } else {
        toast.success(`Incoming ${testInteractionType} added to Unified Inbox.`);
      }
      loadData();
    } catch (err) {
      toast.error((err as Error).message || "Failed to simulate incoming message.");
    } finally {
      setIsSimulating(false);
    }
  };

  const resetRuleWizard = () => {
    setRuleStep(1);
    setRuleName("");
    setRulePlatform("all");
    setRuleKeyword("CHECKLIST");
    setRuleMatchType("contains");
    setRuleTemplate("Hey {{name}}! Thanks for reaching out — here is the resource link: {{link}}");
    setRuleShortCode(links[0]?.code || "bp_guide");
    setShowRuleWizard(false);
  };

  const handleCreateRule = async () => {
    if (!ruleKeyword.trim() || !ruleTemplate.trim()) {
      toast.error("Keyword and DM template are required.");
      return;
    }
    setIsSavingRule(true);
    try {
      const res = await createAutoDmRule({
        name: ruleName.trim() || `${ruleKeyword.toUpperCase()} Auto-DM`,
        platform: rulePlatform,
        keyword: ruleKeyword.trim(),
        matchType: ruleMatchType,
        dmTemplate: ruleTemplate.trim(),
        shortLinkCode: ruleShortCode || undefined,
      });
      setRules(res.rules);
      toast.success(`Activated "${res.rule.name}" trigger.`);
      resetRuleWizard();
    } catch (err) {
      toast.error((err as Error).message || "Failed to create rule.");
    } finally {
      setIsSavingRule(false);
    }
  };

  const handleToggleRule = async (id: string) => {
    try {
      const res = await toggleAutoDmRule(id);
      setRules(res.rules);
    } catch {
      toast.error("Could not toggle rule.");
    }
  };

  const handleDeleteRule = async (id: string) => {
    try {
      const res = await deleteAutoDmRule(id);
      setRules(res.rules);
      toast.success("Deleted Auto-DM rule.");
    } catch {
      toast.error("Could not delete rule.");
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />

      <main className="flex-1 pt-24 pb-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto w-full space-y-6">
        {/* Clean Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
              <Link to="/apps" className="hover:text-foreground transition-colors">
                Apps
              </Link>
              <span aria-hidden="true">/</span>
              <span className="text-foreground font-medium">Unified Inbox &amp; Auto-DM</span>
            </div>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Unified Social Inbox &amp; Auto-DM Triggers
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Reply to comments and DMs across networks in your brand voice, and automate instant keyword DMs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                void fetchWebhooksConfig()
                  .then((cfg) => setWebhooksConfig(cfg))
                  .catch(() => null);
                setShowWebhookModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-border bg-card hover:bg-muted text-xs font-semibold text-foreground whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Webhook className="w-3.5 h-3.5 text-[#5A54F9]" />
              <span>Webhooks &amp; Live Setup</span>
            </button>
            <button
              type="button"
              onClick={() => setShowTestInbound(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-border bg-card hover:bg-muted text-xs font-semibold text-foreground whitespace-nowrap shrink-0 cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Test Incoming Comment</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("automations");
                setShowRuleWizard(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#5A54F9] hover:bg-[#4943E6] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New Auto-DM Rule</span>
            </button>
          </div>
        </div>

        {/* Clean 2-Tab Navigation */}
        <div className="flex items-center gap-2 border-b border-border/80">
          <button
            type="button"
            onClick={() => setActiveTab("inbox")}
            className={`px-4 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === "inbox"
                ? "border-[#5A54F9] text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Social Inbox ({threads.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("automations")}
            className={`px-4 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === "automations"
                ? "border-[#5A54F9] text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Auto-DM Triggers ({rules.length})
          </button>
        </div>

        {loading ? (
          <div className="py-16 flex items-center justify-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Loading inbox and automation rules...</span>
          </div>
        ) : activeTab === "inbox" ? (
          <div className="space-y-4">
            {/* Status Filter, Platform Filter & Search */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
                {(
                  [
                    { id: "all", label: "All Messages" },
                    { id: "unread", label: "Needs Reply" },
                    { id: "auto_replied", label: "Auto-DM Sent" },
                    { id: "replied", label: "Replied" },
                    { id: "resolved", label: "Resolved" },
                  ] as Array<{ id: ThreadFilter; label: string }>
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilterStatus(f.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                      filterStatus === f.id
                        ? "bg-foreground text-background"
                        : "bg-card border border-border text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <div className="relative flex-1 sm:w-52">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search sender or text..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-card border border-border text-xs"
                  />
                </div>
                <select
                  value={platformFilter}
                  onChange={(e) =>
                    setPlatformFilter(e.target.value as "all" | Exclude<SocialPlatform, "pinterest">)
                  }
                  className="px-3 py-1.5 rounded-xl bg-card border border-border text-xs font-semibold cursor-pointer"
                >
                  <option value="all">All Channels</option>
                  <option value="linkedin">LinkedIn</option>
                  <option value="x">X (Twitter)</option>
                  <option value="instagram">Instagram</option>
                  <option value="youtube">YouTube</option>
                  <option value="reddit">Reddit</option>
                </select>
              </div>
            </div>

            {/* Clean Split Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left Thread List */}
              <div className="lg:col-span-5 bg-card border border-border rounded-2xl overflow-hidden divide-y divide-border/60">
                {filteredThreads.length === 0 ? (
                  <div className="p-8 text-center text-xs text-muted-foreground">
                    No interactions match this filter.
                  </div>
                ) : (
                  filteredThreads.map((thread) => {
                    const isSelected = activeThread?.id === thread.id;
                    return (
                      <button
                        key={thread.id}
                        type="button"
                        onClick={() => setSelectedThreadId(thread.id)}
                        className={`w-full p-4 text-left transition-colors cursor-pointer ${
                          isSelected ? "bg-[#5A54F9]/8" : "hover:bg-muted/40"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-foreground truncate">
                            {thread.senderName}
                          </span>
                          <span className="text-[11px] text-muted-foreground capitalize shrink-0">
                            {thread.platform} · {thread.interactionType}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                          {thread.content}
                        </p>
                        <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] font-medium">
                          <span>
                            {thread.status === "resolved" ? (
                              <span className="text-emerald-600 dark:text-emerald-400">Resolved</span>
                            ) : thread.status === "auto_replied" ? (
                              <span className="text-emerald-600 dark:text-emerald-400">
                                Auto-DM Triggered ({thread.triggeredRuleName})
                              </span>
                            ) : thread.status === "replied" ? (
                              <span className="text-muted-foreground">Replied</span>
                            ) : (
                              <span className="text-[#5A54F9]">Needs reply</span>
                            )}
                          </span>
                          {thread.source === "webhook" && (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#5A54F9]/10 text-[#5A54F9]">
                              Webhook
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Right Thread Detail & AI Reply */}
              <div className="lg:col-span-7 bg-card border border-border rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5">
                {!activeThread ? (
                  <div className="py-16 text-center text-xs text-muted-foreground">
                    Select a conversation on the left to respond.
                  </div>
                ) : (
                  <>
                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-3 border-b border-border/60 pb-3">
                        <div>
                          <h2 className="font-heading text-base font-bold text-foreground">
                            {activeThread.senderName}{" "}
                            <span className="text-xs font-normal text-muted-foreground">
                              {activeThread.senderHandle}
                            </span>
                          </h2>
                          <div className="text-xs text-muted-foreground capitalize mt-0.5">
                            {activeThread.platform} {activeThread.interactionType}
                            {activeThread.postTitle ? ` · on "${activeThread.postTitle}"` : ""}
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={isUpdatingStatus}
                          onClick={handleToggleResolve}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 cursor-pointer transition-colors ${
                            activeThread.status === "resolved"
                              ? "bg-secondary text-foreground hover:bg-muted"
                              : "bg-emerald-600/10 text-emerald-700 dark:text-emerald-300 border border-emerald-600/25 hover:bg-emerald-600 hover:text-white"
                          }`}
                        >
                          {activeThread.status === "resolved" ? (
                            <>
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Reopen</span>
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Mark Resolved</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Original Incoming Message */}
                      <div className="rounded-xl bg-secondary/40 border border-border/70 p-4 text-xs sm:text-sm text-foreground leading-relaxed">
                        {activeThread.content}
                      </div>

                      {/* Replies Thread */}
                      {activeThread.replies.length > 0 && (
                        <div className="space-y-2.5 pt-1">
                          {activeThread.replies.map((rep) => (
                            <div
                              key={rep.id}
                              className={`rounded-xl p-3.5 text-xs border ${
                                rep.sender === "auto_dm"
                                  ? "bg-emerald-500/8 border-emerald-500/25"
                                  : "bg-[#5A54F9]/8 border-[#5A54F9]/25"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 text-[11px] font-semibold mb-1">
                                <div className="flex items-center gap-2">
                                  <span className="text-foreground">{rep.senderLabel}</span>
                                  {rep.deliveryMode && (
                                    <span
                                      className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                                        rep.deliveryMode === "live_api"
                                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                          : "bg-muted text-muted-foreground"
                                      }`}
                                    >
                                      {rep.deliveryMode === "live_api" ? "Live API" : "Sandbox"}
                                    </span>
                                  )}
                                </div>
                                <span className="text-muted-foreground">
                                  {new Date(rep.sentAt).toLocaleTimeString([], {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </span>
                              </div>
                              <p className="text-foreground/90 leading-relaxed">{rep.text}</p>
                              {rep.deliveryError && (
                                <p className="text-[10px] text-amber-600 dark:text-amber-400 mt-1">
                                  {rep.deliveryError}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Reply Composer */}
                    <form onSubmit={handleSendReply} className="pt-3 border-t border-border/60 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-foreground">Respond</span>
                        <button
                          type="button"
                          disabled={isDraftingAi}
                          onClick={handleDraftAiReply}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5A54F9] hover:underline cursor-pointer disabled:opacity-60"
                        >
                          {isDraftingAi ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5" />
                          )}
                          <span>Draft AI Reply in Brand Voice</span>
                        </button>
                      </div>

                      <textarea
                        rows={3}
                        value={replyText}
                        onChange={(e) => setReplyTextForActive(e.target.value)}
                        placeholder="Write a helpful reply..."
                        className="w-full p-3 rounded-xl bg-background border border-border text-xs leading-relaxed"
                      />

                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={isSendingReply || !replyText.trim()}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5A54F9] hover:bg-[#4943E6] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                        >
                          {isSendingReply ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Send className="w-3.5 h-3.5" />
                          )}
                          <span>Send Reply</span>
                        </button>
                      </div>
                    </form>
                  </>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* TAB 2: AUTO-DM KEYWORD TRIGGERS */
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {rules.map((rule) => (
                <div
                  key={rule.id}
                  className="bg-card border border-border rounded-2xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <Zap className="w-4 h-4 text-[#5A54F9]" />
                          <h3 className="font-heading text-sm font-bold text-foreground">{rule.name}</h3>
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5 tabular-nums">
                          Keyword: <span className="font-mono font-semibold text-foreground">{rule.keyword}</span> ·{" "}
                          {rule.platform === "all" ? "All Channels" : rule.platform} ·{" "}
                          {rule.triggeredCount} sent
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteRule(rule.id)}
                        aria-label={`Delete ${rule.name}`}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-muted cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <p className="text-xs text-muted-foreground bg-secondary/40 rounded-xl p-3 leading-relaxed">
                      {rule.dmTemplate}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-border/60 flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">
                      Link: {rule.shortLinkCode ? `/r/${rule.shortLinkCode}` : "Default"}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleToggleRule(rule.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                        rule.isActive
                          ? "bg-emerald-600 text-white"
                          : "bg-secondary text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <Power className="w-3.5 h-3.5" />
                      <span>{rule.isActive ? "Active" : "Paused"}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Live Auto-DM Execution Log */}
            <div className="bg-card border border-border rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-foreground">Live Auto-DM Dispatch Log</h2>
                <span className="text-xs text-muted-foreground tabular-nums">{logs.length} dispatches</span>
              </div>
              <div className="divide-y divide-border/60">
                {logs.map((log) => (
                  <div key={log.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-foreground">{log.recipientHandle}</span>
                        <span className="text-muted-foreground">
                          matched <span className="font-mono text-foreground">{log.keywordMatched}</span> on{" "}
                          {log.platform}
                        </span>
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                            log.deliveryMode === "live_api"
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {log.deliveryMode === "live_api" ? "Live API Sent" : "Sandbox"}
                        </span>
                      </div>
                      <div className="text-[11px] text-muted-foreground truncate mt-0.5">{log.dmSent}</div>
                      {log.deliveryError && (
                        <div className="text-[10px] text-amber-600 dark:text-amber-400 mt-0.5">{log.deliveryError}</div>
                      )}
                    </div>
                    <span className="text-muted-foreground tabular-nums shrink-0">
                      {new Date(log.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* TEST INCOMING INTERACTION MODAL */}
      {showTestInbound && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSimulateInbound}
            className="bg-card border border-border rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h2 className="font-heading text-lg font-bold text-foreground">
                  Test Incoming Comment
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Include a trigger keyword like &ldquo;GUIDE&rdquo; to see Auto-DM fire in real time.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowTestInbound(false)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">Channel</label>
                <select
                  value={testPlatform}
                  onChange={(e) =>
                    setTestPlatform(e.target.value as Exclude<SocialPlatform, "pinterest">)
                  }
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs"
                >
                  <option value="linkedin">LinkedIn</option>
                  <option value="x">X (Twitter)</option>
                  <option value="instagram">Instagram</option>
                  <option value="youtube">YouTube</option>
                  <option value="reddit">Reddit</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">Interaction Type</label>
                <select
                  value={testInteractionType}
                  onChange={(e) =>
                    setTestInteractionType(e.target.value as "comment" | "dm" | "mention")
                  }
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs"
                >
                  <option value="comment">Comment</option>
                  <option value="dm">Direct Message (DM)</option>
                  <option value="mention">Mention</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">Sender Name</label>
                <input
                  type="text"
                  value={testSender}
                  onChange={(e) => setTestSender(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">Handle</label>
                <input
                  type="text"
                  value={testHandle}
                  onChange={(e) => setTestHandle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Comment Text</label>
              <textarea
                rows={3}
                value={testContent}
                onChange={(e) => setTestContent(e.target.value)}
                className="w-full p-3 rounded-xl bg-background border border-border text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowTestInbound(false)}
                className="px-4 py-2 rounded-xl text-xs font-medium text-muted-foreground cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSimulating}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5A54F9] text-white text-xs font-semibold cursor-pointer"
              >
                {isSimulating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />}
                <span>Send Inbound Event</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 3-STEP CREATE AUTO-DM RULE WIZARD */}
      {showRuleWizard && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-5">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <div className="text-[11px] font-semibold text-muted-foreground tabular-nums">
                  Step {ruleStep} of 3
                </div>
                <h2 className="font-heading text-lg font-bold text-foreground">
                  {ruleStep === 1 && "Trigger Keyword & Channel"}
                  {ruleStep === 2 && "DM Reply & Tracked Link"}
                  {ruleStep === 3 && "Confirm & Activate Rule"}
                </h2>
              </div>
              <button
                type="button"
                onClick={resetRuleWizard}
                aria-label="Close wizard"
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {ruleStep === 1 && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">Rule Name</label>
                  <input
                    type="text"
                    value={ruleName}
                    onChange={(e) => setRuleName(e.target.value)}
                    placeholder="e.g. Launch Checklist Auto-DM"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-foreground mb-1">Keyword</label>
                    <input
                      type="text"
                      value={ruleKeyword}
                      onChange={(e) => setRuleKeyword(e.target.value)}
                      placeholder="CHECKLIST"
                      className="w-full px-3.5 py-2 rounded-xl bg-background border border-border text-sm font-mono uppercase"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-foreground mb-1">Match Mode</label>
                    <select
                      value={ruleMatchType}
                      onChange={(e) => setRuleMatchType(e.target.value as "contains" | "exact")}
                      className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs"
                    >
                      <option value="contains">Contains Keyword</option>
                      <option value="exact">Exact Word</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">Channel</label>
                  <select
                    value={rulePlatform}
                    onChange={(e) =>
                      setRulePlatform(e.target.value as "all" | Exclude<SocialPlatform, "pinterest">)
                    }
                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs"
                  >
                    <option value="all">All Channels</option>
                    <option value="linkedin">LinkedIn</option>
                    <option value="x">X (Twitter)</option>
                    <option value="instagram">Instagram</option>
                    <option value="youtube">YouTube</option>
                    <option value="reddit">Reddit</option>
                  </select>
                </div>
                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setRuleStep(2)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5A54F9] text-white text-xs font-semibold cursor-pointer"
                  >
                    <span>Next: DM Template</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {ruleStep === 2 && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Attach Tracked Short Link (replaces {"{{link}}"})
                  </label>
                  <select
                    value={ruleShortCode}
                    onChange={(e) => setRuleShortCode(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs"
                  >
                    {links.map((l) => (
                      <option key={l.id} value={l.code}>
                        /r/{l.code} — {l.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    DM Message Template
                  </label>
                  <textarea
                    rows={4}
                    value={ruleTemplate}
                    onChange={(e) => setRuleTemplate(e.target.value)}
                    className="w-full p-3 rounded-xl bg-background border border-border text-xs"
                  />
                  <div className="text-[11px] text-muted-foreground mt-1">
                    Supported variables: {"{{name}}"}, {"{{link}}"}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setRuleStep(1)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs text-muted-foreground cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRuleStep(3)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5A54F9] text-white text-xs font-semibold cursor-pointer"
                  >
                    <span>Review</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {ruleStep === 3 && (
              <div className="space-y-4">
                <div className="rounded-xl bg-secondary/40 border border-border p-4 space-y-2 text-xs">
                  <div>
                    <span className="font-semibold text-foreground">When someone comments</span>{" "}
                    <span className="font-mono font-bold text-[#5A54F9]">{ruleKeyword.toUpperCase()}</span>{" "}
                    on <span className="capitalize">{rulePlatform}</span>:
                  </div>
                  <p className="text-muted-foreground italic">
                    &ldquo;{ruleTemplate.replace(/\{\{name\}\}/gi, "Alex").replace(/\{\{link\}\}/gi, `/r/${ruleShortCode || "bp_guide"}`)}&rdquo;
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setRuleStep(2)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs text-muted-foreground cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    disabled={isSavingRule}
                    onClick={handleCreateRule}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    {isSavingRule ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                    <span>Activate Auto-DM Rule</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* WEBHOOKS & LIVE SETUP MODAL */}
      {showWebhookModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl max-w-2xl w-full p-6 shadow-xl space-y-5 max-h-[88vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h2 className="font-heading text-lg font-bold text-foreground flex items-center gap-2">
                  <Webhook className="w-4 h-4 text-[#5A54F9]" />
                  Real-Time Social Webhooks &amp; Live Dispatch
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Register these endpoints in your developer portals to stream live comments, mentions, and DMs into BrandPilot.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowWebhookModal(false)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {webhooksConfig && (
              <div className="rounded-xl bg-secondary/40 border border-border p-3.5 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{webhooksConfig.verifyTokenHint}</span>
                </div>
                <span className="text-[11px] font-mono text-muted-foreground">HMAC-SHA256 Ready</span>
              </div>
            )}

            <div className="space-y-3">
              {(webhooksConfig?.endpoints || []).map((ep) => (
                <div key={ep.platform} className="rounded-xl border border-border p-4 bg-background/60 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wide text-foreground">
                      {ep.platform} Webhook Endpoint
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        ep.liveApiConnected
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {ep.liveApiConnected ? "Live Outbound API Ready" : "Sandbox Outbound Mode"}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] bg-card border border-border rounded-lg px-2.5 py-1.5">
                      <span className="text-muted-foreground shrink-0 font-semibold">Dev:</span>
                      <code className="font-mono truncate text-foreground flex-1">{ep.devUrl}</code>
                      <button
                        type="button"
                        onClick={() => void handleCopyWebhookUrl(ep.devUrl, `dev_${ep.platform}`)}
                        className="text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
                        title="Copy dev webhook URL"
                      >
                        {copiedWebhookKey === `dev_${ep.platform}` ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px] bg-card border border-border rounded-lg px-2.5 py-1.5">
                      <span className="text-muted-foreground shrink-0 font-semibold">Live:</span>
                      <code className="font-mono truncate text-foreground flex-1">{ep.sharedUrl}</code>
                      <button
                        type="button"
                        onClick={() => void handleCopyWebhookUrl(ep.sharedUrl, `shared_${ep.platform}`)}
                        className="text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
                        title="Copy live webhook URL"
                      >
                        {copiedWebhookKey === `shared_${ep.platform}` ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2 border-t border-border pt-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Recent Webhook Events
                </h3>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {webhooksConfig?.recentEvents?.length || 0} received
                </span>
              </div>
              {!webhooksConfig?.recentEvents || webhooksConfig.recentEvents.length === 0 ? (
                <p className="text-xs text-muted-foreground py-3">
                  No external webhook payloads received yet. Verified GET challenges and POST events appear here automatically.
                </p>
              ) : (
                <div className="divide-y divide-border/60 rounded-xl border border-border overflow-hidden">
                  {webhooksConfig.recentEvents.slice(0, 8).map((ev) => (
                    <div key={ev.id} className="px-3 py-2 text-xs flex items-center justify-between gap-2 bg-background/50">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-bold capitalize text-foreground">{ev.platform}</span>
                        <span className="text-muted-foreground truncate">{ev.senderHandle}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-secondary text-foreground">
                          {ev.interactionType}
                        </span>
                        {ev.triggeredAutoDm && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold">
                            Auto-DM ({ev.deliveryMode === "live_api" ? "Live" : "Sandbox"})
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-muted-foreground tabular-nums shrink-0">
                        {new Date(ev.receivedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
};

export default UnifiedInbox;
