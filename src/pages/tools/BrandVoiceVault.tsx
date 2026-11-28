import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { toast } from "sonner";
import {
  Sparkles,
  Plus,
  Check,
  Trash2,
  Copy,
  Globe,
  FileText,
  MessageSquareQuote,
  Bookmark,
  Image as ImageIcon,
  Palette,
  ArrowRight,
  ArrowLeft,
  Loader2,
  ExternalLink,
  Chrome,
  Power,
  X,
} from "lucide-react";
import {
  BrandVoiceAnalysis,
  BrandVoiceProfile,
  SocialPlatform,
  VaultItem,
  activateVoiceProfile,
  analyzeBrandVoice,
  createVaultItem,
  deleteVaultItem,
  deleteVoiceProfile,
  fetchVaultItems,
  fetchVoiceProfiles,
  recordVaultUsage,
  saveVoiceProfile,
  subscribeToGrowthEvents,
} from "@/services/growthService";

type MainTab = "voice" | "vault";
type VaultFilter = "all" | "snippet" | "media" | "brand_kit" | "swipe";

const SAMPLE_POSTS_SNIPPET = `1) Most B2B teams don't have a content problem—they have a distribution system problem. We turned 1 weekly founder memo into 6 channel-native posts and cut production time by 68%.

2) Stop writing posts that sound like a press release. Open with a single uncomfortable truth, share 3 concrete numbers from your week, and ask one direct question.

3) Our Q4 pipeline didn't grow from cold outreach. It grew from 45 days of showing real product teardown screenshots every Tuesday morning.`;

