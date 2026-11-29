import { useState, useEffect } from "react";
import {
  X,
  Play,
  CheckCircle2,
  AlertCircle,
  Clock,
  Key,
  ExternalLink,
  Loader2,
  RefreshCw,
  Send,
  Zap,
  Info,
  Sliders,
  Check,
} from "lucide-react";
import {
  getPublishingStatus,
  triggerSchedulerRun,
  getPlatformCredentials,
  savePlatformCredentials,
  testPlatformConnection,
  getQueueSlots,
} from "@/services/firebaseService";
import {
  fetchOAuthStatus,
  refreshPlatformOAuth,
  type PlatformOAuthStatus,
  type SocialPlatform,
} from "@/services/growthService";
import { toast } from "sonner";

interface PublishingInfrastructureModalProps {
  isOpen: boolean;
  onClose: () => void;
  onQueueUpdated?: () => void;
}

interface EngineLog {
  id: string;
  postId?: string;
  postTitle?: string;
  platform: string;
  status: "success" | "simulated" | "failed";
  timestamp: string;
  error?: string;
  errorMessage?: string;
  isSimulated?: boolean;
  hasFirstComment?: boolean;
  firstCommentStatus?: string;
  publishedUrl?: string;
}

interface EngineStatus {
  status: string;
  lastRunTime?: string | null;
  lastRunTimestamp?: string | null;
  queueDepth?: number;
  totalDispatched?: number;
  scheduledQueueCount?: number;
  platforms?: Record<string, unknown>;
  recentLogs?: EngineLog[];
}

const PLATFORMS_CONFIG = [
  { id: "linkedin", name: "LinkedIn", color: "#0a66c2", badge: "in", authField: "Author URN", authPlaceholder: "urn:li:person:XXXXX", hint: "Member URN or Organization URN" },
  { id: "x", name: "X (Twitter)", color: "#000000", badge: "𝕏", authField: "Account Handle / ID", authPlaceholder: "@yourbrand", hint: "Your X account handle or user ID" },
  { id: "instagram", name: "Instagram", color: "#e1306c", badge: "IG", authField: "IG Business Account ID", authPlaceholder: "17841400000000000", hint: "Connected Instagram Business account ID" },
  { id: "youtube", name: "YouTube", color: "#ff0000", badge: "YT", authField: "YouTube Channel ID", authPlaceholder: "UCxxxxxxxxxxxx", hint: "Channel ID or handle" },
  { id: "pinterest", name: "Pinterest", color: "#e60023", badge: "Pin", authField: "Board ID / Username", authPlaceholder: "board_123456", hint: "Target Board ID or username" },
  { id: "reddit", name: "Reddit", color: "#ff4500", badge: "r/", authField: "Default Subreddit / User", authPlaceholder: "r/startups", hint: "Target subreddit or user identity" },
];

