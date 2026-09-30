import React, { useState, useEffect, useRef } from "react";
import {
  Sparkles,
  Plus,
  Radio,
  SlidersHorizontal,
  ChevronDown,
  ExternalLink,
  CheckCircle2,
  X,
  Clock,
  Users,
} from "lucide-react";
import {
  ConnectedChannel,
  SocialPlatformId,
  getConnectedChannels,
  toggleChannelConnection,
  updateChannelDetails,
} from "@/services/socialChannelsService";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

interface ConnectedChannelsBarProps {
  onScheduleForPlatform: (platformId: SocialPlatformId) => void;
  draftsCount: number;
  scheduledCount: number;
}

const ASSIST_TOOLS = [
  { id: "linkedin", name: "LinkedIn Assist", path: "/tools/linkedin-assist", icon: "in", color: "#0a66c2", desc: "Post writer, carousels & hook optimizer" },
  { id: "x", name: "X (Twitter) Assist", path: "/tools/x-assist", icon: "𝕏", color: "#0f1419", desc: "Viral thread maker & hook tester" },
  { id: "instagram", name: "Instagram Assist", path: "/tools/instagram-assist", icon: "IG", color: "#e1306c", desc: "Captions, hashtags & reel scripts" },
  { id: "youtube", name: "YouTube Assist", path: "/tools/youtube-assist", icon: "YT", color: "#ef4444", desc: "Video script outlines & SEO titles" },
  { id: "pinterest", name: "Pinterest Assist", path: "/tools/pinterest-assist", icon: "Pin", color: "#e60023", desc: "SEO pin copy & board blueprints" },
  { id: "reddit", name: "Reddit Assist", path: "/tools/reddit-assist", icon: "rd", color: "#ff4500", desc: "High-karma cases & AMA frameworks" },
];

