import React, { useEffect, useRef, useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  Sparkles,
  PenTool,
  Youtube,
  Link as LinkIcon,
  FileText,
  Settings,
  History,
  Copy,
  Calendar,
  Check,
  Loader2,
  RefreshCw,
  Trash2,
  Upload,
  BookmarkCheck,
  ArrowRight,
} from "lucide-react";
import { repurposeContent } from "@/services/geminiService";
import { savePost } from "@/services/firebaseService";
import { GuidedScheduleModal } from "@/components/scheduling/GuidedScheduleModal";
import type { SocialPlatformId } from "@/services/socialChannelsService";
import { toast } from "sonner";

type SourceTab = "youtube" | "article" | "pdf";
type SidebarTab = "new" | "history" | "settings";

interface RepurposeHistoryItem {
  id: string;
  sourceType: SourceTab;
  sourceLabel: string;
  sourceInput: string;
  targetPlatform: SocialPlatformId;
  tone: string;
  postLength: string;
  output: string;
  createdAt: string;
}

interface RepurposePrefs {
  defaultPlatform: SocialPlatformId;
  defaultTone: string;
  defaultLength: string;
}

const HISTORY_STORAGE_KEY = "brandpilot_repurpose_history_v1";
const PREFS_STORAGE_KEY = "brandpilot_repurpose_prefs_v1";

const PLATFORM_LABELS: Record<SocialPlatformId, string> = {
  linkedin: "LinkedIn",
  x: "X (Twitter)",
  instagram: "Instagram",
  reddit: "Reddit",
  youtube: "YouTube",
  pinterest: "Pinterest",
};

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(1, Math.floor(diffMs / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function loadSavedPrefs(): RepurposePrefs {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<RepurposePrefs>;
      return {
        defaultPlatform: parsed.defaultPlatform || "linkedin",
        defaultTone: parsed.defaultTone || "Professional",
        defaultLength: parsed.defaultLength || "Standard (1300 chars)",
      };
    }
  } catch {
    // Ignore storage read failure
  }
  return {
    defaultPlatform: "linkedin",
    defaultTone: "Professional",
    defaultLength: "Standard (1300 chars)",
  };
}

function loadHistory(): RepurposeHistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RepurposeHistoryItem[]) : [];
  } catch {
    return [];
  }
}