export const PublishingInfrastructureModal = ({
  isOpen,
  onClose,
  onQueueUpdated,
}: PublishingInfrastructureModalProps) => {
  const [activeTab, setActiveTab] = useState<"engine" | "channels" | "logs">("engine");
  const [selectedPlatform, setSelectedPlatform] = useState<string>("linkedin");
  const [isLoading, setIsLoading] = useState(false);
  const [isRunningQueue, setIsRunningQueue] = useState(false);
  const [isTestingCreds, setIsTestingCreds] = useState(false);
  const [isSavingCreds, setIsSavingCreds] = useState(false);
  const [queueSlotsList, setQueueSlotsList] = useState<Array<{ id: string; time: string; label: string; days: number[] }>>([]);

  // Engine state
  const [engineStatus, setEngineStatus] = useState<EngineStatus | null>(null);

  // Platform Credentials state
  const [accessToken, setAccessToken] = useState("");
  const [authorUrn, setAuthorUrn] = useState("");
  const [isSandboxMode, setIsSandboxMode] = useState(true);
  const [testResult, setTestResult] = useState<{ valid?: boolean; message?: string } | null>(null);
  const [oauthStatusMap, setOauthStatusMap] = useState<Record<string, PlatformOAuthStatus>>({});
  const [isRefreshingToken, setIsRefreshingToken] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      loadPlatformCreds(selectedPlatform);
    }
  }, [isOpen, selectedPlatform]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [status, slotsRes, oauthRes] = await Promise.all([
        getPublishingStatus().catch(() => null),
        getQueueSlots().catch(() => ({ slots: [] })),
        fetchOAuthStatus().catch(() => null),
      ]);

      if (status) {
        setEngineStatus(status);
      }
      if (slotsRes?.slots) {
        setQueueSlotsList(slotsRes.slots);
      }
      if (oauthRes?.platforms) {
        const mapped: Record<string, PlatformOAuthStatus> = {};
        oauthRes.platforms.forEach((p) => {
          mapped[p.platform] = p;
        });
        setOauthStatusMap(mapped);
      }
    } catch (e) {
      console.error("Failed to load publishing data:", e);
    } finally {
      setIsLoading(false);
    }
  };

  const loadPlatformCreds = async (platformId: string) => {
    try {
      const creds = await getPlatformCredentials(platformId).catch(() => null);
      if (creds) {
        setIsSandboxMode(creds.isSandboxMode ?? true);
        setAuthorUrn(creds.authorUrn || "");
        setAccessToken("");
        setTestResult(null);
      }
    } catch (e) {
      console.error(`Failed to load ${platformId} credentials:`, e);
    }
  };

  if (!isOpen) return null;

  const handleRunQueue = async () => {
    setIsRunningQueue(true);
    try {
      const res = await triggerSchedulerRun();
      toast.success(
        `Scheduler run complete: Processed ${res.processed || 0} post(s) (${res.success || 0} published, ${res.failed || 0} failed)`
      );
      await loadData();
      onQueueUpdated?.();
    } catch (err: unknown) {
      const error = err as Error;
      toast.error(`Queue execution failed: ${error.message}`);
    } finally {
      setIsRunningQueue(false);
    }
  };

  const handleTestConnection = async () => {
    setIsTestingCreds(true);
    setTestResult(null);
    try {
      const res = await testPlatformConnection(selectedPlatform, {
        accessToken: accessToken.trim() || undefined,
        authorUrn: authorUrn.trim() || undefined,
        isSandboxMode,
      });
      setTestResult(res);
      if (res.valid) {
        toast.success(res.message || `${selectedPlatform} connection validated!`);
      } else {
        toast.error(res.message || "Connection validation issue");
      }
    } catch (err: unknown) {
      const error = err as Error;
      setTestResult({ valid: false, message: error.message });
      toast.error(error.message || "Failed to test connection");
    } finally {
      setIsTestingCreds(false);
    }
  };

  const handleSaveCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingCreds(true);
    try {
      await savePlatformCredentials(selectedPlatform, {
        accessToken: accessToken.trim() || undefined,
        authorUrn: authorUrn.trim() || undefined,
        isSandboxMode,
      });
      toast.success(`${selectedPlatform} credentials saved!`);
      setAccessToken("");
      await loadData();
    } catch (err: unknown) {
      const error = err as Error;
      toast.error(`Failed to save: ${error.message}`);
    } finally {
      setIsSavingCreds(false);
    }
  };

  const handleRefreshOAuthToken = async () => {
    setIsRefreshingToken(true);
    try {
      await refreshPlatformOAuth(selectedPlatform as SocialPlatform);
      toast.success(`Refreshed ${currentPlatformConfig.name} OAuth access token.`);
      await loadData();
      await loadPlatformCreds(selectedPlatform);
    } catch (err: unknown) {
      toast.error((err as Error).message || "Could not refresh OAuth token.");
    } finally {
      setIsRefreshingToken(false);
    }
  };

  const currentPlatformConfig = PLATFORMS_CONFIG.find((p) => p.id === selectedPlatform) || PLATFORMS_CONFIG[0];
  const currentOAuthStatus = oauthStatusMap[selectedPlatform];

  return (
    <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden relative flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-600/20">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-slate-900">Publishing & Scheduling Engine</h3>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Active Worker
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Automated social media push infrastructure, cron worker & LinkedIn platform adapter
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/50 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-200 px-6 gap-2 bg-white">
          <button
            onClick={() => setActiveTab("engine")}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === "engine"
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            Queue & Worker
          </button>
          <button
            onClick={() => setActiveTab("channels")}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === "channels"
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Key className="w-3.5 h-3.5" />
            Channel APIs & Credentials
            <span className="ml-1 px-1.5 py-0.2 bg-indigo-50 text-indigo-700 rounded-full text-[10px] font-bold">
              6
            </span>
          </button>
          <button
            onClick={() => setActiveTab("logs")}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === "logs"
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            Live Dispatch Logs
            {engineStatus?.recentLogs?.length > 0 && (
              <span className="ml-1 px-1.5 py-0.2 bg-slate-100 text-slate-600 rounded-full text-[10px]">
                {engineStatus.recentLogs.length}
              </span>
            )}
          </button>
        </div>

        {/* Content Area */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {/* TAB 1: ENGINE & WORKER */}
          {activeTab === "engine" && (
            <div className="space-y-6">
              {/* Stats Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                  <span className="text-[11px] font-semibold text-slate-500 block mb-1">Queue Depth</span>
                  <span className="text-2xl font-black text-slate-900">{engineStatus?.queueDepth ?? 0}</span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">Posts awaiting schedule</span>
                </div>
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
                  <span className="text-[11px] font-semibold text-emerald-700 block mb-1">Dispatched</span>
                  <span className="text-2xl font-black text-emerald-800">{engineStatus?.totalDispatched ?? 0}</span>
                  <span className="text-[10px] text-emerald-600 block mt-0.5">Successfully published</span>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                  <span className="text-[11px] font-semibold text-slate-500 block mb-1">Worker Cadence</span>
                  <span className="text-sm font-bold text-slate-800 block mt-1">Every 60s</span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">Cron (* * * * *)</span>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                  <span className="text-[11px] font-semibold text-slate-500 block mb-1">Supported Networks</span>
                  <span className="text-sm font-bold text-indigo-700 block mt-1">6 Channels</span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">All publishers active</span>
                </div>
              </div>

              {/* Infrastructure Control Card */}
              <div className="p-5 rounded-2xl bg-gradient-to-br from-indigo-50/70 to-slate-50 border border-indigo-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-bold text-slate-900">Background Worker Dispatch</h4>
                    <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-indigo-100 text-indigo-700">
                      Express + Node-Cron
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 max-w-md">
                    The worker automatically executes every minute, checking for scheduled posts with timestamp &lt;= now,
                    and pushes them to social platforms. You can also trigger an immediate tick right now.
                  </p>
                  {engineStatus?.lastRunTime && (
                    <p className="text-[11px] text-slate-400 mt-2">
                      Last worker heartbeat: {new Date(engineStatus.lastRunTime).toLocaleTimeString()}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={loadData}
                    disabled={isLoading}
                    className="p-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
                    title="Refresh status"
                  >
                    <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
                  </button>
                  <button
                    onClick={handleRunQueue}
                    disabled={isRunningQueue}
                    className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/20 transition-all flex items-center gap-2 disabled:opacity-50"
                  >
                    {isRunningQueue ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-current" />}
                    Run Queue Now
                  </button>
                </div>
              </div>

              {/* Smart Queue Slots Section */}
              <div className="p-4 rounded-2xl bg-white border border-slate-200">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-indigo-600" />
                    <h4 className="text-xs font-bold text-slate-900">Configured Smart Queue Slots</h4>
                  </div>
                  <span className="text-[11px] text-slate-500">Auto-slots for peak reach</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {queueSlotsList.map((slot) => (
                    <div key={slot.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
                      <div>
                        <span className="text-xs font-black text-slate-900 block font-mono">{slot.time}</span>
                        <span className="text-[11px] text-slate-500 font-medium">{slot.label}</span>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700">
                        {slot.days.length === 7 ? "Everyday" : "Weekdays"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Supported Networks status pills */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">Connected Platform Publishers</h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {PLATFORMS_CONFIG.map((plat) => (
                    <div
                      key={plat.id}
                      onClick={() => {
                        setSelectedPlatform(plat.id);
                        setActiveTab("channels");
                      }}
                      className="p-3 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-slate-50/70 cursor-pointer transition-all flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="w-6 h-6 rounded-lg flex items-center justify-center text-white text-xs font-bold"
                          style={{ backgroundColor: plat.color }}
                        >
                          {plat.badge}
                        </span>
                        <span className="text-xs font-bold text-slate-800">{plat.name}</span>
                      </div>
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: MULTI-PLATFORM CONFIGURATION */}
          {activeTab === "channels" && (
            <div className="space-y-5">
              {/* Platform Selector Tabs */}
              <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-slate-100 overflow-x-auto">
                {PLATFORMS_CONFIG.map((plat) => (
                  <button
                    key={plat.id}
                    onClick={() => setSelectedPlatform(plat.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                      selectedPlatform === plat.id
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-md flex items-center justify-center text-white text-[10px] font-bold"
                      style={{ backgroundColor: plat.color }}
                    >
                      {plat.badge}
                    </span>
                    {plat.name}
                  </button>
                ))}
              </div>

              <div
                className="flex items-center justify-between p-4 rounded-2xl border"
                style={{
                  backgroundColor: `${currentPlatformConfig.color}08`,
                  borderColor: `${currentPlatformConfig.color}30`,
                }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-9 h-9 rounded-xl text-white flex items-center justify-center font-bold text-sm shadow-sm"
                    style={{ backgroundColor: currentPlatformConfig.color }}
                  >
                    {currentPlatformConfig.badge}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">{currentPlatformConfig.name} Publisher Integration</h4>
                    <p className="text-[11px] text-slate-600">
                      Configure automated publishing pipeline and sandbox credentials.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-700">Sandbox Simulation:</span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isSandboxMode}
                      onChange={(e) => setIsSandboxMode(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
                  </label>
                </div>
              </div>

              {isSandboxMode ? (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-3">
                  <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block mb-1">Sandbox / Simulation Mode Active</span>
                    <p className="text-amber-800 text-[11px] leading-relaxed">
                      Posts scheduled for {currentPlatformConfig.name} will execute through the complete scheduler pipeline, generating realistic platform post IDs and feed links without requiring developer API approval. Turn off sandbox mode to push live to production APIs.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 text-xs text-blue-900 flex items-start gap-3">
                  <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block mb-1">Live Production Mode Active</span>
                    <p className="text-blue-800 text-[11px] leading-relaxed">
                      Direct HTTP requests will be dispatched to {currentPlatformConfig.name}'s official API using your configured token and account identity.
                    </p>
                  </div>
                </div>
              )}

              <form onSubmit={handleSaveCredentials} className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 mb-1.5 block">
                    {currentPlatformConfig.name} Access Token / API Secret
                  </label>
                  <input
                    type="password"
                    value={accessToken}
                    onChange={(e) => setAccessToken(e.target.value)}
                    placeholder={isSandboxMode ? "Optional in Sandbox Mode (using test token)" : "Enter live access token..."}
                    className="w-full border border-slate-200 rounded-xl p-3 text-xs bg-slate-50 text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500/30 font-mono"
                  />
                  <span className="text-[10px] text-slate-500 block mt-1">
                    Environment fallback or bearer token for {currentPlatformConfig.name}.
                  </span>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 mb-1.5 block">
                    {currentPlatformConfig.authField}
                  </label>
                  <input
                    type="text"
                    value={authorUrn}
                    onChange={(e) => setAuthorUrn(e.target.value)}
                    placeholder={currentPlatformConfig.authPlaceholder}
                    className="w-full border border-slate-200 rounded-xl p-3 text-xs bg-slate-50 text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500/30 font-mono"
                  />
                  <span className="text-[10px] text-slate-500 block mt-1">
                    {currentPlatformConfig.hint}
                  </span>
                </div>

                {testResult && (
                  <div
                    className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                      testResult.valid
                        ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                        : "bg-rose-50 border-rose-200 text-rose-800"
                    }`}
                  >
                    {testResult.valid ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    )}
                    <span>{testResult.message}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleTestConnection}
                      disabled={isTestingCreds}
                      className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold transition-all flex items-center gap-2 disabled:opacity-50"
                    >
                      {isTestingCreds ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                      Test {currentPlatformConfig.name} Connection
                    </button>

                    {currentOAuthStatus?.hasRefreshToken && (
                      <button
                        type="button"
                        onClick={handleRefreshOAuthToken}
                        disabled={isRefreshingToken}
                        className="px-3.5 py-2 border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 disabled:opacity-50"
                      >
                        {isRefreshingToken ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                        Refresh OAuth Token
                      </button>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isSavingCreds}
                    className="px-5 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 transition-all flex items-center gap-2 shadow-md shadow-indigo-600/20 disabled:opacity-50"
                  >
                    {isSavingCreds ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                    Save {currentPlatformConfig.name} Config
                  </button>
                </div>
              </form>

              {currentOAuthStatus && (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800">
                      OAuth &amp; Webhook Endpoints ({currentPlatformConfig.name})
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        currentOAuthStatus.oauthConfigured
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {currentOAuthStatus.oauthConfigured
                        ? currentOAuthStatus.liveTokenActive
                          ? "OAuth Configured • Live Token Active"
                          : "OAuth Ready (Needs User Sign-In)"
                        : `Requires ${currentOAuthStatus.requiredEnvVars.join(" & ")}`}
                    </span>
                  </div>
                  <div className="grid gap-1.5 text-[11px] font-mono text-slate-600">
                    <div className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 break-all">
                      <strong className="font-sans text-slate-700">OAuth Callback (Dev):</strong>{" "}
                      {currentOAuthStatus.callbacks.dev}
                    </div>
                    <div className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 break-all">
                      <strong className="font-sans text-slate-700">OAuth Callback (Live):</strong>{" "}
                      {currentOAuthStatus.callbacks.shared}
                    </div>
                    <div className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 break-all">
                      <strong className="font-sans text-slate-700">Webhook Endpoint:</strong>{" "}
                      {currentOAuthStatus.webhooks.dev}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: DISPATCH LOGS */}
          {activeTab === "logs" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-700">Recent Dispatches &amp; Scheduled Actions</h4>
                <button
                  onClick={loadData}
                  className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" />
                  Refresh
                </button>
              </div>

              {(!engineStatus?.recentLogs || engineStatus.recentLogs.length === 0) ? (
                <div className="p-8 text-center bg-slate-50 border border-slate-200 rounded-2xl">
                  <Clock className="w-8 h-8 text-slate-400 mx-auto mb-2 opacity-50" />
                  <p className="text-xs font-bold text-slate-700">No Dispatches Executed Yet</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Click "Run Queue Now" or schedule a post on the calendar to see live dispatch logs appear here.
                  </p>
                </div>
              ) : (
                <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100">
                  {engineStatus.recentLogs.map((log: EngineLog) => (
                    <div key={log.id} className="p-3.5 hover:bg-slate-50 flex items-center justify-between gap-3 text-xs">
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              log.status === "success"
                                ? "bg-emerald-100 text-emerald-700"
                                : log.status === "simulated"
                                ? "bg-blue-100 text-blue-700"
                                : "bg-rose-100 text-rose-700"
                            }`}
                          >
                            {log.status === "simulated" ? "Simulated" : log.status === "success" ? "Published" : "Failed"}
                          </span>
                          <span className="font-bold text-slate-900 truncate max-w-xs">{log.postTitle}</span>
                        </div>
                        <div className="flex items-center gap-3 text-[10px] text-slate-400">
                          <span>Platform: <strong className="text-slate-600 capitalize">{log.platform}</strong></span>
                          <span>•</span>
                          <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
                          {log.hasFirstComment && (
                            <>
                              <span>•</span>
                              <span className="text-indigo-600 font-medium">1st Comment: {log.firstCommentStatus}</span>
                            </>
                          )}
                        </div>
                        {log.errorMessage && (
                          <p className="text-[10px] text-rose-600 font-medium mt-0.5">{log.errorMessage}</p>
                        )}
                      </div>

                      {log.publishedUrl && (
                        <a
                          href={log.publishedUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold flex items-center gap-1 shrink-0 transition-colors"
                        >
                          <span>View Post</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-between items-center">
          <span className="text-[11px] text-slate-500">
            Multi-Channel Engine: <strong>LinkedIn, X, Instagram, YouTube, Pinterest, Reddit</strong> • 6 Publishers Active
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-white transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
