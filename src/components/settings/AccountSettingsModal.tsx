import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { 
  User, 
  Share2, 
  Sliders, 
  CreditCard, 
  Check, 
  Sparkles,
  Clock,
  X
} from "lucide-react";

interface AccountSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AccountSettingsModal = ({ isOpen, onClose }: AccountSettingsModalProps) => {
  const { user, login } = useAuth();
  const [activeTab, setActiveTab] = useState<"profile" | "channels" | "preferences" | "billing">("profile");

  // Profile Form State
  const [name, setName] = useState(user?.name || "Alex Vance");
  const [email, setEmail] = useState(user?.email || "alex.vance@brandpilot.ai");
  const [timezone, setTimezone] = useState("America/Los_Angeles (Pacific Time - GMT-7)");
  const [bio, setBio] = useState("Head of Growth @ BrandPilot. Building audience pipelines across 6 channels.");

  // Connected Channels State
  const [channels, setChannels] = useState([
    { id: "linkedin", name: "LinkedIn", handle: "@alexvance-growth", connected: true, followers: "24.8K", color: "#0A66C2" },
    { id: "instagram", name: "Instagram", handle: "@brandpilot.creator", connected: true, followers: "18.2K", color: "#E4405F" },
    { id: "x", name: "X (Twitter)", handle: "@brandpilot_ai", connected: true, followers: "14.5K", color: "#000000" },
    { id: "youtube", name: "YouTube", handle: "BrandPilot Studio", connected: true, followers: "8.9K", color: "#FF0000" },
    { id: "pinterest", name: "Pinterest", handle: "@brandpilot_pins", connected: true, followers: "5.1K", color: "#BD081C" },
    { id: "reddit", name: "Reddit", handle: "u/BrandPilotTeam", connected: true, followers: "3.4K karma", color: "#FF4500" },
  ]);