const ContentRepurposing: React.FC = () => {
  const initialPrefs = loadSavedPrefs();
  const [sourceUrl, setSourceUrl] = useState("");
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [copied, setCopied] = useState(false);
  const [savedDraftId, setSavedDraftId] = useState<string | null>(null);
  const [result, setResult] = useState("");
  const [activeTab, setActiveTab] = useState<SourceTab>("youtube");
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>("new");
  const [targetPlatform, setTargetPlatform] = useState<SocialPlatformId>(initialPrefs.defaultPlatform);
  const [tone, setTone] = useState(initialPrefs.defaultTone);
  const [postLength, setPostLength] = useState(initialPrefs.defaultLength);
  const [prefs, setPrefs] = useState<RepurposePrefs>(initialPrefs);
  const [history, setHistory] = useState<RepurposeHistoryItem[]>(loadHistory);
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore quota errors
    }
  }, [history]);

  useEffect(() => {
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore quota errors
    }
  }, [prefs]);

  const derivePostTitle = (text: string, source: string): string => {
    const firstLine = text
      .split("\n")
      .map((l) => l.trim())
      .find(Boolean);
    if (firstLine) {
      return firstLine.slice(0, 72);
    }
    return `Repurposed ${activeTab} (${source.slice(0, 40)})`;
  };

  const handleGenerate = async () => {
    const cleanSource = sourceUrl.trim();
    if (!cleanSource) {
      toast.error("Please enter a URL, text snippet, or upload a document first.");
      return;
    }
    setIsGenerating(true);
    setSavedDraftId(null);
    try {
      const repurposedText = await repurposeContent(activeTab, cleanSource, {
        tone,
        postLength,
        targetPlatform: PLATFORM_LABELS[targetPlatform],
      });
      setResult(repurposedText);

      const entry: RepurposeHistoryItem = {
        id: `rep_${Date.now().toString(36)}`,
        sourceType: activeTab,
        sourceLabel: uploadedFileName || cleanSource.slice(0, 64),
        sourceInput: cleanSource,
        targetPlatform,
        tone,
        postLength,
        output: repurposedText,
        createdAt: new Date().toISOString(),
      };
      setHistory((prev) => [entry, ...prev].slice(0, 25));
      toast.success(`Generated ${PLATFORM_LABELS[targetPlatform]} post.`);
    } catch (error) {
      console.error("Error repurposing content:", error);
      toast.error("Failed to repurpose content. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedFileName(file.name);

    try {
      if (file.type.startsWith("text/") || /\.(txt|md|csv|json)$/i.test(file.name)) {
        const text = await file.text();
        setSourceUrl(text.slice(0, 12000));
        toast.success(`Loaded "${file.name}" (${text.length.toLocaleString()} chars).`);
      } else {
        // Basic text extraction fallback for binary PDF/DOCX uploads
        const buffer = await file.arrayBuffer();
        const raw = new TextDecoder("latin1").decode(buffer);
        const readableChunks = raw.match(/[A-Za-z0-9][A-Za-z0-9 ,.;:!?'"()\-/%]{18,}/g) || [];
        const extracted = readableChunks
          .filter((c) => !/^(obj|endobj|stream|endstream|xref|trailer)/i.test(c))
          .slice(0, 160)
          .join(" ")
          .replace(/\s+/g, " ")
          .trim();

        if (extracted.length > 80) {
          setSourceUrl(`Document: ${file.name}\n\n${extracted.slice(0, 8000)}`);
          toast.success(`Extracted text from "${file.name}". Review or trim if needed.`);
        } else {
          setSourceUrl(`Document source: ${file.name} (${Math.round(file.size / 1024)} KB)`);
          toast.info(`Attached "${file.name}". Add key highlights or summary notes to enrich generation.`);
        }
      }
    } catch {
      toast.error("Could not read that file. Paste the document text directly instead.");
    } finally {
      e.target.value = "";
    }
  };

  const handleCopyResult = async (textToCopy = result) => {
    if (!textToCopy.trim()) return;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      toast.success("Copied post to clipboard.");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Clipboard copy failed. Select and copy manually.");
    }
  };

  const handleSaveToDrafts = async () => {
    if (!result.trim()) return;
    setIsSavingDraft(true);
    try {
      const title = derivePostTitle(result, uploadedFileName || sourceUrl);
      const saved = await savePost({
        title,
        content: result,
        platform: targetPlatform,
        status: "draft",
        tags: ["ContentRepurposing", activeTab, tone],
        mediaType: "text",
      });
      setSavedDraftId(saved.id || "saved");
      toast.success(`Saved to ${PLATFORM_LABELS[targetPlatform]} drafts!`);
    } catch (error) {
      console.error("Failed to save draft:", error);
      toast.error("Could not save draft. Please try again.");
    } finally {
      setIsSavingDraft(false);
    }
  };

  const handleLoadHistoryItem = (item: RepurposeHistoryItem) => {
    setActiveTab(item.sourceType);
    setSourceUrl(item.sourceInput);
    setTargetPlatform(item.targetPlatform);
    setTone(item.tone);
    setPostLength(item.postLength);
    setResult(item.output);
    setSavedDraftId(null);
    setSidebarTab("new");
    toast.success("Loaded repurposed post into editor.");
  };

  const handleDeleteHistoryItem = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
    toast.info("Removed entry from repurpose history.");
  };

  const handleSavePrefs = (nextPrefs: RepurposePrefs) => {
    setPrefs(nextPrefs);
    setTargetPlatform(nextPrefs.defaultPlatform);
    setTone(nextPrefs.defaultTone);
    setPostLength(nextPrefs.defaultLength);
    toast.success("Default repurposing settings saved.");
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <main className="flex-1 container mx-auto px-4 py-24 max-w-7xl flex gap-8">
        {/* Sidebar */}
        <aside className="w-72 shrink-0 hidden lg:flex flex-col gap-6">
          <div className="bg-card border border-border/50 rounded-xl p-4">
            <h3 className="font-bold text-sm mb-4 text-muted-foreground uppercase tracking-wider">Menu</h3>
            <nav className="space-y-2">
              <button
                type="button"
                onClick={() => setSidebarTab("new")}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg font-medium text-sm transition-colors whitespace-nowrap cursor-pointer ${
                  sidebarTab === "new"
                    ? "bg-gradient-to-r from-primary to-primary/80 text-primary-foreground font-bold shadow-md border border-transparent"
                    : "bg-transparent text-muted-foreground hover:bg-secondary hover:text-foreground border border-transparent"
                }`}
              >
                <Sparkles className="w-4 h-4 shrink-0" /> <span className="truncate">New Repurpose</span>
              </button>
              <button
                type="button"
                onClick={() => setSidebarTab("history")}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg font-medium text-sm transition-colors whitespace-nowrap cursor-pointer ${
                  sidebarTab === "history"
                    ? "bg-gradient-to-r from-primary to-primary/80 text-primary-foreground font-bold shadow-md border border-transparent"
                    : "bg-transparent text-muted-foreground hover:bg-secondary hover:text-foreground border border-transparent"
                }`}
              >
                <span className="flex items-center gap-3 truncate">
                  <History className="w-4 h-4 shrink-0" /> <span className="truncate">History</span>
                </span>
                {history.length > 0 && (
                  <span className="text-[11px] opacity-80 tabular-nums">{history.length}</span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setSidebarTab("settings")}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg font-medium text-sm transition-colors whitespace-nowrap cursor-pointer ${
                  sidebarTab === "settings"
                    ? "bg-gradient-to-r from-primary to-primary/80 text-primary-foreground font-bold shadow-md border border-transparent"
                    : "bg-transparent text-muted-foreground hover:bg-secondary hover:text-foreground border border-transparent"
                }`}
              >
                <Settings className="w-4 h-4 shrink-0" /> <span className="truncate">Settings</span>
              </button>
            </nav>
          </div>

          <div className="bg-card border border-border/50 rounded-xl p-4 flex-1">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-sm text-muted-foreground uppercase tracking-wider">Recent</h3>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSidebarTab("history")}
                  className="text-xs font-medium text-primary hover:underline cursor-pointer"
                >
                  View all
                </button>
              )}
            </div>
            {history.length === 0 ? (
              <p className="text-xs text-muted-foreground leading-relaxed">
                Generated posts are saved here automatically so you can reload or schedule them later.
              </p>
            ) : (
              <div className="space-y-3">
                {history.slice(0, 4).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleLoadHistoryItem(item)}
                    className="w-full text-left group cursor-pointer block rounded-lg p-1.5 -mx-1.5 hover:bg-secondary/60 transition-colors"
                  >
                    <p className="text-sm font-medium truncate group-hover:text-primary transition-colors">
                      {derivePostTitle(item.output, item.sourceLabel)}
                    </p>
                    <p className="text-xs text-muted-foreground capitalize">
                      {item.sourceType} → {PLATFORM_LABELS[item.targetPlatform]} • {formatRelativeTime(item.createdAt)}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* Main Content */}
        <div className="flex-1 flex flex-col gap-6 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-1">
            <div>
              <h1 className="font-heading font-bold text-3xl md:text-4xl mb-2 flex items-center gap-3">
                <div className="w-10 h-10 bg-[#5A54F9]/10 text-[#5A54F9] rounded-xl flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
                Content Repurposing
              </h1>
              <p className="text-muted-foreground">
                Turn videos, articles, and documents into publish-ready social posts.
              </p>
            </div>

            {/* Mobile Tab Switcher */}
            <div className="flex lg:hidden items-center gap-1.5 border border-border rounded-xl p-1 bg-card self-start">
              {(["new", "history", "settings"] as SidebarTab[]).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setSidebarTab(tab)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                    sidebarTab === tab ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                  }`}
                >
                  {tab === "new" ? "Repurpose" : tab}
                </button>
              ))}
            </div>
          </div>

          {sidebarTab === "history" ? (
            <div className="bg-card border border-border/50 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-border/60 pb-4">
                <div>
                  <h2 className="font-bold text-lg">Repurpose History</h2>
                  <p className="text-xs text-muted-foreground">
                    Load any past generation back into the editor or copy it directly.
                  </p>
                </div>
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setHistory([]);
                      toast.info("Cleared repurpose history.");
                    }}
                    className="text-xs font-semibold text-destructive hover:underline cursor-pointer"
                  >
                    Clear All
                  </button>
                )}
              </div>

              {history.length === 0 ? (
                <div className="py-12 text-center space-y-3">
                  <History className="w-10 h-10 mx-auto text-muted-foreground/30" />
                  <p className="text-sm font-medium text-muted-foreground">No repurposed content saved yet.</p>
                  <button
                    type="button"
                    onClick={() => setSidebarTab("new")}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
                  >
                    Create Your First Repurpose <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {history.map((item) => (
                    <div
                      key={item.id}
                      className="border border-border/60 rounded-xl p-4 bg-background/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <span className="font-semibold text-foreground capitalize">{item.sourceType}</span>
                          <span>→</span>
                          <span className="font-semibold text-primary">{PLATFORM_LABELS[item.targetPlatform]}</span>
                          <span>•</span>
                          <span>{item.tone}</span>
                          <span>•</span>
                          <span>{formatRelativeTime(item.createdAt)}</span>
                        </div>
                        <p className="text-sm font-semibold truncate">
                          {derivePostTitle(item.output, item.sourceLabel)}
                        </p>
                        <p className="text-xs text-muted-foreground line-clamp-2">{item.output}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCopyResult(item.output)}
                          className="p-2 rounded-lg border border-border hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
                          title="Copy output"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleLoadHistoryItem(item)}
                          className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                        >
                          Open in Editor
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteHistoryItem(item.id)}
                          className="p-2 rounded-lg text-muted-foreground hover:text-destructive hover:bg-muted cursor-pointer"
                          title="Delete entry"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : sidebarTab === "settings" ? (
            <div className="bg-card border border-border/50 rounded-xl p-6 max-w-xl space-y-5">
              <div>
                <h2 className="font-bold text-lg">Repurposing Defaults</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Configure your default channel, voice tone, and target length for new repurposes.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Default Target Platform</label>
                  <select
                    value={prefs.defaultPlatform}
                    onChange={(e) =>
                      setPrefs((p) => ({ ...p, defaultPlatform: e.target.value as SocialPlatformId }))
                    }
                    className="w-full bg-background border border-border/60 rounded-lg px-4 py-2.5 text-sm"
                  >
                    <option value="linkedin">LinkedIn</option>
                    <option value="x">X (Twitter)</option>
                    <option value="instagram">Instagram</option>
                    <option value="reddit">Reddit</option>
                  </select>
                </div>

                <div>
                  <label className="text-sm font-medium mb-1.5 block">Default Tone of Voice</label>
                  <select
                    value={prefs.defaultTone}
                    onChange={(e) => setPrefs((p) => ({ ...p, defaultTone: e.target.value }))}
                    className="w-full bg-background border border-border/60 rounded-lg px-4 py-2.5 text-sm"
                  >
                    <option>Professional</option>
                    <option>Conversational</option>
                    <option>Provocative</option>
                    <option>Educational</option>
                  </select>
                </div>

                <div>
                  <label className="text-sm font-medium mb-1.5 block">Default Post Length</label>
                  <select
                    value={prefs.defaultLength}
                    onChange={(e) => setPrefs((p) => ({ ...p, defaultLength: e.target.value }))}
                    className="w-full bg-background border border-border/60 rounded-lg px-4 py-2.5 text-sm"
                  >
                    <option>Standard (1300 chars)</option>
                    <option>Short &amp; Punchy</option>
                    <option>Long-form Story</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => handleSavePrefs(prefs)}
                  className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 cursor-pointer"
                >
                  Apply Defaults
                </button>
              </div>
            </div>
          ) : (
            <div className="grid md:grid-cols-3 gap-6">
              <div className="md:col-span-1 space-y-4">
                <h3 className="font-bold text-lg">1. Select Source</h3>
                <button
                  type="button"
                  onClick={() => setActiveTab("youtube")}
                  className={`w-full text-left bg-card border rounded-xl p-4 cursor-pointer transition-all ${
                    activeTab === "youtube"
                      ? "border-primary ring-1 ring-primary/20 shadow-md"
                      : "border-border/50 hover:border-primary/50"
                  }`}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-8 h-8 bg-red-500/10 text-red-500 rounded-lg flex items-center justify-center">
                      <Youtube className="w-4 h-4" />
                    </div>
                    <h4 className="font-bold text-sm">YouTube Video</h4>
                  </div>
                  <p className="text-xs text-muted-foreground">Extract key insights from any video URL or notes.</p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("article")}
                  className={`w-full text-left bg-card border rounded-xl p-4 cursor-pointer transition-all ${
                    activeTab === "article"
                      ? "border-primary ring-1 ring-primary/20 shadow-md"
                      : "border-border/50 hover:border-primary/50"
                  }`}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-8 h-8 bg-emerald-500/10 text-emerald-500 rounded-lg flex items-center justify-center">
                      <LinkIcon className="w-4 h-4" />
                    </div>
                    <h4 className="font-bold text-sm">Blog Article</h4>
                  </div>
                  <p className="text-xs text-muted-foreground">Fetch a public article URL or paste newsletter text.</p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("pdf")}
                  className={`w-full text-left bg-card border rounded-xl p-4 cursor-pointer transition-all ${
                    activeTab === "pdf"
                      ? "border-primary ring-1 ring-primary/20 shadow-md"
                      : "border-border/50 hover:border-primary/50"
                  }`}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-8 h-8 bg-[#5A54F9]/10 text-[#5A54F9] rounded-lg flex items-center justify-center">
                      <FileText className="w-4 h-4" />
                    </div>
                    <h4 className="font-bold text-sm">PDF / Document</h4>
                  </div>
                  <p className="text-xs text-muted-foreground">Upload a PDF, TXT, or Markdown brief or paste excerpts.</p>
                </button>
              </div>

              <div className="md:col-span-2 flex flex-col gap-6">
                <div className="bg-card border border-border/50 rounded-xl p-6">
                  <h3 className="font-bold text-lg mb-4">2. Configure &amp; Generate</h3>

                  <div className="space-y-4 mb-6">
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-sm font-medium block">
                          {activeTab === "youtube"
                            ? "YouTube URL or Video Notes"
                            : activeTab === "article"
                            ? "Article URL or Pasted Text"
                            : "Document Excerpt or Uploaded File"}
                        </label>
                        {activeTab === "pdf" && (
                          <>
                            <input
                              ref={fileInputRef}
                              type="file"
                              accept=".txt,.md,.csv,.json,.pdf"
                              onChange={handleFileUpload}
                              className="hidden"
                            />
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline cursor-pointer"
                            >
                              <Upload className="w-3.5 h-3.5" />
                              <span>{uploadedFileName ? `Uploaded: ${uploadedFileName}` : "Upload File"}</span>
                            </button>
                          </>
                        )}
                      </div>
                      {activeTab === "pdf" ? (
                        <textarea
                          rows={4}
                          placeholder="Upload a document above or paste document text here..."
                          className="w-full bg-background border border-border/50 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                          value={sourceUrl}
                          onChange={(e) => setSourceUrl(e.target.value)}
                        />
                      ) : (
                        <input
                          type="text"
                          placeholder={
                            activeTab === "youtube"
                              ? "Paste YouTube URL or topic notes..."
                              : "Paste Article https:// URL or article snippet..."
                          }
                          className="w-full bg-background border border-border/50 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                          value={sourceUrl}
                          onChange={(e) => setSourceUrl(e.target.value)}
                        />
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="text-sm font-medium mb-1.5 block">Target Channel</label>
                        <select
                          value={targetPlatform}
                          onChange={(e) => setTargetPlatform(e.target.value as SocialPlatformId)}
                          className="w-full bg-background border border-border/50 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                        >
                          <option value="linkedin">LinkedIn</option>
                          <option value="x">X (Twitter)</option>
                          <option value="instagram">Instagram</option>
                          <option value="reddit">Reddit</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-sm font-medium mb-1.5 block">Tone of Voice</label>
                        <select
                          value={tone}
                          onChange={(e) => setTone(e.target.value)}
                          className="w-full bg-background border border-border/50 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                        >
                          <option>Professional</option>
                          <option>Conversational</option>
                          <option>Provocative</option>
                          <option>Educational</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-sm font-medium mb-1.5 block">Post Length</label>
                        <select
                          value={postLength}
                          onChange={(e) => setPostLength(e.target.value)}
                          className="w-full bg-background border border-border/50 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                        >
                          <option>Standard (1300 chars)</option>
                          <option>Short &amp; Punchy</option>
                          <option>Long-form Story</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleGenerate}
                    disabled={!sourceUrl.trim() || isGenerating}
                    className="w-full bg-primary text-primary-foreground px-4 py-3 rounded-lg font-bold hover:bg-primary/90 disabled:opacity-50 transition-colors flex items-center justify-center gap-2 shadow-lg shadow-primary/20 cursor-pointer"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" /> Analyzing Content...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-5 h-5" /> Generate {PLATFORM_LABELS[targetPlatform]} Post
                      </>
                    )}
                  </button>
                </div>

                {/* Result Area */}
                <div className="bg-card border border-border/50 rounded-xl p-6 flex-1 flex flex-col">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-lg">3. Review &amp; Edit</h3>
                    {result && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopyResult()}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors cursor-pointer"
                          title="Copy post"
                        >
                          {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copied ? "Copied" : "Copy"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsScheduleOpen(true)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors cursor-pointer"
                          title="Schedule post"
                        >
                          <Calendar className="w-3.5 h-3.5" />
                          <span>Schedule</span>
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex-1 border border-border/50 rounded-lg bg-background/50 p-4 min-h-[300px] relative flex flex-col">
                    {result ? (
                      <textarea
                        className="w-full flex-1 min-h-[260px] bg-transparent resize-none focus:outline-none text-sm leading-relaxed"
                        value={result}
                        onChange={(e) => {
                          setResult(e.target.value);
                          setSavedDraftId(null);
                        }}
                      />
                    ) : (
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground">
                        <PenTool className="w-12 h-12 mb-4 opacity-20" />
                        <p className="text-sm font-medium">Your generated post will appear here</p>
                        <p className="text-xs opacity-60 mt-1">You can edit, save, or schedule it right away.</p>
                      </div>
                    )}
                  </div>

                  {result && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {result.length} characters • {PLATFORM_LABELS[targetPlatform]}
                      </span>
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={handleGenerate}
                          disabled={isGenerating}
                          className="px-4 py-2 border border-border rounded-lg text-sm font-medium hover:bg-muted transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? "animate-spin" : ""}`} />
                          <span>Regenerate</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleSaveToDrafts}
                          disabled={isSavingDraft}
                          className="px-4 py-2 bg-secondary text-foreground rounded-lg text-sm font-medium hover:bg-secondary/80 transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                        >
                          {isSavingDraft ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : savedDraftId ? (
                            <BookmarkCheck className="w-4 h-4 text-emerald-500" />
                          ) : (
                            <Check className="w-4 h-4" />
                          )}
                          <span>{savedDraftId ? "Saved to Drafts" : "Save to Drafts"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsScheduleOpen(true)}
                          className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors inline-flex items-center gap-2 cursor-pointer"
                        >
                          <Calendar className="w-4 h-4" />
                          <span>Schedule</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />

      <GuidedScheduleModal
        isOpen={isScheduleOpen}
        onClose={() => setIsScheduleOpen(false)}
        initialPlatform={targetPlatform}
        initialTitle={derivePostTitle(result, uploadedFileName || sourceUrl)}
        initialContent={result}
        initialStep={2}
      />
    </div>
  );
};

export default ContentRepurposing;