const BrandVoiceVault: React.FC = () => {
  const [activeTab, setActiveTab] = useState<MainTab>("voice");
  const [profiles, setProfiles] = useState<BrandVoiceProfile[]>([]);
  const [vaultItems, setVaultItems] = useState<VaultItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Voice 3-step Wizard State
  const [showVoiceWizard, setShowVoiceWizard] = useState(false);
  const [voiceStep, setVoiceStep] = useState<1 | 2 | 3>(1);
  const [voiceName, setVoiceName] = useState("");
  const [sourceType, setSourceType] = useState<"posts" | "url" | "docs">("posts");
  const [rawSampleText, setRawSampleText] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzedResult, setAnalyzedResult] = useState<BrandVoiceAnalysis | null>(null);
  const [analyzedSourceLabel, setAnalyzedSourceLabel] = useState("");
  const [isSavingVoice, setIsSavingVoice] = useState(false);

  // Vault State & 2-step Modal
  const [vaultFilter, setVaultFilter] = useState<VaultFilter>("all");
  const [showVaultWizard, setShowVaultWizard] = useState(false);
  const [vaultStep, setVaultStep] = useState<1 | 2>(1);
  const [vaultType, setVaultType] = useState<VaultItem["type"]>("snippet");
  const [vaultTitle, setVaultTitle] = useState("");
  const [vaultPlatform, setVaultPlatform] = useState<SocialPlatform | "all">("all");
  const [vaultContent, setVaultContent] = useState("");
  const [vaultMediaUrl, setVaultMediaUrl] = useState("");
  const [vaultSourceUrl, setVaultSourceUrl] = useState("");
  const [vaultTags, setVaultTags] = useState("");
  const [isSavingVault, setIsSavingVault] = useState(false);

  // Browser Clipper Modal
  const [showClipperModal, setShowClipperModal] = useState(false);
  const [quickClipUrl, setQuickClipUrl] = useState("");
  const [quickClipQuote, setQuickClipQuote] = useState("");

  const loadData = async () => {
    try {
      const [voiceRes, vaultRes] = await Promise.all([fetchVoiceProfiles(), fetchVaultItems()]);
      setProfiles(voiceRes.profiles);
      setVaultItems(vaultRes.items);
    } catch (err) {
      console.error("Failed to load Brand Voice & Vault:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const unsub = subscribeToGrowthEvents((evt) => {
      if (evt.type === "voice_updated" || evt.type === "vault_updated") {
        loadData();
      }
    });
    return () => unsub();
  }, []);

  const activeProfile = useMemo(() => profiles.find((p) => p.isActive) || null, [profiles]);

  const filteredVault = useMemo(() => {
    if (vaultFilter === "all") return vaultItems;
    return vaultItems.filter((item) => item.type === vaultFilter);
  }, [vaultItems, vaultFilter]);

  const resetVoiceWizard = () => {
    setVoiceStep(1);
    setVoiceName("");
    setSourceType("posts");
    setRawSampleText("");
    setWebsiteUrl("");
    setAnalyzedResult(null);
    setAnalyzedSourceLabel("");
    setShowVoiceWizard(false);
  };

  const handleAnalyzeVoice = async () => {
    if (sourceType === "url" && !websiteUrl.trim()) {
      toast.error("Enter a website URL to analyze.");
      return;
    }
    if (sourceType !== "url" && rawSampleText.trim().length < 20) {
      toast.error("Paste at least 20 characters of your writing to learn your cadence.");
      return;
    }

    setIsAnalyzing(true);
    try {
      const res = await analyzeBrandVoice({
        name: voiceName.trim() || "Custom Brand Voice",
        sourceType,
        rawText: rawSampleText,
        websiteUrl,
      });
      setAnalyzedResult(res.analysis);
      setAnalyzedSourceLabel(res.sourceLabel);
      setVoiceStep(3);
    } catch (err) {
      toast.error((err as Error).message || "Could not analyze writing sample.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveVoiceProfile = async () => {
    if (!analyzedResult) return;
    setIsSavingVoice(true);
    try {
      const res = await saveVoiceProfile({
        name: voiceName.trim() || "Custom Brand Voice",
        sourceType,
        sourceLabel: analyzedSourceLabel || "Custom sample",
        ...analyzedResult,
        activateImmediately: true,
      });
      setProfiles(res.profiles);
      toast.success(`"${res.profile.name}" is now active across all Assist studios.`);
      resetVoiceWizard();
    } catch (err) {
      toast.error((err as Error).message || "Failed to save voice profile.");
    } finally {
      setIsSavingVoice(false);
    }
  };

  const handleToggleActiveVoice = async (profile: BrandVoiceProfile) => {
    try {
      const targetId = profile.isActive ? null : profile.id;
      const res = await activateVoiceProfile(targetId);
      setProfiles(res.profiles);
      toast.success(
        targetId ? `Activated "${profile.name}" globally` : "Switched to standard default tone"
      );
    } catch {
      toast.error("Could not update active voice.");
    }
  };

  const handleDeleteVoice = async (id: string) => {
    try {
      const res = await deleteVoiceProfile(id);
      setProfiles(res.profiles);
      toast.success("Voice profile deleted.");
    } catch {
      toast.error("Could not delete profile.");
    }
  };

  const resetVaultWizard = () => {
    setVaultStep(1);
    setVaultType("snippet");
    setVaultTitle("");
    setVaultPlatform("all");
    setVaultContent("");
    setVaultMediaUrl("");
    setVaultSourceUrl("");
    setVaultTags("");
    setShowVaultWizard(false);
  };

  const handleSaveVaultItem = async () => {
    if (!vaultTitle.trim() || !vaultContent.trim()) {
      toast.error("Title and content are required.");
      return;
    }
    setIsSavingVault(true);
    try {
      const res = await createVaultItem({
        type: vaultType,
        title: vaultTitle.trim(),
        content: vaultContent.trim(),
        mediaUrl: vaultMediaUrl.trim() || undefined,
        sourceUrl: vaultSourceUrl.trim() || undefined,
        platformTag: vaultPlatform,
        tags: vaultTags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      });
      setVaultItems(res.items);
      toast.success("Saved to Asset & Swipe Vault.");
      resetVaultWizard();
    } catch (err) {
      toast.error((err as Error).message || "Failed to save vault item.");
    } finally {
      setIsSavingVault(false);
    }
  };

  const handleCopyVaultContent = async (item: VaultItem) => {
    try {
      await navigator.clipboard.writeText(item.mediaUrl && item.type === "media" ? `${item.content}\n${item.mediaUrl}` : item.content);
      await recordVaultUsage(item.id);
      setVaultItems((prev) =>
        prev.map((v) => (v.id === item.id ? { ...v, usageCount: v.usageCount + 1 } : v))
      );
      toast.success("Copied to clipboard — ready to paste into any post.");
    } catch {
      toast.error("Could not copy content.");
    }
  };

  const handleDeleteVault = async (id: string) => {
    try {
      const res = await deleteVaultItem(id);
      setVaultItems(res.items);
      toast.success("Removed from vault.");
    } catch {
      toast.error("Could not delete item.");
    }
  };

  const handleQuickClipSave = async () => {
    if (!quickClipQuote.trim()) {
      toast.error("Paste a hook or quote you want to save to your Swipe File.");
      return;
    }
    try {
      const res = await createVaultItem({
        type: "swipe",
        title: quickClipUrl ? `Clipped from ${quickClipUrl.replace(/^https?:\/\//, "").split("/")[0]}` : "Clipped Swipe Inspiration",
        content: quickClipQuote.trim(),
        sourceUrl: quickClipUrl.trim() || undefined,
        platformTag: "all",
        tags: ["Clipper", "SwipeFile"],
      });
      setVaultItems(res.items);
      setQuickClipUrl("");
      setQuickClipQuote("");
      setShowClipperModal(false);
      toast.success("Saved to your Swipe File.");
    } catch (err) {
      toast.error((err as Error).message || "Failed to clip inspiration.");
    }
  };

  const bookmarkletHref = useMemo(() => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    return `javascript:(function(){var t=document.title||'Clipped Inspiration';var s=window.getSelection?window.getSelection().toString():'';if(!s){s=prompt('Paste hook or note to save to BrandPilot Swipe File:',t)||'';}if(!s)return;fetch('${origin}/api/vault/items',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'swipe',title:t.slice(0,100),content:s,sourceUrl:location.href,tags:['ChromeClipper']})}).then(function(){alert('Saved to BrandPilot Swipe File!');}).catch(function(){alert('Open BrandPilot to sync clip.');});})();`;
  }, []);

  const getVaultIcon = (type: VaultItem["type"]) => {
    switch (type) {
      case "media":
        return <ImageIcon className="w-4 h-4 text-sky-600 dark:text-sky-400" />;
      case "brand_kit":
        return <Palette className="w-4 h-4 text-purple-600 dark:text-purple-400" />;
      case "swipe":
        return <Bookmark className="w-4 h-4 text-amber-600 dark:text-amber-400" />;
      default:
        return <MessageSquareQuote className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
    }
  };

  const getVaultTypeLabel = (type: VaultItem["type"]) => {
    switch (type) {
      case "media":
        return "Media";
      case "brand_kit":
        return "Brand Kit";
      case "swipe":
        return "Swipe File";
      default:
        return "CTA Snippet";
    }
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
              <span className="text-foreground font-medium">Brand Voice &amp; Asset Vault</span>
            </div>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Brand Voice DNA &amp; Asset Vault
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Train AI to write in your exact cadence and organize reusable CTAs, media, and swipe inspiration.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeTab === "voice" ? (
              <button
                type="button"
                onClick={() => setShowVoiceWizard(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#5A54F9] hover:bg-[#4943E6] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>New Brand Voice</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setShowClipperModal(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-border bg-card hover:bg-muted text-xs font-semibold text-foreground transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Chrome className="w-3.5 h-3.5" />
                  <span>Browser Clipper</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowVaultWizard(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#5A54F9] hover:bg-[#4943E6] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add to Vault</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Clean 2-Tab Navigation */}
        <div className="flex items-center gap-2 border-b border-border/80">
          <button
            type="button"
            onClick={() => setActiveTab("voice")}
            className={`px-4 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === "voice"
                ? "border-[#5A54F9] text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Brand Voice DNA ({profiles.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("vault")}
            className={`px-4 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === "vault"
                ? "border-[#5A54F9] text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Asset &amp; Swipe Vault ({vaultItems.length})
          </button>
        </div>

        {loading ? (
          <div className="py-16 flex items-center justify-center text-xs text-muted-foreground gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Loading workspace voice &amp; assets...</span>
          </div>
        ) : activeTab === "voice" ? (
          <div className="space-y-6">
            {/* Active Voice Status Strip */}
            <section className="bg-card border border-border rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Global AI Writing Style
                  </span>
                  <h2 className="font-heading text-lg font-bold text-foreground mt-0.5">
                    {activeProfile ? activeProfile.name : "Standard Default Tone"}
                  </h2>
                </div>
                {activeProfile ? (
                  <button
                    type="button"
                    onClick={() => handleToggleActiveVoice(activeProfile)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
                  >
                    <Power className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Active in all Assist tools · Turn Off</span>
                  </button>
                ) : (
                  <span className="text-xs text-muted-foreground">
                    Activate a profile below to inject its cadence into every Assist studio.
                  </span>
                )}
              </div>

              {activeProfile && (
                <div className="pt-4 border-t border-border/60 grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
                  <div className="space-y-1.5">
                    <div className="font-semibold text-foreground">Summary &amp; Traits</div>
                    <p className="text-muted-foreground leading-relaxed">{activeProfile.summary}</p>
                    <div className="text-foreground font-medium pt-1">
                      {activeProfile.toneTraits.join(" · ")}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <div className="font-semibold text-foreground">Sentence Cadence</div>
                    <p className="text-muted-foreground leading-relaxed">{activeProfile.cadencePattern}</p>
                    <div className="text-muted-foreground pt-1">
                      <span className="font-medium text-foreground">Signature cues:</span>{" "}
                      {activeProfile.vocabularyCues.join(", ")}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <div className="font-semibold text-foreground">Sample Hook</div>
                    <p className="text-foreground/90 italic leading-relaxed">
                      &ldquo;{activeProfile.sampleHook}&rdquo;
                    </p>
                    <div className="text-muted-foreground pt-1">
                      <span className="font-medium text-foreground">Avoid:</span>{" "}
                      {activeProfile.avoidList.join(", ")}
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* Saved Voice Profiles List */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-foreground">Saved Voice Profiles</h3>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {profiles.length} total
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {profiles.map((profile) => (
                  <div
                    key={profile.id}
                    className={`bg-card rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-colors ${
                      profile.isActive ? "border-[#5A54F9]" : "border-border"
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-heading text-sm font-bold text-foreground">
                            {profile.name}
                          </div>
                          <div className="text-[11px] text-muted-foreground mt-0.5">
                            {profile.sourceLabel} · {profile.toneTraits.join(" · ")}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteVoice(profile.id)}
                          aria-label={`Delete ${profile.name}`}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-muted transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                        {profile.summary}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-border/60 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-muted-foreground truncate">
                        {profile.cadencePattern}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleToggleActiveVoice(profile)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                          profile.isActive
                            ? "bg-emerald-600 text-white"
                            : "bg-secondary hover:bg-muted text-foreground"
                        }`}
                      >
                        {profile.isActive && <Check className="w-3.5 h-3.5" />}
                        <span>{profile.isActive ? "Active" : "Set Active"}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        ) : (
          /* TAB 2: ASSET & SWIPE VAULT */
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {(
                  [
                    { id: "all", label: "All Items" },
                    { id: "snippet", label: "CTAs & Snippets" },
                    { id: "media", label: "Media & Screenshots" },
                    { id: "brand_kit", label: "Brand Kits" },
                    { id: "swipe", label: "Swipe File" },
                  ] as Array<{ id: VaultFilter; label: string }>
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setVaultFilter(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      vaultFilter === tab.id
                        ? "bg-foreground text-background"
                        : "bg-card border border-border text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <span className="text-xs text-muted-foreground tabular-nums">
                Showing {filteredVault.length} of {vaultItems.length}
              </span>
            </div>

            {filteredVault.length === 0 ? (
              <div className="bg-card border border-border rounded-2xl p-10 text-center space-y-3">
                <p className="text-sm font-semibold text-foreground">No items in this category yet</p>
                <p className="text-xs text-muted-foreground">
                  Save reusable CTAs, screenshots, or swipe inspiration so your team can insert them in one click.
                </p>
                <button
                  type="button"
                  onClick={() => setShowVaultWizard(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5A54F9] text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add First Item</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredVault.map((item) => (
                  <div
                    key={item.id}
                    className="bg-card border border-border rounded-2xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center shrink-0">
                            {getVaultIcon(item.type)}
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-foreground truncate">{item.title}</h3>
                            <div className="text-[11px] text-muted-foreground tabular-nums">
                              {getVaultTypeLabel(item.type)} · {item.platformTag || "all"} · Used {item.usageCount}×
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteVault(item.id)}
                          aria-label={`Delete ${item.title}`}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-muted transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {item.mediaUrl && (
                        <div className="rounded-xl overflow-hidden border border-border bg-secondary/40 h-32">
                          <img
                            src={item.mediaUrl}
                            alt={item.title}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).style.display = "none";
                            }}
                          />
                        </div>
                      )}

                      <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-line line-clamp-4">
                        {item.content}
                      </p>

                      {item.tags.length > 0 && (
                        <div className="text-[11px] text-muted-foreground">
                          {item.tags.map((t) => `#${t}`).join(" · ")}
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-border/60 flex items-center justify-between gap-2">
                      {item.sourceUrl ? (
                        <a
                          href={item.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Source</span>
                        </a>
                      ) : (
                        <span className="text-[11px] text-muted-foreground">Ready for any post</span>
                      )}

                      <button
                        type="button"
                        onClick={() => handleCopyVaultContent(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary hover:bg-muted text-xs font-semibold text-foreground transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy to Clipboard</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* 3-STEP GUIDED VOICE DNA WIZARD MODAL */}
      {showVoiceWizard && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl max-w-xl w-full p-6 shadow-xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <div className="text-[11px] font-semibold text-muted-foreground tabular-nums">
                  Step {voiceStep} of 3
                </div>
                <h2 className="font-heading text-lg font-bold text-foreground">
                  {voiceStep === 1 && "Choose Your Voice Source"}
                  {voiceStep === 2 && "Provide Writing Sample"}
                  {voiceStep === 3 && "Review Learned Brand Voice DNA"}
                </h2>
              </div>
              <button
                type="button"
                onClick={resetVoiceWizard}
                aria-label="Close wizard"
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {voiceStep === 1 && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1.5">
                    Voice Profile Name
                  </label>
                  <input
                    type="text"
                    value={voiceName}
                    onChange={(e) => setVoiceName(e.target.value)}
                    placeholder="e.g. Founder Direct, Agency Executive, Product Changelog"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-[#5A54F9]/40"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1.5">
                    Where should BrandPilot learn from?
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {[
                      {
                        id: "posts" as const,
                        title: "Past Top Posts",
                        desc: "Paste up to 20 LinkedIn or X posts",
                        icon: FileText,
                      },
                      {
                        id: "url" as const,
                        title: "Website URL",
                        desc: "Scan your homepage or blog",
                        icon: Globe,
                      },
                      {
                        id: "docs" as const,
                        title: "Product Docs",
                        desc: "Paste positioning or memo",
                        icon: Sparkles,
                      },
                    ].map((opt) => {
                      const Icon = opt.icon;
                      const selected = sourceType === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setSourceType(opt.id)}
                          className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                            selected
                              ? "border-[#5A54F9] bg-[#5A54F9]/8"
                              : "border-border hover:bg-muted/50"
                          }`}
                        >
                          <Icon className="w-4 h-4 text-[#5A54F9] mb-2" />
                          <div className="text-xs font-bold text-foreground">{opt.title}</div>
                          <div className="text-[11px] text-muted-foreground mt-0.5">{opt.desc}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setVoiceStep(2)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5A54F9] text-white text-xs font-semibold cursor-pointer"
                  >
                    <span>Next: Add Sample</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {voiceStep === 2 && (
              <div className="space-y-4">
                {sourceType === "url" ? (
                  <div>
                    <label className="block text-xs font-semibold text-foreground mb-1.5">
                      Public Website or Blog URL
                    </label>
                    <input
                      type="url"
                      value={websiteUrl}
                      onChange={(e) => setWebsiteUrl(e.target.value)}
                      placeholder="https://yourdomain.com/about"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-[#5A54F9]/40"
                    />
                    <p className="text-[11px] text-muted-foreground mt-1.5">
                      BrandPilot extracts copy directly from your page and distills tone, cadence, and vocabulary.
                    </p>
                  </div>
                ) : (
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-semibold text-foreground">
                        {sourceType === "posts"
                          ? "Paste 3–20 of your best past posts"
                          : "Paste product positioning or messaging docs"}
                      </label>
                      <button
                        type="button"
                        onClick={() => setRawSampleText(SAMPLE_POSTS_SNIPPET)}
                        className="text-[11px] font-semibold text-[#5A54F9] hover:underline cursor-pointer"
                      >
                        Insert example posts
                      </button>
                    </div>
                    <textarea
                      rows={8}
                      value={rawSampleText}
                      onChange={(e) => setRawSampleText(e.target.value)}
                      placeholder="Paste your writing here..."
                      className="w-full p-3.5 rounded-xl bg-background border border-border text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#5A54F9]/40"
                    />
                  </div>
                )}

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setVoiceStep(1)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    disabled={isAnalyzing}
                    onClick={handleAnalyzeVoice}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#5A54F9] hover:bg-[#4943E6] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {isAnalyzing ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Extracting DNA...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Analyze Voice DNA</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {voiceStep === 3 && analyzedResult && (
              <div className="space-y-4">
                <div className="rounded-xl bg-secondary/40 border border-border p-4 space-y-2.5 text-xs">
                  <div>
                    <div className="font-semibold text-foreground">Voice Summary</div>
                    <p className="text-muted-foreground mt-0.5">{analyzedResult.summary}</p>
                  </div>
                  <div>
                    <div className="font-semibold text-foreground">Tone &amp; Cadence</div>
                    <p className="text-muted-foreground mt-0.5">
                      {analyzedResult.toneTraits.join(" · ")} — {analyzedResult.cadencePattern}
                    </p>
                  </div>
                  <div>
                    <div className="font-semibold text-foreground">Generated Hook Preview</div>
                    <p className="italic text-foreground mt-0.5">&ldquo;{analyzedResult.sampleHook}&rdquo;</p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Editable AI Directive
                  </label>
                  <textarea
                    rows={3}
                    value={analyzedResult.directivePrompt}
                    onChange={(e) =>
                      setAnalyzedResult({ ...analyzedResult, directivePrompt: e.target.value })
                    }
                    className="w-full p-3 rounded-xl bg-background border border-border text-xs leading-relaxed"
                  />
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setVoiceStep(2)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Edit Sample</span>
                  </button>
                  <button
                    type="button"
                    disabled={isSavingVoice}
                    onClick={handleSaveVoiceProfile}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {isSavingVoice ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Check className="w-3.5 h-3.5" />
                    )}
                    <span>Save &amp; Activate Globally</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2-STEP VAULT ITEM WIZARD */}
      {showVaultWizard && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-5">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <div className="text-[11px] font-semibold text-muted-foreground tabular-nums">
                  Step {vaultStep} of 2
                </div>
                <h2 className="font-heading text-lg font-bold text-foreground">
                  {vaultStep === 1 ? "Select Asset Type" : "Asset Content & Tags"}
                </h2>
              </div>
              <button
                type="button"
                onClick={resetVaultWizard}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {vaultStep === 1 ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2.5">
                  {(
                    [
                      { id: "snippet", label: "CTA / Snippet", desc: "Reusable plugs & closing lines" },
                      { id: "swipe", label: "Swipe File", desc: "Hooks & post inspiration" },
                      { id: "media", label: "Media / Screenshot", desc: "Image URL & alt caption" },
                      { id: "brand_kit", label: "Brand Kit", desc: "Colors, fonts & visual rules" },
                    ] as Array<{ id: VaultItem["type"]; label: string; desc: string }>
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setVaultType(t.id)}
                      className={`p-3 rounded-xl border text-left cursor-pointer transition-colors ${
                        vaultType === t.id
                          ? "border-[#5A54F9] bg-[#5A54F9]/8"
                          : "border-border hover:bg-muted/50"
                      }`}
                    >
                      <div className="text-xs font-bold text-foreground">{t.label}</div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">{t.desc}</div>
                    </button>
                  ))}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">Title</label>
                  <input
                    type="text"
                    value={vaultTitle}
                    onChange={(e) => setVaultTitle(e.target.value)}
                    placeholder="e.g. Demo Call Booking CTA"
                    className="w-full px-3.5 py-2 rounded-xl bg-background border border-border text-sm"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setVaultStep(2)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5A54F9] text-white text-xs font-semibold cursor-pointer"
                  >
                    <span>Next</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Content / Notes
                  </label>
                  <textarea
                    rows={4}
                    value={vaultContent}
                    onChange={(e) => setVaultContent(e.target.value)}
                    placeholder="Paste your CTA copy, swipe hook, or brand kit instructions..."
                    className="w-full p-3 rounded-xl bg-background border border-border text-xs"
                  />
                </div>

                {vaultType === "media" && (
                  <div>
                    <label className="block text-xs font-semibold text-foreground mb-1">
                      Image / Screenshot URL
                    </label>
                    <input
                      type="url"
                      value={vaultMediaUrl}
                      onChange={(e) => setVaultMediaUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full px-3.5 py-2 rounded-xl bg-background border border-border text-xs"
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-foreground mb-1">Channel</label>
                    <select
                      value={vaultPlatform}
                      onChange={(e) => setVaultPlatform(e.target.value as SocialPlatform | "all")}
                      className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs"
                    >
                      <option value="all">All Platforms</option>
                      <option value="linkedin">LinkedIn</option>
                      <option value="x">X (Twitter)</option>
                      <option value="instagram">Instagram</option>
                      <option value="youtube">YouTube</option>
                      <option value="pinterest">Pinterest</option>
                      <option value="reddit">Reddit</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-foreground mb-1">
                      Tags (comma separated)
                    </label>
                    <input
                      type="text"
                      value={vaultTags}
                      onChange={(e) => setVaultTags(e.target.value)}
                      placeholder="CTA, Q4, Hooks"
                      className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setVaultStep(1)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    disabled={isSavingVault}
                    onClick={handleSaveVaultItem}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#5A54F9] text-white text-xs font-semibold cursor-pointer"
                  >
                    {isSavingVault ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                    <span>Save to Vault</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* BROWSER CLIPPER MODAL */}
      {showClipperModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-5">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h2 className="font-heading text-lg font-bold text-foreground">
                  Quick Swipe File Clipper
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Save great hooks from anywhere on the web straight into your BrandPilot Vault.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowClipperModal(false)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-secondary/40 border border-border p-4 space-y-2">
              <div className="text-xs font-semibold text-foreground">
                1. Drag this 1-Click Bookmarklet to your Chrome Bookmarks Bar
              </div>
              <div className="flex items-center gap-3">
                <a
                  href={bookmarkletHref}
                  onClick={(e) => {
                    e.preventDefault();
                    toast.info("Drag this button to your bookmarks bar, or test clipping right below.");
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#5A54F9] text-white text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>+ Clip to BrandPilot</span>
                </a>
                <span className="text-[11px] text-muted-foreground">
                  Highlight any post on LinkedIn or X and click your bookmark to save it here.
                </span>
              </div>
            </div>

            <div className="space-y-3 pt-1">
              <div className="text-xs font-semibold text-foreground">
                2. Or Quick-Clip an Inspiration URL Now
              </div>
              <input
                type="url"
                value={quickClipUrl}
                onChange={(e) => setQuickClipUrl(e.target.value)}
                placeholder="Source post URL (optional, e.g. https://x.com/...)"
                className="w-full px-3.5 py-2 rounded-xl bg-background border border-border text-xs"
              />
              <textarea
                rows={3}
                value={quickClipQuote}
                onChange={(e) => setQuickClipQuote(e.target.value)}
                placeholder="Paste the hook, outline, or post inspiration..."
                className="w-full p-3 rounded-xl bg-background border border-border text-xs"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleQuickClipSave}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-foreground text-background text-xs font-semibold cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save Clip to Vault</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
};

export default BrandVoiceVault;