  // Preferences State
  const [smartScheduling, setSmartScheduling] = useState(true);
  const [emailDigest, setEmailDigest] = useState(true);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const toggleChannel = (id: string) => {
    setChannels((prev) =>
      prev.map((c) => {
        if (c.id === id) {
          const next = !c.connected;
          toast.success(next ? `Connected ${c.name}` : `Disconnected ${c.name}`);
          return { ...c, connected: next };
        }
        return c;
      })
    );
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    login({ name, email });
    toast.success("Account settings updated successfully!");
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: "spring", duration: 0.3 }}
            className="relative w-full max-w-2xl bg-zinc-950 border border-white/15 text-zinc-100 p-0 overflow-hidden shadow-2xl rounded-2xl z-10"
          >
            {/* Close Button */}
            <button
              onClick={onClose}
              className="absolute right-4 top-4 z-20 p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Modal Header */}
            <div className="p-6 border-b border-white/10 bg-zinc-900/50">
              <div className="flex items-center gap-3 mb-1">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-base shadow-md">
                  {name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="text-xl font-bold text-white flex items-center gap-2">
                    <span>Account Settings</span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                      Pro Member
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400">
                    Manage your personal profile, connected social channels, and scheduling preferences.
                  </p>
                </div>
              </div>

              {/* Navigation Tabs */}
              <div className="flex items-center gap-2 mt-5 border-b border-white/10 pb-0">
                <button
                  type="button"
                  onClick={() => setActiveTab("profile")}
                  className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold border-b-2 transition-all ${
                    activeTab === "profile"
                      ? "border-indigo-400 text-white font-bold"
                      : "border-transparent text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                  <span>Profile</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("channels")}
                  className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold border-b-2 transition-all ${
                    activeTab === "channels"
                      ? "border-indigo-400 text-white font-bold"
                      : "border-transparent text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Connected Channels</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("preferences")}
                  className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold border-b-2 transition-all ${
                    activeTab === "preferences"
                      ? "border-indigo-400 text-white font-bold"
                      : "border-transparent text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Preferences</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("billing")}
                  className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold border-b-2 transition-all ${
                    activeTab === "billing"
                      ? "border-indigo-400 text-white font-bold"
                      : "border-transparent text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Plan & Billing</span>
                </button>
              </div>
            </div>

            {/* Tab Body */}
            <div className="p-6 max-h-[60vh] overflow-y-auto space-y-5">
              {/* TAB 1: Profile */}
              {activeTab === "profile" && (
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                        Display Name
                      </label>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-white/10 bg-zinc-900 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                        Account Email
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-white/10 bg-zinc-900 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                      Publishing Timezone
                    </label>
                    <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-white/10 bg-zinc-900 text-sm text-zinc-300">
                      <Clock className="w-4 h-4 text-zinc-400 shrink-0" />
                      <select
                        value={timezone}
                        onChange={(e) => setTimezone(e.target.value)}
                        className="w-full bg-transparent outline-none text-sm text-zinc-100 cursor-pointer"
                      >
                        <option value="America/Los_Angeles (Pacific Time - GMT-7)" className="bg-zinc-900">
                          America/Los_Angeles (Pacific Time - GMT-7)
                        </option>
                        <option value="America/New_York (Eastern Time - GMT-4)" className="bg-zinc-900">
                          America/New_York (Eastern Time - GMT-4)
                        </option>
                        <option value="Europe/London (GMT+1)" className="bg-zinc-900">
                          Europe/London (GMT+1)
                        </option>
                        <option value="Asia/Tokyo (JST - GMT+9)" className="bg-zinc-900">
                          Asia/Tokyo (JST - GMT+9)
                        </option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                      Creator Bio & Tone Guidance
                    </label>
                    <textarea
                      rows={3}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-white/10 bg-zinc-900 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                      placeholder="Describe your persona or brand voice..."
                    />
                  </div>

                  <div className="pt-2 flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-4 py-2 text-xs font-semibold text-zinc-400 hover:text-white rounded-xl hover:bg-white/5 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md shadow-indigo-600/30 transition-all"
                    >
                      Save Profile
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 2: Connected Channels */}
              {activeTab === "channels" && (
                <div className="space-y-3">
                  <p className="text-xs text-zinc-400">
                    BrandPilot synchronizes your audience analytics, post queues, and scheduled publishing across all enabled channels.
                  </p>
                  <div className="grid sm:grid-cols-2 gap-3 pt-2">
                    {channels.map((c) => (
                      <div
                        key={c.id}
                        className="p-3.5 rounded-xl border border-white/10 bg-zinc-900/60 flex items-center justify-between"
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold shrink-0"
                            style={{ backgroundColor: c.color }}
                          >
                            {c.name.charAt(0)}
                          </div>
                          <div>
                            <div className="text-xs font-bold text-white flex items-center gap-1.5">
                              <span>{c.name}</span>
                              {c.connected && (
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                              )}
                            </div>
                            <div className="text-[11px] text-zinc-400">{c.handle}</div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleChannel(c.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                            c.connected
                              ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25"
                              : "bg-white/10 text-zinc-400 hover:text-white hover:bg-white/15"
                          }`}
                        >
                          {c.connected ? "Connected" : "Connect"}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 3: Preferences */}
              {activeTab === "preferences" && (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl border border-white/10 bg-zinc-900/40 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-white">Smart Slot Timing (AI Recommended)</div>
                      <div className="text-[11px] text-zinc-400">
                        Automatically schedules queued posts at peak engagement hours for each channel.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSmartScheduling(!smartScheduling)}
                      className={`w-11 h-6 rounded-full transition-colors relative ${
                        smartScheduling ? "bg-indigo-600" : "bg-zinc-800"
                      }`}
                    >
                      <div
                        className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-1 ${
                          smartScheduling ? "left-6" : "left-1"
                        }`}
                      />
                    </button>
                  </div>

                  <div className="p-4 rounded-xl border border-white/10 bg-zinc-900/40 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-white">Weekly Performance Digest</div>
                      <div className="text-[11px] text-zinc-400">
                        Receive weekly AI summaries with viral hook ratings and growth velocity.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEmailDigest(!emailDigest)}
                      className={`w-11 h-6 rounded-full transition-colors relative ${
                        emailDigest ? "bg-indigo-600" : "bg-zinc-800"
                      }`}
                    >
                      <div
                        className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-1 ${
                          emailDigest ? "left-6" : "left-1"
                        }`}
                      />
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 4: Billing & Plan */}
              {activeTab === "billing" && (
                <div className="space-y-4">
                  <div className="p-5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 relative overflow-hidden">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-indigo-400" />
                        <span className="text-sm font-bold text-white">BrandPilot Pro Creator</span>
                      </div>
                      <span className="text-xs font-extrabold text-indigo-300">$29 / month</span>
                    </div>
                    <p className="text-xs text-zinc-300 leading-relaxed mb-4">
                      Unlimited AI content generations, multi-channel automated calendar scheduling, first-comment sequencing, and viral algorithm simulator across all 6 networks.
                    </p>
                    <div className="flex items-center gap-4 text-[11px] text-zinc-400">
                      <span className="flex items-center gap-1 text-emerald-400">
                        <Check className="w-3.5 h-3.5" /> Next billing: Oct 19, 2026
                      </span>
                      <span>•</span>
                      <span>Mastercard ending in 4242</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
