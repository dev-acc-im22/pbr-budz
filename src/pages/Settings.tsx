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
  Check, 
  Sparkles, 
  Clock, 
  Moon, 
  Sun, 
  Ghost, 
  LogOut, 
  ShieldCheck, 
  CheckCircle2,
  ExternalLink,
  BookOpen,
  ArrowRight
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
  const validInitialTab =
    initialTabParam === "channels" || initialTabParam === "preferences" || initialTabParam === "billing"
      ? initialTabParam
      : "profile";
  const [activeTab, setActiveTab] = useState<"profile" | "channels" | "preferences" | "billing">(validInitialTab);

  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam === "profile" || tabParam === "channels" || tabParam === "preferences" || tabParam === "billing") {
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

  return (
    <div className="min-h-screen bg-neutral-950 text-zinc-100 flex flex-col">
      <Navbar />

      <main className="flex-1 pt-24 pb-16 container mx-auto px-4 max-w-5xl">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-8 border-b border-white/10">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-extrabold text-2xl shadow-lg shadow-indigo-500/20">
              {name.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-extrabold text-white tracking-tight">Account & Platform Settings</h1>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  Pro Member
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-1">
                Manage your profile, connected channels, publishing cadence, and membership.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate("/pricing")}
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-zinc-200 hover:text-white border border-white/15 text-xs font-semibold flex items-center gap-2 transition-all"
            >
              <CreditCard className="w-3.5 h-3.5 text-indigo-400" />
              <span>View Pricing Plans</span>
            </button>
            <button
              onClick={handleLogout}
              className="px-4 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-red-400 border border-red-500/20 text-xs font-semibold flex items-center gap-2 transition-all"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log Out</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 border-b border-white/10 pb-0 mb-8 overflow-x-auto">
          <button
            onClick={() => setActiveTab("profile")}
            className={`flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 transition-all shrink-0 ${
              activeTab === "profile"
                ? "border-indigo-500 text-white font-bold"
                : "border-transparent text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <User className="w-4 h-4" />
            <span>Profile & Persona</span>
          </button>
          <button
            onClick={() => setActiveTab("channels")}
            className={`flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 transition-all shrink-0 ${
              activeTab === "channels"
                ? "border-indigo-500 text-white font-bold"
                : "border-transparent text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Share2 className="w-4 h-4" />
            <span>Connected Channels ({connectedCount}/6)</span>
          </button>
          <button
            onClick={() => setActiveTab("preferences")}
            className={`flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 transition-all shrink-0 ${
              activeTab === "preferences"
                ? "border-indigo-500 text-white font-bold"
                : "border-transparent text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>Publishing & Preferences</span>
          </button>
          <button
            onClick={() => setActiveTab("billing")}
            className={`flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 transition-all shrink-0 ${
              activeTab === "billing"
                ? "border-indigo-500 text-white font-bold"
                : "border-transparent text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>Plan & Invoices</span>
          </button>
        </div>

        {/* TAB 1: Profile & Persona */}
        {activeTab === "profile" && (
          <div className="grid md:grid-cols-3 gap-8">
            <div className="md:col-span-2">
              <form onSubmit={handleSaveProfile} className="bg-zinc-900/60 border border-white/10 rounded-2xl p-6 space-y-5">
                <h3 className="text-base font-bold text-white mb-2">Personal Information</h3>
                
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-white/10 bg-zinc-950 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-white/10 bg-zinc-950 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                    Target Timezone for Scheduling
                  </label>
                  <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-white/10 bg-zinc-950 text-sm text-zinc-300">
                    <Clock className="w-4 h-4 text-zinc-400 shrink-0" />
                    <select
                      value={timezone}
                      onChange={(e) => setTimezone(e.target.value)}
                      className="w-full bg-transparent outline-none text-sm text-zinc-100 cursor-pointer"
                    >
                      <option value="America/Los_Angeles (Pacific Time - GMT-7)" className="bg-zinc-950">
                        America/Los_Angeles (Pacific Time - GMT-7)
                      </option>
                      <option value="America/New_York (Eastern Time - GMT-4)" className="bg-zinc-950">
                        America/New_York (Eastern Time - GMT-4)
                      </option>
                      <option value="Europe/London (GMT+1)" className="bg-zinc-950">
                        Europe/London (GMT+1)
                      </option>
                      <option value="Asia/Tokyo (JST - GMT+9)" className="bg-zinc-950">
                        Asia/Tokyo (JST - GMT+9)
                      </option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                    Creator Persona & Voice Instructions
                  </label>
                  <textarea
                    rows={4}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-white/10 bg-zinc-950 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none leading-relaxed"
                    placeholder="Provide context about your niche, brand guidelines, and tone preferences..."
                  />
                  <p className="text-[11px] text-zinc-500 mt-1">
                    AI generation models will automatically reference this persona across all Assist tools.
                  </p>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md shadow-indigo-600/30 transition-all"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </div>

            {/* Side Card: Quick System Controls */}
            <div className="space-y-4">
              <div className="bg-zinc-900/60 border border-white/10 rounded-2xl p-5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-4">
                  App Appearance
                </h4>
                <div className="flex items-center justify-between py-2 border-b border-white/10">
                  <span className="text-xs font-medium text-zinc-300">Theme</span>
                  <button
                    type="button"
                    onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-white/10 hover:bg-white/15 text-zinc-200 border border-white/10 transition-colors"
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
                    <span className="text-xs font-medium text-zinc-300 block">Ghost Mode</span>
                    <span className="text-[10px] text-zinc-500">Offline simulation demo</span>
                  </div>
                  <button
                    type="button"
                    onClick={toggleMockMode}
                    className={`px-3 py-1 rounded-lg text-xs font-bold border transition-colors ${
                      isMockMode
                        ? "bg-purple-500/20 text-purple-300 border-purple-500/40"
                        : "bg-white/5 text-zinc-400 border-white/10 hover:text-white"
                    }`}
                  >
                    {isMockMode ? "Enabled" : "Off"}
                  </button>
                </div>
              </div>

              <div className="bg-zinc-900/60 border border-white/10 rounded-2xl p-5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">
                  Documentation & Support
                </h4>
                <p className="text-xs text-zinc-400 mb-3">
                  Read comprehensive documentation on multi-channel scheduling, viral hook analyzers, and auto-publishing.
                </p>
                <button
                  onClick={() => navigate("/docs")}
                  className="w-full py-2 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold flex items-center justify-center gap-2 border border-white/10 transition-colors"
                >
                  <BookOpen className="w-3.5 h-3.5 text-sky-400" />
                  <span>Browse Documentation</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Connected Channels */}
        {activeTab === "channels" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-white">Social Media Networks</h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Authenticate your social accounts so BrandPilot AI verifies ownership before scheduling and live publishing.
                </p>
              </div>
              <span
                className={`text-xs font-bold px-3 py-1 rounded-full border self-start sm:self-auto ${
                  connectedCount > 0
                    ? "text-emerald-400 bg-emerald-500/15 border-emerald-500/30"
                    : "text-amber-300 bg-amber-500/15 border-amber-500/30"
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
                    className="p-5 rounded-2xl border border-white/10 bg-zinc-900/60 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <div className="w-10 h-10 rounded-xl bg-zinc-950 border border-white/10 flex items-center justify-center shadow-md overflow-hidden">
                          {renderChannelIcon(c.id)}
                        </div>
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                            c.isConnected
                              ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                              : "bg-zinc-800 text-zinc-400 border-white/10"
                          }`}
                        >
                          {c.isConnected ? "Authenticated" : "Disconnected"}
                        </span>
                      </div>

                      <h4 className="text-sm font-bold text-white">{c.name}</h4>
                      <p className="text-xs text-zinc-300 mt-0.5 truncate">
                        {c.isConnected ? `${c.displayName} (${c.handle})` : "Not connected"}
                      </p>
                      <p className="text-[11px] text-zinc-500 mt-2">
                        {c.isConnected ? c.followerCount : "Authenticate to verify profile ownership"}
                      </p>
                    </div>

                    <div className="pt-4 mt-4 border-t border-white/10 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-zinc-400">{authLabel}</span>
                      <div className="flex items-center gap-2">
                        {c.isConnected ? (
                          <>
                            <button
                              type="button"
                              onClick={() => navigate(`/connect/${c.id}?next=/settings`)}
                              className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/15 text-zinc-200 border border-white/10 transition-all cursor-pointer"
                            >
                              Manage
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDisconnectChannel(c.id, c.name)}
                              className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-red-500/15 text-red-300 border border-red-500/30 hover:bg-red-500/25 transition-all cursor-pointer"
                            >
                              Disconnect
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => navigate(`/connect/${c.id}?next=/settings`)}
                            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/30 transition-all cursor-pointer"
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
          </div>
        )}

        {/* TAB 3: Preferences */}
        {activeTab === "preferences" && (
          <div className="max-w-3xl space-y-4">
            <h3 className="text-base font-bold text-white mb-2">Automation & Publishing Rules</h3>

            <div className="p-5 rounded-2xl border border-white/10 bg-zinc-900/60 flex items-center justify-between">
              <div>
                <div className="text-sm font-bold text-white">Smart Slot Timing (AI-Driven)</div>
                <p className="text-xs text-zinc-400 mt-1">
                  BrandPilot analyzes real-time audience peak activity hours and automatically suggests optimal publish slots.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const next = !smartScheduling;
                  setSmartScheduling(next);
                  void saveUserSettings({ smartScheduling: next });
                  toast.success(next ? "Smart Slot Timing enabled" : "Smart Slot Timing disabled");
                }}
                className={`w-12 h-7 rounded-full transition-colors relative shrink-0 ${
                  smartScheduling ? "bg-indigo-600" : "bg-zinc-800"
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white transition-transform absolute top-1 ${
                    smartScheduling ? "left-6" : "left-1"
                  }`}
                />
              </button>
            </div>

            <div className="p-5 rounded-2xl border border-white/10 bg-zinc-900/60 flex items-center justify-between">
              <div>
                <div className="text-sm font-bold text-white">Weekly Performance Digest</div>
                <p className="text-xs text-zinc-400 mt-1">
                  Receive an automated recap email detailing reach growth, viral hook ratings, and recommendations.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const next = !emailDigest;
                  setEmailDigest(next);
                  void saveUserSettings({ emailDigest: next });
                  toast.success(next ? "Weekly Performance Digest enabled" : "Weekly Performance Digest muted");
                }}
                className={`w-12 h-7 rounded-full transition-colors relative shrink-0 ${
                  emailDigest ? "bg-indigo-600" : "bg-zinc-800"
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white transition-transform absolute top-1 ${
                    emailDigest ? "left-6" : "left-1"
                  }`}
                />
              </button>
            </div>
          </div>
        )}

        {/* TAB 4: Plan & Billing */}
        {activeTab === "billing" && (
          <div className="max-w-3xl space-y-6">
            <div className="p-6 rounded-2xl border border-indigo-500/30 bg-indigo-500/10 relative overflow-hidden">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-500 flex items-center justify-center text-white">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">BrandPilot Pro Creator</h3>
                    <p className="text-xs text-zinc-400">Active annual subscription</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-2xl font-extrabold text-white">$29</span>
                  <span className="text-xs text-zinc-400">/month</span>
                </div>
              </div>

              <p className="text-xs text-zinc-300 leading-relaxed mb-5">
                Includes unlimited AI content generations, multi-channel calendar scheduling, first-comment automation, and viral hook algorithm analysis across LinkedIn, Instagram, X, YouTube, Pinterest, and Reddit.
              </p>

              <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-zinc-400">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Next renewal date: October 19, 2026</span>
                </div>
                <button
                  onClick={() => navigate("/pricing")}
                  className="px-4 py-2 rounded-xl bg-white text-zinc-950 hover:bg-zinc-200 font-bold text-xs transition-colors flex items-center gap-1.5 self-start sm:self-auto"
                >
                  <span>Change Plan</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="bg-zinc-900/60 border border-white/10 rounded-2xl p-6">
              <h4 className="text-sm font-bold text-white mb-4">Payment Method</h4>
              <div className="flex items-center justify-between p-3.5 rounded-xl border border-white/10 bg-zinc-950">
                <div className="flex items-center gap-3">
                  <CreditCard className="w-5 h-5 text-indigo-400" />
                  <div>
                    <p className="text-xs font-bold text-white">Mastercard ending in 4242</p>
                    <p className="text-[11px] text-zinc-500">Expires 12/28</p>
                  </div>
                </div>
                <span className="text-[11px] font-semibold text-emerald-400 bg-emerald-500/15 px-2.5 py-0.5 rounded-full border border-emerald-500/30">
                  Default
                </span>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default Settings;
