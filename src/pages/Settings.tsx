import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/components/ThemeProvider";
import { toast } from "sonner";
import {
  User,
  Share2,
  Sliders,
  CreditCard,
  LayoutGrid,
  Sparkles,
  Clock,
  Moon,
  Sun,
  LogOut,
  CheckCircle2,
  BookOpen,
  ArrowRight,
} from "lucide-react";
import {
  ConnectedChannel,
  SocialPlatformId,
  defaultChannels,
  disconnectChannel,
  subscribeToConnectedChannels,
} from "@/services/socialChannelsService";
import { disconnectPlatformAccount, getUserSettings, saveUserSettings } from "@/services/firebaseService";
import {
  LinkedInIcon,
  XIcon,
  InstagramIcon,
  YouTubeIcon,
  PinterestIcon,
  RedditIcon,
} from "@/components/channels/ChannelIcons";

type SettingsTab = "all" | "profile" | "channels" | "preferences" | "billing";

const Settings = () => {
  const { user, isAuthenticated, login, logout, isMockMode, toggleMockMode } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Redirect unauthenticated users immediately
  useEffect(() => {
    if (!isAuthenticated) {
      toast.error("Please sign in to access Settings");
      navigate("/login");
    }
  }, [isAuthenticated, navigate]);

  const initialTabParam = searchParams.get("tab");
  const validInitialTab: SettingsTab =
    initialTabParam === "profile" ||
    initialTabParam === "channels" ||
    initialTabParam === "preferences" ||
    initialTabParam === "billing" ||
    initialTabParam === "all"
      ? initialTabParam
      : "all";
  const [activeTab, setActiveTab] = useState<SettingsTab>(validInitialTab);

  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (
      tabParam === "all" ||
      tabParam === "profile" ||
      tabParam === "channels" ||
      tabParam === "preferences" ||
      tabParam === "billing"
    ) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  // Profile Form State
  const [name, setName] = useState(user?.name || "Alex Vance");
  const [email, setEmail] = useState(user?.email || "alex.vance@brandpilot.ai");
  const [timezone, setTimezone] = useState("America/Los_Angeles (Pacific Time - GMT-7)");
  const [bio, setBio] = useState("Head of Growth @ BrandPilot. Scaling multi-channel presence across 6 networks.");

  // Connected Channels State (synced with real per-user channel authentication)
  const [channels, setChannels] = useState<ConnectedChannel[]>(defaultChannels);

  // Preferences State
  const [smartScheduling, setSmartScheduling] = useState(true);
  const [emailDigest, setEmailDigest] = useState(true);

  useEffect(() => {
    if (user?.name) setName(user.name);
    if (user?.email) setEmail(user.email);
  }, [user?.name, user?.email]);

  useEffect(() => {
    const loadSettings = async () => {
      const saved = await getUserSettings().catch(() => null);
      if (saved) {
        if (saved.timezone) setTimezone(saved.timezone);
        if (saved.bio !== undefined) setBio(saved.bio);
        if (saved.smartScheduling !== undefined) setSmartScheduling(saved.smartScheduling);
        if (saved.emailDigest !== undefined) setEmailDigest(saved.emailDigest);
      }
    };
    void loadSettings();
    const handleSync = () => {
      void loadSettings();
    };
    window.addEventListener("brandpilot_settings_updated", handleSync);
    return () => window.removeEventListener("brandpilot_settings_updated", handleSync);
  }, []);

  useEffect(() => {
    const unsub = subscribeToConnectedChannels(setChannels);
    return () => unsub();
  }, []);

  if (!isAuthenticated) {
    return null;
  }

  const connectedCount = channels.filter((c) => c.isConnected).length;

  const handleDisconnectChannel = async (platformId: SocialPlatformId, name: string) => {
    try {
      await disconnectPlatformAccount(platformId);
      await disconnectChannel(platformId);
      toast.info(`Disconnected ${name}`);
    } catch {
      toast.error(`Failed to disconnect ${name}`);
    }
  };

  const renderChannelIcon = (platform: SocialPlatformId) => {
    switch (platform) {
      case "linkedin": return <LinkedInIcon size={22} />;
      case "instagram": return <InstagramIcon size={22} />;
      case "x": return <XIcon size={22} />;
      case "youtube": return <YouTubeIcon size={22} />;
      case "pinterest": return <PinterestIcon size={22} />;
      case "reddit": return <RedditIcon size={22} />;
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    login({ name, email });
    await saveUserSettings({ timezone, bio, smartScheduling, emailDigest });
    toast.success("Account settings updated successfully!");
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const isAllView = activeTab === "all";

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col antialiased selection:bg-indigo-500/20">
      <Navbar />

      <main className="flex-1 pt-24 pb-16 container mx-auto px-4 max-w-5xl">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-6 border-b border-border/80">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#5A54F9] to-violet-600 flex items-center justify-center text-white font-extrabold text-2xl shadow-sm shrink-0">
              {name.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-extrabold text-foreground tracking-tight font-heading">
                  Account & Platform Settings
                </h1>
                <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  · Pro Member
                </span>
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                Manage your profile, connected channels, publishing cadence, and membership.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate("/pricing")}
              className="px-4 py-2 rounded-xl bg-card hover:bg-muted text-foreground border border-border text-xs font-semibold flex items-center gap-2 shadow-2xs transition-colors whitespace-nowrap cursor-pointer"
            >
              <CreditCard className="w-3.5 h-3.5 text-[#5A54F9]" />
              <span>View Pricing Plans</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 dark:bg-red-500/15 dark:hover:bg-red-500/25 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-500/20 text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log Out</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div
          role="tablist"
          aria-label="Settings sections"
          className="flex items-center gap-1 border-b border-border/80 pb-0 mb-8 overflow-x-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "all"}
            onClick={() => setActiveTab("all")}
            className={`flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 transition-all shrink-0 cursor-pointer ${
              activeTab === "all"
                ? "border-[#5A54F9] text-[#4338CA] dark:text-indigo-400 font-bold"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            <span>All</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "profile"}
            onClick={() => setActiveTab("profile")}
            className={`flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 transition-all shrink-0 cursor-pointer ${
              activeTab === "profile"
                ? "border-[#5A54F9] text-[#4338CA] dark:text-indigo-400 font-bold"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <User className="w-4 h-4" />
            <span>Profile & Persona</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "channels"}
            onClick={() => setActiveTab("channels")}
            className={`flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 transition-all shrink-0 cursor-pointer ${
              activeTab === "channels"
                ? "border-[#5A54F9] text-[#4338CA] dark:text-indigo-400 font-bold"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <Share2 className="w-4 h-4" />
            <span>Connected Channels ({connectedCount}/6)</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "preferences"}
            onClick={() => setActiveTab("preferences")}
            className={`flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 transition-all shrink-0 cursor-pointer ${
              activeTab === "preferences"
                ? "border-[#5A54F9] text-[#4338CA] dark:text-indigo-400 font-bold"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>Publishing & Preferences</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "billing"}
            onClick={() => setActiveTab("billing")}
            className={`flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 transition-all shrink-0 cursor-pointer ${
              activeTab === "billing"
                ? "border-[#5A54F9] text-[#4338CA] dark:text-indigo-400 font-bold"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>Plan & Invoices</span>
          </button>
        </div>

        <div className="space-y-10">
          {/* SECTION 1: Profile & Persona */}
          {(isAllView || activeTab === "profile") && (
            <section aria-label="Profile & Persona" className="space-y-4">
              {isAllView && (
                <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono font-bold text-[#5A54F9] tabular-nums">
                      01
                    </span>
                    <h2 className="text-sm font-bold text-foreground font-heading">
                      Profile & Persona
                    </h2>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    Account identity & AI brand instructions
                  </span>
                </div>
              )}

              <div className="grid md:grid-cols-3 gap-6">
                <div className="md:col-span-2">
                  <form
                    onSubmit={handleSaveProfile}
                    className="bg-card border border-border/80 rounded-2xl p-6 shadow-xs space-y-5"
                  >
                    <h3 className="text-base font-bold text-foreground">Personal Information</h3>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-foreground mb-1.5">
                          Full Name
                        </label>
                        <input
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-[#5A54F9]/40 focus:border-[#5A54F9]"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-foreground mb-1.5">
                          Email Address
                        </label>
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-[#5A54F9]/40 focus:border-[#5A54F9]"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-foreground mb-1.5">
                        Target Timezone for Scheduling
                      </label>
                      <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground">
                        <Clock className="w-4 h-4 text-muted-foreground shrink-0" />
                        <select
                          value={timezone}
                          onChange={(e) => setTimezone(e.target.value)}
                          className="w-full bg-transparent outline-none text-sm text-foreground cursor-pointer"
                        >
                          <option value="America/Los_Angeles (Pacific Time - GMT-7)">
                            America/Los_Angeles (Pacific Time - GMT-7)
                          </option>
                          <option value="America/New_York (Eastern Time - GMT-4)">
                            America/New_York (Eastern Time - GMT-4)
                          </option>
                          <option value="Europe/London (GMT+1)">
                            Europe/London (GMT+1)
                          </option>
                          <option value="Asia/Tokyo (JST - GMT+9)">
                            Asia/Tokyo (JST - GMT+9)
                          </option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-foreground mb-1.5">
                        Creator Persona & Voice Instructions
                      </label>
                      <textarea
                        rows={4}
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#5A54F9]/40 focus:border-[#5A54F9] resize-none leading-relaxed"
                        placeholder="Provide context about your niche, brand guidelines, and tone preferences..."
                      />
                      <p className="text-[11px] text-muted-foreground mt-1.5">
                        AI generation models will automatically reference this persona across all Assist tools.
                      </p>
                    </div>

                    <div className="pt-2 flex justify-end">
                      <button
                        type="submit"
                        className="px-6 py-2.5 rounded-xl bg-[#5A54F9] hover:bg-[#4842e8] text-white font-bold text-xs shadow-sm transition-colors cursor-pointer"
                      >
                        Save Changes
                      </button>
                    </div>
                  </form>
                </div>

                {/* Side Card: Quick System Controls */}
                <div className="space-y-4">
                  <div className="bg-card border border-border/80 rounded-2xl p-5 shadow-xs">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-4">
                      App Appearance
                    </h4>
                    <div className="flex items-center justify-between py-2 border-b border-border/60">
                      <span className="text-xs font-medium text-foreground">Theme</span>
                      <button
                        type="button"
                        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-muted hover:bg-muted/80 text-foreground border border-border transition-colors cursor-pointer"
                      >
                        {theme === "dark" ? (
                          <>
                            <Moon className="w-3.5 h-3.5 text-amber-400" />
                            <span>Dark</span>
                          </>
                        ) : (
                          <>
                            <Sun className="w-3.5 h-3.5 text-amber-500" />
                            <span>Light</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="flex items-center justify-between py-2 pt-3">
                      <div>
                        <span className="text-xs font-medium text-foreground block">Ghost Mode</span>
                        <span className="text-[11px] text-muted-foreground">Offline simulation demo</span>
                      </div>
                      <button
                        type="button"
                        onClick={toggleMockMode}
                        className={`px-3 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                          isMockMode
                            ? "bg-purple-50 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-500/40"
                            : "bg-muted text-muted-foreground border-border hover:text-foreground"
                        }`}
                      >
                        {isMockMode ? "Enabled" : "Off"}
                      </button>
                    </div>
                  </div>

                  <div className="bg-card border border-border/80 rounded-2xl p-5 shadow-xs">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
                      Documentation & Support
                    </h4>
                    <p className="text-xs text-muted-foreground mb-3 leading-relaxed">
                      Read comprehensive documentation on multi-channel scheduling, viral hook analyzers, and auto-publishing.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate("/docs")}
                      className="w-full py-2 px-3 rounded-xl bg-muted hover:bg-muted/80 text-foreground text-xs font-semibold flex items-center justify-center gap-2 border border-border transition-colors cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-[#5A54F9]" />
                      <span>Browse Documentation</span>
                    </button>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* SECTION 2: Connected Channels */}
          {(isAllView || activeTab === "channels") && (
            <section aria-label="Connected Channels" className="space-y-5">
              {isAllView && (
                <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono font-bold text-[#5A54F9] tabular-nums">
                      02
                    </span>
                    <h2 className="text-sm font-bold text-foreground font-heading">
                      Connected Channels
                    </h2>
                  </div>
                  <span className="text-xs font-semibold text-muted-foreground tabular-nums">
                    {connectedCount} of 6 authenticated
                  </span>
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-foreground">Social Media Networks</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Authenticate your social accounts so BrandPilot AI verifies ownership before scheduling and live publishing.
                  </p>
                </div>
                <span
                  className={`text-xs font-bold px-3 py-1 rounded-lg border self-start sm:self-auto tabular-nums ${
                    connectedCount > 0
                      ? "text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-500/30"
                      : "text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/15 border-amber-200 dark:border-amber-500/30"
                  }`}
                >
                  {connectedCount} of 6 Authenticated
                </span>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {channels.map((c) => {
                  const authLabel = !c.isConnected
                    ? "Not linked"
                    : c.authMethod === "oauth"
                    ? "OAuth 2.0"
                    : c.isLiveApiConnected
                    ? "Live API Token"
                    : "Verified Account";

                  return (
                    <div
                      key={c.id}
                      className="p-5 rounded-2xl border border-border/80 bg-card shadow-xs flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <div className="w-10 h-10 rounded-xl bg-muted/50 border border-border/70 flex items-center justify-center shadow-2xs overflow-hidden">
                            {renderChannelIcon(c.id)}
                          </div>
                          <span
                            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-md border ${
                              c.isConnected
                                ? "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30"
                                : "bg-muted text-muted-foreground border-border"
                            }`}
                          >
                            {c.isConnected ? "Authenticated" : "Disconnected"}
                          </span>
                        </div>

                        <h4 className="text-sm font-bold text-foreground">{c.name}</h4>
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">
                          {c.isConnected ? `${c.displayName} (${c.handle})` : "Not connected"}
                        </p>
                        <p className="text-[11px] text-muted-foreground/80 mt-2">
                          {c.isConnected ? c.followerCount : "Authenticate to verify profile ownership"}
                        </p>
                      </div>

                      <div className="pt-4 mt-4 border-t border-border/60 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-muted-foreground">{authLabel}</span>
                        <div className="flex items-center gap-2">
                          {c.isConnected ? (
                            <>
                              <button
                                type="button"
                                onClick={() => navigate(`/connect/${c.id}?next=/settings`)}
                                className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-muted hover:bg-muted/80 text-foreground border border-border transition-colors cursor-pointer"
                              >
                                Manage
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDisconnectChannel(c.id, c.name)}
                                className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-red-50 hover:bg-red-100 dark:bg-red-500/15 text-red-600 dark:text-red-300 border border-red-200 dark:border-red-500/30 transition-colors cursor-pointer"
                              >
                                Disconnect
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => navigate(`/connect/${c.id}?next=/settings`)}
                              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#5A54F9] hover:bg-[#4842e8] text-white shadow-xs transition-colors cursor-pointer"
                            >
                              Authenticate
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* SECTION 3: Publishing & Preferences */}
          {(isAllView || activeTab === "preferences") && (
            <section aria-label="Publishing & Preferences" className="space-y-4">
              {isAllView && (
                <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono font-bold text-[#5A54F9] tabular-nums">
                      03
                    </span>
                    <h2 className="text-sm font-bold text-foreground font-heading">
                      Publishing & Preferences
                    </h2>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    Automation & cadence controls
                  </span>
                </div>
              )}

              <div className={isAllView ? "space-y-4" : "max-w-3xl space-y-4"}>
                <h3 className="text-base font-bold text-foreground">Automation & Publishing Rules</h3>

                <div className="p-5 rounded-2xl border border-border/80 bg-card shadow-xs flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-bold text-foreground">
                      Smart Slot Timing (AI-Driven)
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      BrandPilot analyzes real-time audience peak activity hours and automatically suggests optimal publish slots.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={smartScheduling}
                    aria-label="Toggle Smart Slot Timing"
                    onClick={() => {
                      const next = !smartScheduling;
                      setSmartScheduling(next);
                      void saveUserSettings({ smartScheduling: next });
                      toast.success(next ? "Smart Slot Timing enabled" : "Smart Slot Timing disabled");
                    }}
                    className={`w-12 h-7 rounded-full transition-colors relative shrink-0 cursor-pointer ${
                      smartScheduling ? "bg-[#5A54F9]" : "bg-slate-200 dark:bg-zinc-700"
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white shadow-xs transition-transform absolute top-1 ${
                        smartScheduling ? "left-6" : "left-1"
                      }`}
                    />
                  </button>
                </div>

                <div className="p-5 rounded-2xl border border-border/80 bg-card shadow-xs flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-bold text-foreground">
                      Weekly Performance Digest
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Receive an automated recap email detailing reach growth, viral hook ratings, and recommendations.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={emailDigest}
                    aria-label="Toggle Weekly Performance Digest"
                    onClick={() => {
                      const next = !emailDigest;
                      setEmailDigest(next);
                      void saveUserSettings({ emailDigest: next });
                      toast.success(next ? "Weekly Performance Digest enabled" : "Weekly Performance Digest muted");
                    }}
                    className={`w-12 h-7 rounded-full transition-colors relative shrink-0 cursor-pointer ${
                      emailDigest ? "bg-[#5A54F9]" : "bg-slate-200 dark:bg-zinc-700"
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white shadow-xs transition-transform absolute top-1 ${
                        emailDigest ? "left-6" : "left-1"
                      }`}
                    />
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* SECTION 4: Plan & Invoices */}
          {(isAllView || activeTab === "billing") && (
            <section aria-label="Plan & Invoices" className="space-y-4">
              {isAllView && (
                <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono font-bold text-[#5A54F9] tabular-nums">
                      04
                    </span>
                    <h2 className="text-sm font-bold text-foreground font-heading">
                      Plan & Invoices
                    </h2>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    Membership & billing method
                  </span>
                </div>
              )}

              <div className={isAllView ? "space-y-6" : "max-w-3xl space-y-6"}>
                <div className="p-6 rounded-2xl border border-indigo-200/90 dark:border-indigo-500/30 bg-gradient-to-br from-indigo-50/90 via-card to-violet-50/60 dark:from-indigo-500/15 dark:via-zinc-900 dark:to-violet-500/10 shadow-xs relative overflow-hidden">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#5A54F9] flex items-center justify-center text-white shrink-0">
                        <Sparkles className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-foreground">BrandPilot Pro Creator</h3>
                        <p className="text-xs text-muted-foreground">Active annual subscription</p>
                      </div>
                    </div>
                    <div className="text-left sm:text-right">
                      <span className="text-2xl font-extrabold text-foreground tabular-nums">$29</span>
                      <span className="text-xs text-muted-foreground">/month</span>
                    </div>
                  </div>

                  <p className="text-xs text-muted-foreground leading-relaxed mb-5">
                    Includes unlimited AI content generations, multi-channel calendar scheduling, first-comment automation, and viral hook algorithm analysis across LinkedIn, Instagram, X, YouTube, Pinterest, and Reddit.
                  </p>

                  <div className="pt-4 border-t border-indigo-200/70 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span>Next renewal date: October 19, 2026</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate("/pricing")}
                      className="px-4 py-2 rounded-xl bg-[#5A54F9] hover:bg-[#4842e8] text-white font-bold text-xs transition-colors flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
                    >
                      <span>Change Plan</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="bg-card border border-border/80 rounded-2xl p-6 shadow-xs">
                  <h4 className="text-sm font-bold text-foreground mb-4">Payment Method</h4>
                  <div className="flex items-center justify-between p-3.5 rounded-xl border border-border/80 bg-muted/40">
                    <div className="flex items-center gap-3">
                      <CreditCard className="w-5 h-5 text-[#5A54F9]" />
                      <div>
                        <p className="text-xs font-bold text-foreground">Mastercard ending in 4242</p>
                        <p className="text-[11px] text-muted-foreground">Expires 12/28</p>
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/15 px-2.5 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-500/30">
                      Default
                    </span>
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Settings;