export const ConnectedChannelsBar: React.FC<ConnectedChannelsBarProps> = ({
  onScheduleForPlatform,
  draftsCount,
  scheduledCount,
}) => {
  const navigate = useNavigate();
  const [channels, setChannels] = useState<ConnectedChannel[]>([]);
  const [showManageDrawer, setShowManageDrawer] = useState(false);
  const [showAssistMenu, setShowAssistMenu] = useState(false);
  const [editingPlatform, setEditingPlatform] = useState<SocialPlatformId | null>(null);
  const [editHandle, setEditHandle] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setChannels(getConnectedChannels());
    const handleUpdate = () => setChannels(getConnectedChannels());
    window.addEventListener("brandpilot_channels_updated", handleUpdate);
    return () => window.removeEventListener("brandpilot_channels_updated", handleUpdate);
  }, []);

  // Close assist menu on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowAssistMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const connectedCount = channels.filter((c) => c.isConnected).length;

  const handleToggle = (id: SocialPlatformId, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = toggleChannelConnection(id);
    setChannels(updated);
    const channel = updated.find((c) => c.id === id);
    if (channel?.isConnected) {
      toast.success(`${channel.name} connected successfully!`);
    } else {
      toast.info(`${channel?.name} disconnected.`);
    }
  };

  const handleSaveHandle = (id: SocialPlatformId) => {
    if (!editHandle.trim()) {
      setEditingPlatform(null);
      return;
    }
    const formatted = editHandle.startsWith("@") || editHandle.startsWith("u/") ? editHandle : `@${editHandle}`;
    const updated = updateChannelDetails(id, { handle: formatted, isConnected: true });
    setChannels(updated);
    setEditingPlatform(null);
    toast.success(`Updated handle for ${id}!`);
  };

  const getBadgeText = (id: SocialPlatformId) => {
    switch (id) {
      case "linkedin": return "in";
      case "instagram": return "IG";
      case "x": return "𝕏";
      case "youtube": return "YT";
      case "pinterest": return "Pin";
      case "reddit": return "rd";
    }
  };

  return (
    <div className="space-y-3">
      {/* Sleek Minimal Channel Bar */}
      <div className="bg-white border border-slate-200/80 rounded-2xl px-4 py-2.5 shadow-2xs flex items-center justify-between gap-3 flex-wrap">
        {/* Left: Channels summary & quick pills */}
        <div className="flex items-center gap-3 overflow-x-auto py-0.5 scrollbar-none">
          <div className="flex items-center gap-2 shrink-0 pr-2 border-r border-slate-100">
            <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Radio className="w-3.5 h-3.5" />
            </div>
            <div className="hidden sm:block">
              <span className="text-xs font-bold text-slate-800 block leading-tight">Channels</span>
              <span className="text-[10px] font-semibold text-emerald-600 block">
                {connectedCount}/6 Connected
              </span>
            </div>
          </div>

          {/* Channel interactive pills */}
          <div className="flex items-center gap-2">
            {channels.map((channel) => (
              <div
                key={channel.id}
                onClick={() => onScheduleForPlatform(channel.id)}
                className={`group flex items-center gap-2 px-2.5 py-1 rounded-xl border text-xs font-semibold cursor-pointer transition-all ${
                  channel.isConnected
                    ? "bg-slate-50/70 border-slate-200/80 hover:border-indigo-300 hover:bg-indigo-50/30 text-slate-800"
                    : "bg-slate-50/40 border-slate-200/40 text-slate-400 opacity-60 hover:opacity-90"
                }`}
                title={channel.isConnected ? `${channel.name} (${channel.handle}) - Click to schedule` : `${channel.name} (Disconnected)`}
              >
                <span
                  className="w-4 h-4 rounded-md flex items-center justify-center text-white text-[9px] font-bold shrink-0"
                  style={{ backgroundColor: channel.brandColor }}
                >
                  {getBadgeText(channel.id)}
                </span>
                <span className="text-[11px] font-medium hidden md:inline truncate max-w-[90px]">
                  {channel.name}
                </span>
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    channel.isConnected ? "bg-emerald-500 ring-2 ring-emerald-100" : "bg-slate-300"
                  }`}
                />
                <span className="text-[10px] text-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity hidden xl:inline font-bold">
                  +
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Right: AI Assist Dropdown + Channel Hub Button */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Subtle drafts badge if any exist */}
          {draftsCount > 0 && (
            <span className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200/60 text-[11px] font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
              {draftsCount} {draftsCount === 1 ? "draft" : "drafts"} ready
            </span>
          )}

          {/* AI Assist Menu */}
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setShowAssistMenu(!showAssistMenu)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-all flex items-center gap-1.5 shadow-2xs"
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              <span className="hidden sm:inline">AI Assist Tools</span>
              <span className="sm:hidden">Assist</span>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>

            {showAssistMenu && (
              <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl border border-slate-200 shadow-xl p-2 z-40 space-y-1 animate-in fade-in slide-in-from-top-2 duration-150">
                <div className="px-3 py-2 border-b border-slate-100">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Jump to Creator Assist
                  </span>
                  <span className="text-xs font-semibold text-slate-700">
                    Draft copy, carousels & scripts
                  </span>
                </div>
                <div className="space-y-0.5 pt-1">
                  {ASSIST_TOOLS.map((tool) => (
                    <button
                      key={tool.id}
                      onClick={() => {
                        setShowAssistMenu(false);
                        navigate(tool.path);
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-indigo-50/60 transition-colors flex items-center gap-2.5 group"
                    >
                      <span
                        className="w-6 h-6 rounded-lg flex items-center justify-center text-white text-[10px] font-bold shrink-0"
                        style={{ backgroundColor: tool.color }}
                      >
                        {tool.icon}
                      </span>
                      <div className="flex-1 min-w-0">
                        <span className="text-xs font-bold text-slate-800 group-hover:text-indigo-700 block truncate">
                          {tool.name}
                        </span>
                        <span className="text-[10px] text-slate-500 block truncate">
                          {tool.desc}
                        </span>
                      </div>
                      <ExternalLink className="w-3 h-3 text-slate-300 group-hover:text-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Channel Hub Drawer Toggle */}
          <button
            onClick={() => setShowManageDrawer(!showManageDrawer)}
            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all flex items-center gap-1.5 shadow-2xs ${
              showManageDrawer
                ? "bg-slate-900 text-white border-slate-900"
                : "border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300"
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Channel Hub</span>
            <span className="sm:hidden">Hub</span>
          </button>
        </div>
      </div>

      {/* Expanded Channel Hub Drawer (Clean, Non-Crammed View) */}
      {showManageDrawer && (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm space-y-4 animate-in fade-in slide-in-from-top-3 duration-200">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Channel Hub & Audience Insights</h3>
              <p className="text-xs text-slate-500">
                Connected account identities, peak posting windows, and direct fast-actions.
              </p>
            </div>
            <button
              onClick={() => setShowManageDrawer(false)}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {channels.map((channel) => (
              <div
                key={channel.id}
                className={`p-4 rounded-xl border transition-all ${
                  channel.isConnected
                    ? "bg-white border-slate-200 shadow-2xs"
                    : "bg-slate-50/60 border-slate-200/60 opacity-80"
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-8 h-8 rounded-xl flex items-center justify-center text-white text-xs font-bold shrink-0 shadow-xs"
                      style={{ backgroundColor: channel.brandColor }}
                    >
                      {getBadgeText(channel.id)}
                    </span>
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-slate-900 truncate">{channel.name}</h4>
                      {editingPlatform === channel.id ? (
                        <div className="flex items-center gap-1 mt-0.5">
                          <input
                            type="text"
                            value={editHandle}
                            onChange={(e) => setEditHandle(e.target.value)}
                            placeholder="@handle"
                            className="text-[11px] border border-slate-300 rounded px-1.5 py-0.5 w-24 outline-none"
                            autoFocus
                            onKeyDown={(e) => {
                              if (e.key === "Enter") handleSaveHandle(channel.id);
                              if (e.key === "Escape") setEditingPlatform(null);
                            }}
                          />
                          <button
                            onClick={() => handleSaveHandle(channel.id)}
                            className="text-[10px] font-bold text-indigo-600 hover:underline"
                          >
                            Save
                          </button>
                        </div>
                      ) : (
                        <span
                          onClick={() => {
                            setEditingPlatform(channel.id);
                            setEditHandle(channel.handle);
                          }}
                          className="text-[11px] text-slate-500 truncate block hover:text-indigo-600 cursor-pointer font-medium"
                          title="Click to edit handle"
                        >
                          {channel.handle} ✎
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={(e) => handleToggle(channel.id, e)}
                    className={`text-[10px] font-bold px-2.5 py-1 rounded-full transition-colors cursor-pointer shrink-0 ${
                      channel.isConnected
                        ? "bg-emerald-50 text-emerald-700 hover:bg-rose-50 hover:text-rose-700 border border-emerald-200"
                        : "bg-slate-100 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700 border border-slate-200"
                    }`}
                  >
                    {channel.isConnected ? "Connected" : "+ Connect"}
                  </button>
                </div>

                {/* Audience & Peak Time */}
                <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-50/80 p-2 rounded-lg border border-slate-100 mb-3">
                  <div>
                    <span className="text-slate-400 block text-[10px] font-medium flex items-center gap-1">
                      <Users className="w-2.5 h-2.5" /> Audience
                    </span>
                    <span className="font-bold text-slate-700 truncate block">
                      {channel.followerCount}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] font-medium flex items-center gap-1">
                      <Clock className="w-2.5 h-2.5 text-indigo-500" /> Peak Slot
                    </span>
                    <span className="font-bold text-indigo-700 truncate block">
                      {channel.peakSlots[0]?.time || "09:00 AM"}
                    </span>
                  </div>
                </div>

                {/* Quick actions */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setShowManageDrawer(false);
                      onScheduleForPlatform(channel.id);
                    }}
                    className="flex-1 py-1.5 px-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold transition-colors flex items-center justify-center gap-1 shadow-2xs"
                  >
                    <Plus className="w-3 h-3" /> Schedule
                  </button>
                  <button
                    onClick={() => navigate(channel.assistUrl)}
                    className="py-1.5 px-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-[11px] font-bold transition-colors flex items-center justify-center gap-1"
                    title={`Open ${channel.name} Assist tool`}
                  >
                    <Sparkles className="w-3 h-3 text-indigo-600" /> Assist
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
