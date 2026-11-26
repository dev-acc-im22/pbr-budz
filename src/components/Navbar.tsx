import { useState, useRef, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Menu, 
  X, 
  Sparkles, 
  Sun, 
  Moon, 
  Ghost, 
  LogOut, 
  BookOpen, 
  Settings, 
  User, 
  ChevronDown,
  Sliders,
  ChevronRight,
  CreditCard,
  Calendar,
  LayoutGrid,
  Database
} from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/Logo";
import { useTheme } from "@/components/ThemeProvider";
import { useAuth } from "@/contexts/AuthContext";
import { AccountSettingsModal } from "@/components/settings/AccountSettingsModal";
import { ChannelsNavbarDropdown, ChannelsMobileAccordion } from "@/components/channels/ChannelsNavbarDropdown";
import { isDemoContentEnabled, setDemoContentEnabled } from "@/services/firebaseService";

const assistTools = [
  { name: "LinkedIn Assist", path: "/linkedin-assist" },
  { name: "Instagram Assist", path: "/instagram-assist" },
  { name: "xAssist", path: "/x-assist" },
  { name: "YouTube Assist", path: "/youtube-assist" },
  { name: "Pinterest Assist", path: "/pinterest-assist" },
  { name: "Reddit Assist", path: "/reddit-assist" },
];

const publicNavLinks = [
  { name: "UI Preview", path: "/#interactive-demo" },
  { name: "Features", path: "/#features" },
  { name: "How It Works", path: "/#how-it-works" },
  { name: "Pricing", path: "/pricing" },
  { name: "FAQ", path: "/#faq" },
];

const Navbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [settingsDropdownOpen, setSettingsDropdownOpen] = useState(false);
  const [accountSettingsModalOpen, setAccountSettingsModalOpen] = useState(false);

  const settingsRef = useRef<HTMLDivElement>(null);

  const { theme, setTheme } = useTheme();
  const { isMockMode, toggleMockMode, isAuthenticated, logout, user } = useAuth();
  const [demoContentEnabled, setDemoContentState] = useState<boolean>(() => isDemoContentEnabled());
  const location = useLocation();
  const navigate = useNavigate();

  // Sync demo content toggle across tabs/components
  useEffect(() => {
    const syncDemoState = () => setDemoContentState(isDemoContentEnabled());
    window.addEventListener("brandpilot_demo_content_updated", syncDemoState);
    window.addEventListener("storage", syncDemoState);
    return () => {
      window.removeEventListener("brandpilot_demo_content_updated", syncDemoState);
      window.removeEventListener("storage", syncDemoState);
    };
  }, []);

  const handleToggleDemoContent = () => {
    const next = setDemoContentEnabled(!demoContentEnabled);
    setDemoContentState(next);
    toast.success(
      next
        ? "Demo content loaded into Scheduler & Library."
        : "Demo content hidden — showing your own posts only."
    );
  };

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(event.target as Node)) {
        setSettingsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Close menus on route change
  useEffect(() => {
    setMobileOpen(false);
    setSettingsDropdownOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    setSettingsDropdownOpen(false);
    logout();
    navigate("/");
  };

  const displayName = user?.name || "Creator";
  const displayEmail = user?.email || "creator@brandpilot.ai";
  const userInitial = displayName.charAt(0).toUpperCase();

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-50 bg-gradient-to-r from-black via-zinc-950 to-neutral-900 border-b border-white/10 shadow-lg shadow-black/40 backdrop-blur-xl">
        <div className="container mx-auto flex items-center justify-between py-3 px-4 lg:px-8">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 group shrink-0">
            <Logo className="h-8 w-8" />
            <span className="font-heading font-extrabold text-lg text-white tracking-tight">
              BrandPilot <span className="text-[#818cf8]">AI</span>
            </span>
          </Link>

          {/* LOGGED IN USER: Apps + Assist Strip + Schedule */}
          {isAuthenticated ? (
            <div className="hidden lg:flex items-center gap-2 py-1">
              <Link
                to="/apps"
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all border whitespace-nowrap shrink-0 ${
                  location.pathname === "/" ||
                  location.pathname === "/apps" ||
                  location.pathname === "/workspace"
                    ? "bg-white/15 text-white border-white/25 shadow-xs font-bold"
                    : "text-zinc-300 hover:text-white hover:bg-white/10 border-transparent hover:border-white/10"
                }`}
                title="Open BrandPilot Apps"
              >
                <LayoutGrid className="w-3.5 h-3.5 text-indigo-400" />
                <span>Apps</span>
              </Link>
              <div className="flex items-center bg-white/[0.07] border border-white/35 rounded-xl p-1 shadow-sm shadow-black/50 backdrop-blur-md overflow-x-auto">
                {assistTools.map((p) => {
                  const isActive = location.pathname === p.path;
                  return (
                    <Link
                      key={p.path}
                      to={p.path}
                      className="relative px-3 py-1.5 text-xs font-semibold transition-colors rounded-lg shrink-0"
                    >
                      {isActive && (
                        <motion.div
                          layoutId="nav-pill-active"
                          className="absolute inset-0 bg-white/15 shadow-xs rounded-lg border border-white/20"
                          transition={{ type: "spring", bounce: 0.2, duration: 0.5 }}
                        />
                      )}
                      <span
                        className={`relative z-10 ${
                          isActive ? "text-white font-bold" : "text-zinc-300 hover:text-white"
                        }`}
                      >
                        {p.name}
                      </span>
                    </Link>
                  );
                })}
              </div>
              <Link
                to="/schedule"
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all border whitespace-nowrap shrink-0 ${
                  location.pathname === "/schedule"
                    ? "bg-indigo-600/30 text-white border-indigo-500/40 shadow-xs font-bold"
                    : "text-zinc-300 hover:text-white hover:bg-white/10 border-transparent hover:border-white/10"
                }`}
                title="Schedule BrandPilot AI content across platforms"
              >
                <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                <span>Schedule</span>
              </Link>
            </div>
          ) : (
            /* UN-LOGGED-IN USER: Public Marketing Navigation */
            <div className="hidden lg:flex items-center gap-4">
              <ChannelsNavbarDropdown />
              {publicNavLinks.map((item) => {
                const isInternalRoute = item.path.startsWith("/") && !item.path.includes("#");
                return isInternalRoute ? (
                  <Link
                    key={item.name}
                    to={item.path}
                    className={`text-xs font-semibold transition-colors ${
                      location.pathname === item.path
                        ? "text-white font-bold"
                        : "text-zinc-300 hover:text-white"
                    }`}
                  >
                    {item.name}
                  </Link>
                ) : (
                  <a
                    key={item.name}
                    href={item.path}
                    className="text-xs font-semibold text-zinc-300 hover:text-white transition-colors"
                  >
                    {item.name}
                  </a>
                );
              })}
            </div>
          )}

          {/* Right Action Controls */}
          <div className="hidden lg:flex items-center gap-3 shrink-0">
            {/* Pricing Page Link (Only visible to non-logged-in public users; for logged-in users it is moved to the footer) */}
            {!isAuthenticated && (
              <Link
                to="/pricing"
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border text-xs font-semibold transition-all shadow-xs ${
                  location.pathname === "/pricing"
                    ? "bg-white/20 border-white/40 text-white font-bold"
                    : "bg-white/[0.08] hover:bg-white/[0.14] text-zinc-200 hover:text-white border-white/15"
                }`}
              >
                <CreditCard className="w-3.5 h-3.5 text-indigo-400" />
                <span>Pricing</span>
              </Link>
            )}

            {isAuthenticated ? (
              /* Settings Menu Trigger & Submenus: STRICTLY ONLY for Authenticated / Logged-in Users */
              <div className="relative" ref={settingsRef}>
                <button
                  type="button"
                  onClick={() => setSettingsDropdownOpen((prev) => !prev)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border transition-all text-xs font-semibold shadow-xs ${
                    settingsDropdownOpen
                      ? "bg-white/15 border-white/30 text-white"
                      : "bg-white/[0.08] hover:bg-white/[0.14] text-zinc-200 hover:text-white border-white/15"
                  }`}
                  aria-expanded={settingsDropdownOpen}
                  aria-haspopup="true"
                >
                  <div className="w-5 h-5 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                    {userInitial}
                  </div>
                  <Settings className="w-3.5 h-3.5 text-zinc-300" />
                  <span>Settings</span>
                  <ChevronDown
                    className={`w-3 h-3 text-zinc-400 transition-transform duration-200 ${
                      settingsDropdownOpen ? "rotate-180 text-white" : ""
                    }`}
                  />
                </button>

                {/* Submenu Dropdown */}
                <AnimatePresence>
                  {settingsDropdownOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.96 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 top-full mt-2 w-72 rounded-2xl border border-white/15 bg-zinc-950/95 backdrop-blur-2xl shadow-2xl p-2 z-50 text-zinc-200 divide-y divide-white/10"
                    >
                      {/* Submenu Header: Profile Summary */}
                      <div className="px-3 py-2.5 pb-3">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                            Signed in as
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                            Pro Active
                          </span>
                        </div>
                        <div className="text-xs font-bold text-white truncate">{displayName}</div>
                        <div className="text-[11px] text-zinc-400 truncate">{displayEmail}</div>
                      </div>

                      {/* Main Settings Submenus */}
                      <div className="py-1.5 space-y-0.5">
                        {/* 1. Dedicated Settings Page Route */}
                        <Link
                          to="/settings"
                          onClick={() => setSettingsDropdownOpen(false)}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-zinc-200 hover:text-white hover:bg-white/10 transition-colors group"
                        >
                          <div className="flex items-center gap-2.5">
                            <User className="w-4 h-4 text-indigo-400 group-hover:scale-105 transition-transform" />
                            <span>Account Settings</span>
                          </div>
                          <div className="flex items-center gap-1 text-[10px] text-zinc-400">
                            <span>Manage</span>
                            <ChevronRight className="w-3 h-3 text-zinc-500" />
                          </div>
                        </Link>

                        {/* Quick Modal Trigger */}
                        <button
                          type="button"
                          onClick={() => {
                            setSettingsDropdownOpen(false);
                            setAccountSettingsModalOpen(true);
                          }}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-zinc-200 hover:text-white hover:bg-white/10 transition-colors text-left group"
                        >
                          <div className="flex items-center gap-2.5">
                            <Sliders className="w-4 h-4 text-purple-400 group-hover:scale-105 transition-transform" />
                            <span>Quick Preferences</span>
                          </div>
                          <span className="text-[10px] text-zinc-400">Modal</span>
                        </button>

                        {/* 2. Docs Submenu */}
                        <Link
                          to="/docs"
                          onClick={() => setSettingsDropdownOpen(false)}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-zinc-200 hover:text-white hover:bg-white/10 transition-colors group"
                        >
                          <div className="flex items-center gap-2.5">
                            <BookOpen className="w-4 h-4 text-sky-400 group-hover:scale-105 transition-transform" />
                            <span>Documentation</span>
                          </div>
                          <span className="text-[10px] text-zinc-400">Guides</span>
                        </Link>
                      </div>

                      {/* Controls Submenus: Theme & Simulation */}
                      <div className="py-1.5 space-y-0.5">
                        {/* 3. Dark Mode / Light Mode Toggle Submenu */}
                        <div className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-zinc-200 hover:bg-white/5 transition-colors">
                          <div className="flex items-center gap-2.5">
                            {theme === "dark" ? (
                              <Moon className="w-4 h-4 text-amber-400" />
                            ) : (
                              <Sun className="w-4 h-4 text-amber-500" />
                            )}
                            <span>Appearance</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white/10 hover:bg-white/15 text-zinc-200 border border-white/10 transition-colors"
                          >
                            {theme === "dark" ? (
                              <>
                                <Moon className="w-3 h-3 text-amber-400" />
                                <span>Dark</span>
                              </>
                            ) : (
                              <>
                                <Sun className="w-3 h-3 text-amber-500" />
                                <span>Light</span>
                              </>
                            )}
                          </button>
                        </div>

                        {/* 4. Ghost Mode Toggle Submenu */}
                        <div className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-zinc-200 hover:bg-white/5 transition-colors">
                          <div className="flex items-center gap-2.5">
                            <Ghost className="w-4 h-4 text-purple-400" />
                            <span>Ghost Mode</span>
                          </div>
                          <button
                            type="button"
                            onClick={toggleMockMode}
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition-colors ${
                              isMockMode
                                ? "bg-purple-500/20 text-purple-300 border-purple-500/40"
                                : "bg-white/5 text-zinc-400 border-white/10 hover:text-white"
                            }`}
                          >
                            {isMockMode ? "Enabled" : "Off"}
                          </button>
                        </div>

                        {/* 5. Load Demo Content Toggle */}
                        <div className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-zinc-200 hover:bg-white/5 transition-colors">
                          <div className="flex items-center gap-2.5">
                            <Database className="w-4 h-4 text-emerald-400" />
                            <span>Load Demo Content</span>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={demoContentEnabled}
                            aria-label="Toggle Load Demo Content"
                            onClick={handleToggleDemoContent}
                            className="inline-flex items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 rounded-full"
                          >
                            <span
                              className={`text-[10px] font-bold uppercase tracking-wide ${
                                demoContentEnabled ? "text-emerald-400" : "text-zinc-500"
                              }`}
                            >
                              {demoContentEnabled ? "On" : "Off"}
                            </span>
                            <span
                              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors duration-200 ${
                                demoContentEnabled
                                  ? "bg-emerald-500 border-emerald-400/60"
                                  : "bg-white/10 border-white/15"
                              }`}
                            >
                              <span
                                className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform duration-200 ${
                                  demoContentEnabled ? "translate-x-[18px]" : "translate-x-[3px]"
                                }`}
                              />
                            </span>
                          </button>
                        </div>
                      </div>

                      {/* 5. Log Out Submenu */}
                      <div className="pt-1.5">
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-red-400 hover:text-red-300 hover:bg-red-500/15 transition-colors text-left"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>Log Out</span>
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              /* Unauthenticated View: Theme Toggle + Sign In / Start Free (NO Settings Menu) */
              <>
                <button
                  onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-zinc-300 hover:text-white hover:bg-white/10 transition-colors text-xs font-semibold"
                  aria-label="Toggle theme"
                >
                  {theme === "dark" ? (
                    <Sun className="h-4 w-4 text-amber-400" />
                  ) : (
                    <Moon className="h-4 w-4" />
                  )}
                  <span className="hidden xl:inline">{theme === "dark" ? "Light" : "Dark"}</span>
                </button>

                <div className="flex items-center gap-2">
                  <Link
                    to="/login"
                    className="px-4 py-2 rounded-xl text-zinc-300 hover:text-white text-xs font-bold hover:bg-white/10 transition-colors"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/create-account"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5A54F9] hover:bg-[#4842e8] text-white font-bold text-xs shadow-md shadow-indigo-500/30 transition-all"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Start Free</span>
                  </Link>
                </div>
              </>
            )}
          </div>

          {/* Mobile menu toggle */}
          <div className="flex items-center gap-2 lg:hidden">
            <button
              className="p-2 text-zinc-200 rounded-xl hover:bg-white/10"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Mobile menu dropdown */}
        {mobileOpen && (
          <div className="lg:hidden bg-gradient-to-r from-black via-zinc-950 to-neutral-900 border-t border-white/10 px-4 pb-6 pt-3 space-y-3">
            {isAuthenticated ? (
              /* Authenticated User Mobile Nav */
              <>
                <Link
                  to="/apps"
                  onClick={() => setMobileOpen(false)}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/[0.06] border border-white/15 text-white shadow-xs hover:bg-white/10 transition-colors text-left"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-[#5A54F9] flex items-center justify-center text-white shadow-xs shrink-0">
                      <LayoutGrid className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="block text-xs font-bold text-white">Apps</span>
                      <span className="block text-[10px] text-zinc-300">All BrandPilot AI Tools</span>
                    </div>
                  </div>
                </Link>

                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 px-3 py-1">
                    Assist Tools
                  </div>
                  <div className="space-y-1">
                    {assistTools.map((p) => (
                      <Link
                        key={p.path}
                        to={p.path}
                        onClick={() => setMobileOpen(false)}
                        className="block px-3.5 py-2.5 text-xs font-semibold text-zinc-200 rounded-xl hover:bg-white/10 transition-colors"
                      >
                        {p.name}
                      </Link>
                    ))}
                  </div>
                </div>

                <Link
                  to="/schedule"
                  onClick={() => setMobileOpen(false)}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-indigo-500/15 border border-indigo-500/35 text-white shadow-xs hover:bg-indigo-500/25 transition-colors text-left"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-indigo-500 flex items-center justify-center text-white shadow-xs shrink-0">
                      <Calendar className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="block text-xs font-bold text-white">Schedule</span>
                      <span className="block text-[10px] text-zinc-300">Multi-Platform Post Scheduler</span>
                    </div>
                  </div>
                </Link>

                <div className="pt-2 border-t border-white/10">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 px-3 py-1">
                    Settings & Account
                  </div>
                  <div className="space-y-1 mt-1">
                    <Link
                      to="/settings"
                      onClick={() => setMobileOpen(false)}
                      className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-semibold text-zinc-200 hover:text-white rounded-xl hover:bg-white/10 transition-colors text-left"
                    >
                      <div className="flex items-center gap-2.5">
                        <User className="w-4 h-4 text-indigo-400" />
                        <span>Account Settings</span>
                      </div>
                      <span className="text-[10px] text-zinc-400">Profile & Channels</span>
                    </Link>

                    <Link
                      to="/docs"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-semibold text-zinc-200 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
                    >
                      <BookOpen className="w-4 h-4 text-sky-400" />
                      <span>Documentation</span>
                    </Link>

                    <div className="flex items-center justify-between px-3.5 py-2.5 text-xs font-semibold text-zinc-200 rounded-xl">
                      <div className="flex items-center gap-2.5">
                        {theme === "dark" ? (
                          <Moon className="w-4 h-4 text-amber-400" />
                        ) : (
                          <Sun className="w-4 h-4 text-amber-500" />
                        )}
                        <span>Appearance</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                        className="px-2.5 py-1 rounded-lg text-xs font-bold bg-white/10 text-zinc-200 border border-white/10"
                      >
                        {theme === "dark" ? "Dark Mode" : "Light Mode"}
                      </button>
                    </div>

                    <div className="flex items-center justify-between px-3.5 py-2.5 text-xs font-semibold text-zinc-200 rounded-xl">
                      <div className="flex items-center gap-2.5">
                        <Ghost className="w-4 h-4 text-purple-400" />
                        <span>Ghost Mode</span>
                      </div>
                      <button
                        type="button"
                        onClick={toggleMockMode}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                          isMockMode
                            ? "bg-purple-500/20 text-purple-300 border-purple-500/40"
                            : "bg-white/5 text-zinc-400 border-white/10"
                        }`}
                      >
                        {isMockMode ? "Enabled" : "Off"}
                      </button>
                    </div>

                    <div className="flex items-center justify-between px-3.5 py-2.5 text-xs font-semibold text-zinc-200 rounded-xl">
                      <div className="flex items-center gap-2.5">
                        <Database className="w-4 h-4 text-emerald-400" />
                        <span>Load Demo Content</span>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={demoContentEnabled}
                        aria-label="Toggle Load Demo Content"
                        onClick={handleToggleDemoContent}
                        className="inline-flex items-center gap-2 cursor-pointer"
                      >
                        <span
                          className={`text-[11px] font-bold uppercase ${
                            demoContentEnabled ? "text-emerald-400" : "text-zinc-500"
                          }`}
                        >
                          {demoContentEnabled ? "On" : "Off"}
                        </span>
                        <span
                          className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors duration-200 ${
                            demoContentEnabled
                              ? "bg-emerald-500 border-emerald-400/60"
                              : "bg-white/10 border-white/15"
                          }`}
                        >
                          <span
                            className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform duration-200 ${
                              demoContentEnabled ? "translate-x-[18px]" : "translate-x-[3px]"
                            }`}
                          />
                        </span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-white/10">
                  <button
                    onClick={() => {
                      setMobileOpen(false);
                      handleLogout();
                    }}
                    className="w-full flex items-center justify-center gap-2 py-2.5 text-xs font-bold text-red-400 bg-red-500/15 rounded-xl hover:bg-red-500/25 border border-red-500/20 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Log Out</span>
                  </button>
                </div>
              </>
            ) : (
              /* Public un-logged-in mobile list */
              <>
                <div className="space-y-2">
                  <ChannelsMobileAccordion onItemClick={() => setMobileOpen(false)} />

                  <div className="space-y-1">
                    {publicNavLinks.map((item) => {
                      const isInternalRoute = item.path.startsWith("/") && !item.path.includes("#");
                      return isInternalRoute ? (
                        <Link
                          key={item.name}
                          to={item.path}
                          onClick={() => setMobileOpen(false)}
                          className="block px-3.5 py-2.5 text-xs font-semibold text-zinc-200 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
                        >
                          {item.name}
                        </Link>
                      ) : (
                        <a
                          key={item.name}
                          href={item.path}
                          onClick={() => setMobileOpen(false)}
                          className="block px-3.5 py-2.5 text-xs font-semibold text-zinc-200 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
                        >
                          {item.name}
                        </a>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-3 border-t border-white/10 space-y-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="block text-center px-4 py-2.5 rounded-xl border border-white/10 text-zinc-200 hover:text-white font-bold text-xs hover:bg-white/10"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/create-account"
                    onClick={() => setMobileOpen(false)}
                    className="block text-center px-4 py-3 rounded-xl bg-[#5A54F9] text-white font-bold text-xs shadow-lg shadow-indigo-500/30"
                  >
                    Start Free 14-Day Trial
                  </Link>
                </div>
              </>
            )}
          </div>
        )}
      </nav>

      {/* Interactive Account Settings Modal */}
      <AccountSettingsModal
        isOpen={accountSettingsModalOpen}
        onClose={() => setAccountSettingsModalOpen(false)}
      />
    </>
  );
};

export default Navbar;
