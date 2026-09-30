import { useState, useRef, useEffect, FC } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, Sparkles, Calendar, ArrowRight, X } from "lucide-react";
import {
  ChannelItem,
  CHANNELS_COLUMN_1,
  CHANNELS_COLUMN_2,
  CHANNELS_COLUMN_3,
  ALL_CHANNELS,
} from "./channelsData";

interface ChannelsNavbarDropdownProps {
  onSelectChannel?: (channel: ChannelItem) => void;
  className?: string;
  triggerClassName?: string;
}

export const ChannelsNavbarDropdown: FC<ChannelsNavbarDropdownProps> = ({
  onSelectChannel,
  className = "",
  triggerClassName = "",
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeModalChannel, setActiveModalChannel] = useState<ChannelItem | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [coords, setCoords] = useState<{ top: number; left: number }>({ top: 60, left: 160 });
  const navigate = useNavigate();

  const updatePosition = () => {
    if (buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      const dropdownWidth = Math.min(680, window.innerWidth - 32);
      // Align left with the button, but keep inside screen boundaries
      let left = rect.left - 20;
      if (left + dropdownWidth > window.innerWidth - 16) {
        left = window.innerWidth - dropdownWidth - 16;
      }
      if (left < 16) {
        left = 16;
      }
      setCoords({
        top: rect.bottom + 8,
        left,
      });
    }
  };

  const handleToggle = () => {
    if (!isOpen) {
      updatePosition();
      setIsOpen(true);
    } else {
      setIsOpen(false);
    }
  };

  // Re-adjust on resize or scroll
  useEffect(() => {
    if (isOpen) {
      updatePosition();
      window.addEventListener("resize", updatePosition);
      window.addEventListener("scroll", updatePosition, true);
      return () => {
        window.removeEventListener("resize", updatePosition);
        window.removeEventListener("scroll", updatePosition, true);
      };
    }
  }, [isOpen]);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
        setActiveModalChannel(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleChannelClick = (channel: ChannelItem) => {
    setIsOpen(false);
    if (onSelectChannel) {
      onSelectChannel(channel);
      return;
    }

    if (channel.route) {
      navigate(channel.route);
    } else {
      setActiveModalChannel(channel);
    }
  };

  return (
    <div className={`relative inline-block ${className}`}>
      {/* Navbar Trigger Button */}
      <button
        ref={buttonRef}
        type="button"
        onClick={handleToggle}
        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all outline-none cursor-pointer select-none ${
          isOpen
            ? "bg-white/15 text-white font-bold shadow-xs"
            : "text-zinc-300 hover:text-white hover:bg-white/10"
        } ${triggerClassName}`}
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        <span>Channels</span>
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform duration-200 ${
            isOpen ? "rotate-180 text-white" : "text-zinc-400"
          }`}
        />
      </button>

      {/* Render Dropdown as a Full Screen Overlay via Portal */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {isOpen && (
              <div className="fixed inset-0 z-[99990] overflow-hidden">
                {/* Backdrop Overlay - dims background & captures clicks to close */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="fixed inset-0 bg-black/40 backdrop-blur-[2px] cursor-default"
                  onClick={() => setIsOpen(false)}
                />

                {/* Floating Dropdown Card */}
                <motion.div
                  initial={{ opacity: 0, y: -8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.98 }}
                  transition={{ duration: 0.18, ease: "easeOut" }}
                  style={{
                    top: `${coords.top}px`,
                    left: `${coords.left}px`,
                  }}
                  className="fixed z-[99992] w-[680px] max-w-[calc(100vw-32px)] max-h-[calc(100vh-90px)] overflow-y-auto rounded-2xl border border-white/15 bg-[#16161a] p-5 shadow-2xl shadow-black/95 backdrop-blur-2xl text-white"
                >
                  {/* Top Bar with Title and Close Button */}
                  <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/10">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white uppercase tracking-wider">
                        All Supported Channels
                      </span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                        30 Platforms
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsOpen(false)}
                      className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                      title="Close menu"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* 3-Column Grid matching reference */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-1">
                    {/* Column 1 */}
                    <div className="flex flex-col space-y-1">
                      {CHANNELS_COLUMN_1.map((channel) => (
                        <ChannelRowItem
                          key={channel.id}
                          channel={channel}
                          onClick={() => handleChannelClick(channel)}
                        />
                      ))}
                    </div>

                    {/* Column 2 */}
                    <div className="flex flex-col space-y-1">
                      {CHANNELS_COLUMN_2.map((channel) => (
                        <ChannelRowItem
                          key={channel.id}
                          channel={channel}
                          onClick={() => handleChannelClick(channel)}
                        />
                      ))}
                    </div>

                    {/* Column 3 */}
                    <div className="flex flex-col space-y-1">
                      {CHANNELS_COLUMN_3.map((channel) => (
                        <ChannelRowItem
                          key={channel.id}
                          channel={channel}
                          onClick={() => handleChannelClick(channel)}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Subtle Footer with Quick Calendar Access */}
                  <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-zinc-400">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block animate-pulse" />
                      Multi-Platform Publishing Engine Active
                    </span>
                    <Link
                      to="/tools/scheduling-calendar"
                      onClick={() => setIsOpen(false)}
                      className="text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1 transition-colors"
                    >
                      <span>Open Unified Calendar</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* Action Dialog for Channels without dedicated assist page */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {activeModalChannel && (
              <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 bg-black/70 backdrop-blur-sm"
                  onClick={() => setActiveModalChannel(null)}
                />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 10 }}
                  className="relative z-10 w-full max-w-md rounded-2xl border border-white/15 bg-zinc-950 p-6 shadow-2xl text-white"
                >
                  <button
                    type="button"
                    onClick={() => setActiveModalChannel(null)}
                    className="absolute top-4 right-4 p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>

                  <div className="flex items-center gap-3 mb-4">
                    <activeModalChannel.icon size={36} className="w-9 h-9 shrink-0" />
                    <div>
                      <h3 className="text-lg font-bold text-white flex items-center gap-2">
                        {activeModalChannel.name}
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                          Scheduling Ready
                        </span>
                      </h3>
                      <p className="text-xs text-zinc-400">{activeModalChannel.description}</p>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-2 mb-5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-zinc-400">Channel Engine:</span>
                      <span className="font-semibold text-emerald-400">Queue & Dispatch Enabled</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-zinc-400">Audience Peak Detection:</span>
                      <span className="font-semibold text-white">Automated</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-zinc-400">Supported Formats:</span>
                      <span className="font-semibold text-white">Posts, Links & Media</span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveModalChannel(null);
                        navigate("/tools/scheduling-calendar");
                      }}
                      className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#5A54F9] hover:bg-[#4842e8] text-white font-bold text-xs shadow-lg shadow-indigo-500/25 transition-all cursor-pointer"
                    >
                      <Calendar className="w-4 h-4" />
                      <span>Open in Scheduling Calendar</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveModalChannel(null);
                        navigate("/pricing");
                      }}
                      className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-zinc-200 hover:text-white font-semibold text-xs border border-white/10 transition-all cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4 text-amber-400" />
                      <span>Unlock Multi-Account Connection</span>
                    </button>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
};

interface ChannelRowItemProps {
  channel: ChannelItem;
  onClick: () => void;
}

const ChannelRowItem: FC<ChannelRowItemProps> = ({ channel, onClick }) => {
  const Icon = channel.icon;

  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex items-center gap-2.5 w-full py-1.5 px-2 rounded-lg text-left hover:bg-white/[0.08] transition-all cursor-pointer"
    >
      <div className="shrink-0 group-hover:scale-105 transition-transform">
        <Icon size={20} className="w-5 h-5 rounded-sm" />
      </div>
      <span className="text-[13px] font-medium text-zinc-200 group-hover:text-white transition-colors truncate">
        {channel.name}
      </span>
      {channel.status === "active" && (
        <span className="ml-auto w-1.5 h-1.5 rounded-full bg-indigo-400 opacity-60 group-hover:opacity-100" />
      )}
    </button>
  );
};

export const ChannelsMobileAccordion: FC<{ onItemClick: () => void }> = ({ onItemClick }) => {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] overflow-hidden">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-semibold text-zinc-200 hover:text-white cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <span className="font-bold">Channels</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
            30 Platforms
          </span>
        </div>
        <ChevronDown
          className={`w-3.5 h-3.5 text-zinc-400 transition-transform ${
            isOpen ? "rotate-180 text-white" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="px-3 pb-3 pt-1 grid grid-cols-2 gap-1.5 max-h-72 overflow-y-auto">
          {ALL_CHANNELS.map((ch) => {
            const Icon = ch.icon;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => {
                  onItemClick();
                  if (ch.route) {
                    navigate(ch.route);
                  } else {
                    navigate("/tools/scheduling-calendar");
                  }
                }}
                className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-white/10 text-left transition-colors cursor-pointer"
              >
                <Icon size={18} className="shrink-0" />
                <span className="text-xs text-zinc-200 truncate">{ch.name}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
