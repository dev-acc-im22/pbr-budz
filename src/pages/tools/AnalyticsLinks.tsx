import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { toast } from "sonner";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import {
  Plus,
  Copy,
  ExternalLink,
  Trash2,
  MousePointerClick,
  TrendingUp,
  ArrowRight,
  ArrowLeft,
  Loader2,
  Check,
  X,
} from "lucide-react";
import {
  AnalyticsOverviewResponse,
  BestTimesResponse,
  SocialPlatform,
  TrackedLink,
  createTrackedLink,
  deleteTrackedLink,
  fetchAnalyticsOverview,
  fetchBestTimes,
  fetchTrackedLinks,
  getShortLinkUrl,
  recordLinkConversion,
  simulateLinkClick,
  subscribeToGrowthEvents,
} from "@/services/growthService";

type AnalyticsTab = "overview" | "links" | "heatmap";

const AnalyticsLinks: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AnalyticsTab>("overview");
  const [overview, setOverview] = useState<AnalyticsOverviewResponse | null>(null);
  const [links, setLinks] = useState<TrackedLink[]>([]);
  const [heatmap, setHeatmap] = useState<BestTimesResponse | null>(null);
  const [heatmapPlatform, setHeatmapPlatform] = useState<SocialPlatform | "all">("all");
  const [loading, setLoading] = useState(true);

  // 2-Step Create Tracked Link Wizard
  const [showLinkWizard, setShowLinkWizard] = useState(false);
  const [linkStep, setLinkStep] = useState<1 | 2>(1);
  const [linkTitle, setLinkTitle] = useState("");
  const [destinationUrl, setDestinationUrl] = useState("https://brandpilot.ai/pricing");
  const [linkPlatform, setLinkPlatform] = useState<SocialPlatform | "all">("linkedin");
  const [utmCampaign, setUtmCampaign] = useState("q4_growth");
  const [utmContent, setUtmContent] = useState("first_comment");
  const [isCreatingLink, setIsCreatingLink] = useState(false);

  const loadAnalytics = async (platformChoice: SocialPlatform | "all" = heatmapPlatform) => {
    try {
      const [ovRes, lnkRes, bestRes] = await Promise.all([
        fetchAnalyticsOverview(),
        fetchTrackedLinks(),
        fetchBestTimes(platformChoice === "all" ? undefined : [platformChoice]),
      ]);
      setOverview(ovRes);
      setLinks(lnkRes.links);
      setHeatmap(bestRes);
    } catch (err) {
      console.error("Failed to load analytics:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics(heatmapPlatform);
    const unsub = subscribeToGrowthEvents((evt) => {
      if (evt.type === "link_clicked" || evt.type === "analytics_updated" || evt.type === "automations_updated") {
        loadAnalytics(heatmapPlatform);
      }
    });
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [heatmapPlatform]);

  const resetLinkWizard = () => {
    setLinkStep(1);
    setLinkTitle("");
    setDestinationUrl("https://brandpilot.ai/pricing");
    setLinkPlatform("linkedin");
    setUtmCampaign("q4_growth");
    setUtmContent("first_comment");
    setShowLinkWizard(false);
  };

  const handleCreateLink = async () => {
    if (!destinationUrl.trim()) {
      toast.error("Enter a valid https:// destination URL.");
      return;
    }
    setIsCreatingLink(true);
    try {
      const res = await createTrackedLink({
        title: linkTitle.trim() || `${linkPlatform.toUpperCase()} Campaign Link`,
        destinationUrl: destinationUrl.trim(),
        platform: linkPlatform,
        utmSource: linkPlatform === "all" ? "social" : linkPlatform,
        utmMedium: "social",
        utmCampaign: utmCampaign.trim() || "organic",
        utmContent: utmContent.trim() || undefined,
      });
      setLinks(res.links);
      toast.success(`Created short link /r/${res.link.code}`);
      resetLinkWizard();
      loadAnalytics();
    } catch (err) {
      toast.error((err as Error).message || "Could not create link.");
    } finally {
      setIsCreatingLink(false);
    }
  };

  const handleCopyShortUrl = async (code: string) => {
    try {
      await navigator.clipboard.writeText(getShortLinkUrl(code));
      toast.success("Tracked short URL copied.");
    } catch {
      toast.error("Failed to copy URL.");
    }
  };

  const handleCopyFullUtmUrl = async (fullUrl: string) => {
    try {
      await navigator.clipboard.writeText(fullUrl);
      toast.success("Full UTM URL copied.");
    } catch {
      toast.error("Failed to copy UTM URL.");
    }
  };

  const handleSimulateClick = async (code: string) => {
    try {
      await simulateLinkClick(code);
      toast.success(`Logged live click on /r/${code}`);
      loadAnalytics();
    } catch {
      toast.error("Failed to record click.");
    }
  };

  const handleRecordConversion = async (code: string) => {
    try {
      await recordLinkConversion(code);
      toast.success("Recorded signup / conversion for this link.");
      loadAnalytics();
    } catch {
      toast.error("Failed to record conversion.");
    }
  };

  const handleDeleteLink = async (id: string) => {
    try {
      const res = await deleteTrackedLink(id);
      setLinks(res.links);
      toast.success("Deleted tracked link.");
      loadAnalytics();
    } catch {
      toast.error("Failed to delete link.");
    }
  };

  const getHeatmapCellColor = (score: number) => {
    if (score >= 60) return "bg-emerald-600 text-white";
    if (score >= 45) return "bg-emerald-500/75 text-white";
    if (score >= 32) return "bg-emerald-500/35 text-foreground";
    return "bg-secondary text-muted-foreground";
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />

      <main className="flex-1 pt-24 pb-16 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto w-full space-y-6">
        {/* Clean Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
              <Link to="/apps" className="hover:text-foreground transition-colors">
                Apps
              </Link>
              <span aria-hidden="true">/</span>
              <span className="text-foreground font-medium">Analytics &amp; Attribution</span>
            </div>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Real-Time Analytics &amp; UTM Attribution
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Track live short-link clicks, conversions, and dynamic audience peak times computed from your own channels.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowLinkWizard(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#5A54F9] hover:bg-[#4943E6] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>New UTM Short Link</span>
          </button>
        </div>

        {/* 3-Tab Switcher */}
        <div className="flex items-center gap-2 border-b border-border/80 overflow-x-auto">
          {(
            [
              { id: "overview", label: "Live Attribution Overview" },
              { id: "links", label: `UTM Short Links (${links.length})` },
              { id: "heatmap", label: "Dynamic Best-Time Heatmap" },
            ] as Array<{ id: AnalyticsTab; label: string }>
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-4 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === t.id
                  ? "border-[#5A54F9] text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loading || !overview ? (
          <div className="py-16 flex items-center justify-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Computing live link telemetry...</span>
          </div>
        ) : activeTab === "overview" ? (
          <div className="space-y-6">
            {/* Clean KPI Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: "Total Tracked Clicks", value: overview.summary.totalClicks.toLocaleString() },
                { label: "Attributed Signups", value: overview.summary.totalConversions.toLocaleString() },
                { label: "Conversion Rate", value: `${overview.summary.conversionRate}%` },
                { label: "Auto-DMs Triggered", value: overview.summary.totalAutoDms.toLocaleString() },
              ].map((kpi) => (
                <div key={kpi.label} className="bg-card border border-border rounded-2xl p-5">
                  <div className="text-xs text-muted-foreground">{kpi.label}</div>
                  <div className="font-heading text-2xl sm:text-3xl font-bold text-foreground mt-1 tabular-nums">
                    {kpi.value}
                  </div>
                </div>
              ))}
            </div>

            {/* Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="bg-card border border-border rounded-2xl p-5 space-y-3">
                <div>
                  <h2 className="text-sm font-bold text-foreground">Weekly Click Velocity</h2>
                  <p className="text-xs text-muted-foreground">
                    Live redirect clicks captured across `/r/:code` links
                  </p>
                </div>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={overview.dailySeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-border/50" />
                      <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Area
                        type="monotone"
                        dataKey="clicks"
                        stroke="#5A54F9"
                        fill="#5A54F9"
                        fillOpacity={0.16}
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-card border border-border rounded-2xl p-5 space-y-3">
                <div>
                  <h2 className="text-sm font-bold text-foreground">Clicks &amp; Signups by Network</h2>
                  <p className="text-xs text-muted-foreground">
                    Which social platform drives measurable conversions
                  </p>
                </div>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overview.platformBreakdown}>
                      <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-border/50" />
                      <XAxis dataKey="platform" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="clicks" fill="#5A54F9" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="conversions" fill="#10B981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Live Click Activity Feed */}
            <div className="bg-card border border-border rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-foreground">Recent Live Click Events</h2>
                <span className="text-xs text-muted-foreground">
                  Open any `/r/:code` link to watch this stream update immediately
                </span>
              </div>
              <div className="divide-y divide-border/60">
                {overview.recentClicks.length === 0 ? (
                  <div className="py-8 text-center text-xs text-muted-foreground">
                    No link clicks logged yet. Create or test a short link in the UTM Short Links tab to see live telemetry.
                  </div>
                ) : (
                  overview.recentClicks.slice(0, 6).map((evt) => (
                    <div key={evt.id} className="py-2.5 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2.5">
                        <MousePointerClick className="w-3.5 h-3.5 text-[#5A54F9]" />
                        <span className="font-mono font-semibold text-foreground">/r/{evt.code}</span>
                        <span className="text-muted-foreground capitalize">
                          · {evt.platform} · {evt.device}
                        </span>
                      </div>
                      <span className="text-muted-foreground tabular-nums">
                        {new Date(evt.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        ) : activeTab === "links" ? (
          /* TAB 2: UTM SHORT LINKS */
          <div className="bg-card border border-border rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-foreground">Tracked UTM Short Links</h2>
                <p className="text-xs text-muted-foreground">
                  Every click through `/r/:code` logs device, timestamp, and platform to calibrate your Best-Time Heatmap.
                </p>
              </div>
            </div>

            <div className="divide-y divide-border/60">
              {links.length === 0 ? (
                <div className="p-10 text-center space-y-3">
                  <p className="text-sm font-semibold text-foreground">No tracked UTM short links yet</p>
                  <p className="text-xs text-muted-foreground">
                    Create your first tracked `/r/:code` short link to measure clicks, signups, and audience peak times.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowLinkWizard(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5A54F9] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>New UTM Short Link</span>
                  </button>
                </div>
              ) : (
                links.map((link) => (
                  <div
                    key={link.id}
                    className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-foreground">{link.title}</span>
                        <span className="text-xs font-mono text-[#5A54F9]">/r/{link.code}</span>
                      </div>
                      <div className="text-xs text-muted-foreground truncate">
                        {link.fullUtmUrl}
                      </div>
                      <div className="text-xs text-muted-foreground tabular-nums pt-0.5">
                        Platform: <span className="capitalize text-foreground">{link.platform}</span> ·{" "}
                        <span className="font-semibold text-foreground">{link.clicks}</span> clicks ·{" "}
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                          {link.conversions}
                        </span>{" "}
                        signups
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      <button
                        type="button"
                        onClick={() => handleCopyShortUrl(link.code)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary hover:bg-muted text-xs font-semibold text-foreground cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Short</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopyFullUtmUrl(link.fullUtmUrl)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border hover:bg-muted text-xs font-semibold text-foreground cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy UTM</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSimulateClick(link.code)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border hover:bg-muted text-xs font-semibold text-foreground cursor-pointer"
                      >
                        <MousePointerClick className="w-3.5 h-3.5 text-[#5A54F9]" />
                        <span>Simulate Click</span>
                      </button>
                      <a
                        href={`/r/${link.code}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border hover:bg-muted text-xs font-semibold text-foreground"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Open</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => handleRecordConversion(link.code)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600/10 hover:bg-emerald-600 hover:text-white text-emerald-700 dark:text-emerald-300 border border-emerald-600/25 text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <TrendingUp className="w-3.5 h-3.5" />
                        <span>+1 Signup</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteLink(link.id)}
                        aria-label={`Delete ${link.title}`}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-muted cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          /* TAB 3: DYNAMIC BEST-TIME HEATMAP */
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-foreground">
                  Personalized Audience Engagement Heatmap
                </h2>
                <p className="text-xs text-muted-foreground">
                  Computed from {heatmap?.totalSignals || 0} tracked link clicks. Schedule Page Step 3 automatically uses these top slots.
                </p>
              </div>
              <select
                value={heatmapPlatform}
                onChange={(e) => setHeatmapPlatform(e.target.value as SocialPlatform | "all")}
                className="px-3.5 py-2 rounded-xl bg-card border border-border text-xs font-semibold self-start sm:self-auto"
              >
                <option value="all">All Channels Combined</option>
                <option value="linkedin">LinkedIn</option>
                <option value="x">X (Twitter)</option>
                <option value="instagram">Instagram</option>
                <option value="youtube">YouTube</option>
                <option value="pinterest">Pinterest</option>
                <option value="reddit">Reddit</option>
              </select>
            </div>

            {heatmap && (
              <>
                {/* Top Recommended Upcoming Slots */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {heatmap.recommendedSlots.map((slot) => (
                    <div key={slot.time} className="bg-card border border-border rounded-2xl p-4 space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-foreground">{slot.title}</span>
                        <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {slot.score}% fit
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-[#5A54F9]">{slot.timeLabel}</div>
                      <div className="text-[11px] text-muted-foreground">{slot.targetNote}</div>
                    </div>
                  ))}
                </div>

                {/* 7-Day x 6-Window Heatmap Grid */}
                <div className="bg-card border border-border rounded-2xl p-5 overflow-x-auto">
                  <table className="w-full text-xs border-separate border-spacing-1.5">
                    <thead>
                      <tr>
                        <th className="text-left text-muted-foreground font-medium pb-2">Day</th>
                        {heatmap.matrix[0]?.cells.map((c) => (
                          <th key={c.time} className="text-center text-muted-foreground font-medium pb-2">
                            {c.timeLabel}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {heatmap.matrix.map((row) => (
                        <tr key={row.dayIndex}>
                          <td className="font-semibold text-foreground pr-2">{row.dayName}</td>
                          {row.cells.map((cell) => (
                            <td key={cell.time}>
                              <div
                                title={`${row.dayName} ${cell.timeLabel}: ${cell.score}% engagement score (${cell.clicks} clicks)`}
                                className={`h-9 rounded-lg flex items-center justify-center font-mono text-[11px] font-semibold tabular-nums ${getHeatmapCellColor(
                                  cell.score
                                )}`}
                              >
                                {cell.score}%
                              </div>
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}
      </main>

      {/* 2-STEP CREATE UTM SHORT LINK WIZARD */}
      {showLinkWizard && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-5">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <div className="text-[11px] font-semibold text-muted-foreground tabular-nums">
                  Step {linkStep} of 2
                </div>
                <h2 className="font-heading text-lg font-bold text-foreground">
                  {linkStep === 1 ? "Destination & Channel" : "UTM Attribution Tags"}
                </h2>
              </div>
              <button
                type="button"
                onClick={resetLinkWizard}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {linkStep === 1 ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">Link Label</label>
                  <input
                    type="text"
                    value={linkTitle}
                    onChange={(e) => setLinkTitle(e.target.value)}
                    placeholder="e.g. Q4 Pricing Launch CTA"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Destination URL
                  </label>
                  <input
                    type="url"
                    value={destinationUrl}
                    onChange={(e) => setDestinationUrl(e.target.value)}
                    placeholder="https://yourdomain.com/signup"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Primary Social Platform
                  </label>
                  <select
                    value={linkPlatform}
                    onChange={(e) => setLinkPlatform(e.target.value as SocialPlatform | "all")}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-sm"
                  >
                    <option value="linkedin">LinkedIn</option>
                    <option value="x">X (Twitter)</option>
                    <option value="instagram">Instagram</option>
                    <option value="youtube">YouTube</option>
                    <option value="pinterest">Pinterest</option>
                    <option value="reddit">Reddit</option>
                    <option value="all">Multi-Channel</option>
                  </select>
                </div>
                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setLinkStep(2)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5A54F9] text-white text-xs font-semibold cursor-pointer"
                  >
                    <span>Next: UTM Tags</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    utm_campaign
                  </label>
                  <input
                    type="text"
                    value={utmCampaign}
                    onChange={(e) => setUtmCampaign(e.target.value)}
                    placeholder="q4_launch"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    utm_content (placement)
                  </label>
                  <input
                    type="text"
                    value={utmContent}
                    onChange={(e) => setUtmContent(e.target.value)}
                    placeholder="first_comment or auto_dm"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-sm"
                  />
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setLinkStep(1)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    disabled={isCreatingLink}
                    onClick={handleCreateLink}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#5A54F9] text-white text-xs font-semibold cursor-pointer"
                  >
                    {isCreatingLink ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                    <span>Generate Short Link</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
};

export default AnalyticsLinks;
