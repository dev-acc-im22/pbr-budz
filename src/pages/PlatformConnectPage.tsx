import React, { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate, useSearchParams, Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useAuth } from "@/contexts/AuthContext";
import {
  ConnectedChannel,
  SocialPlatformId,
  authenticateChannel,
  disconnectChannel,
  subscribeToConnectedChannels,
} from "@/services/socialChannelsService";
import {
  disconnectPlatformAccount,
  fetchPlatformOAuthUrl,
} from "@/services/firebaseService";
import {
  LinkedInIcon,
  XIcon,
  InstagramIcon,
  YouTubeIcon,
  PinterestIcon,
  RedditIcon,
} from "@/components/channels/ChannelIcons";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Loader2,
  LogOut,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import {
  fetchOAuthStatus,
  refreshPlatformOAuth,
  type PlatformOAuthStatus,
  type SocialPlatform,
} from "@/services/growthService";
import { toast } from "sonner";

interface PlatformMeta {
  id: SocialPlatformId;
  name: string;
  assistName: string;
  assistPath: string;
  buttonClass: string;
  developerPortalUrl: string;
  developerPortalLabel: string;
}

const PLATFORM_META: Record<SocialPlatformId, PlatformMeta> = {
  linkedin: {
    id: "linkedin",
    name: "LinkedIn",
    assistName: "LinkedIn Assist",
    assistPath: "/linkedin-assist",
    buttonClass: "bg-[#0A66C2] hover:bg-[#08529e] text-white",
    developerPortalUrl: "https://www.linkedin.com/developers/apps",
    developerPortalLabel: "LinkedIn Developer Portal",
  },
  instagram: {
    id: "instagram",
    name: "Instagram",
    assistName: "Instagram Assist",
    assistPath: "/instagram-assist",
    buttonClass:
      "bg-gradient-to-r from-[#f09433] via-[#dc2743] to-[#bc1888] hover:opacity-95 text-white",
    developerPortalUrl: "https://developers.facebook.com/apps",
    developerPortalLabel: "Meta for Developers",
  },
  x: {
    id: "x",
    name: "X",
    assistName: "xAssist",
    assistPath: "/x-assist",
    buttonClass:
      "bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-zinc-100 dark:hover:bg-zinc-200 dark:text-zinc-900",
    developerPortalUrl: "https://developer.x.com/en/portal/dashboard",
    developerPortalLabel: "X Developer Portal",
  },
  youtube: {
    id: "youtube",
    name: "YouTube",
    assistName: "YouTube Assist",
    assistPath: "/youtube-assist",
    buttonClass: "bg-[#FF0000] hover:bg-[#d90000] text-white",
    developerPortalUrl: "https://console.cloud.google.com/apis/credentials",
    developerPortalLabel: "Google Cloud Console",
  },
  pinterest: {
    id: "pinterest",
    name: "Pinterest",
    assistName: "Pinterest Assist",
    assistPath: "/pinterest-assist",
    buttonClass: "bg-[#BD081C] hover:bg-[#9c0617] text-white",
    developerPortalUrl: "https://developers.pinterest.com/apps/",
    developerPortalLabel: "Pinterest Developers",
  },
  reddit: {
    id: "reddit",
    name: "Reddit",
    assistName: "Reddit Assist",
    assistPath: "/reddit-assist",
    buttonClass: "bg-[#FF4500] hover:bg-[#e03d00] text-white",
    developerPortalUrl: "https://www.reddit.com/prefs/apps",
    developerPortalLabel: "Reddit App Preferences",
  },
};

const VALID_IDS: SocialPlatformId[] = [
  "linkedin",
  "instagram",
  "x",
  "youtube",
  "pinterest",
  "reddit",
];

const renderBrandIcon = (platform: SocialPlatformId, size = 32) => {
  switch (platform) {
    case "linkedin":
      return <LinkedInIcon size={size} />;
    case "instagram":
      return <InstagramIcon size={size} />;
    case "x":
      return <XIcon size={size} />;
    case "youtube":
      return <YouTubeIcon size={size} />;
    case "pinterest":
      return <PinterestIcon size={size} />;
    case "reddit":
      return <RedditIcon size={size} />;
  }
};

const sanitizeNextPath = (rawNext: string | null, fallback: string): string => {
  if (!rawNext || !rawNext.startsWith("/") || rawNext.startsWith("//")) {
    return fallback;
  }
  return rawNext;
};

const PlatformConnectPage: React.FC = () => {
  const { platform: paramPlatform } = useParams<{ platform: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const platformId: SocialPlatformId = useMemo(() => {
    if (paramPlatform && VALID_IDS.includes(paramPlatform as SocialPlatformId)) {
      return paramPlatform as SocialPlatformId;
    }
    return "linkedin";
  }, [paramPlatform]);

  const meta = PLATFORM_META[platformId];
  const nextPath = sanitizeNextPath(searchParams.get("next"), meta.assistPath);

  const [channels, setChannels] = useState<ConnectedChannel[]>([]);
  const currentChannel = useMemo(
    () => channels.find((c) => c.id === platformId),
    [channels, platformId]
  );

  const [isConnecting, setIsConnecting] = useState(false);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const [isRefreshingToken, setIsRefreshingToken] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [platformOAuthStatus, setPlatformOAuthStatus] = useState<PlatformOAuthStatus | null>(null);
  const [oauthSetupInfo, setOAuthSetupInfo] = useState<{
    requiredEnvVars: string[];
    devCallback: string;
    sharedCallback: string;
  } | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login?mode=signin", { replace: true });
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    const unsub = subscribeToConnectedChannels(setChannels);
    return () => unsub();
  }, []);

  const loadOAuthStatus = async () => {
    try {
      const res = await fetchOAuthStatus();
      const match = res.platforms.find((p) => p.platform === platformId) || null;
      setPlatformOAuthStatus(match);
    } catch {
      // Ignore transient status fetch failure
    }
  };

  useEffect(() => {
    setAuthError(null);
    setOAuthSetupInfo(null);
    void loadOAuthStatus();
  }, [platformId]);

  useEffect(() => {
    const handleMessage = async (event: MessageEvent) => {
      const origin = event.origin;
      if (!origin.endsWith(".run.app") && !origin.includes("localhost")) {
        return;
      }
      if (event.data?.type === "OAUTH_AUTH_SUCCESS" && event.data?.platform === platformId) {
        const verified = event.data.verifiedAccount;
        await authenticateChannel(platformId, {
          handle: verified?.handle || `@${platformId}_user`,
          displayName: verified?.displayName || `${meta.name} Account`,
          accountEmail: verified?.accountEmail || user?.email,
          avatarUrl: verified?.avatarUrl,
          authMethod: "oauth",
          isLiveApiConnected: Boolean(verified?.isLiveApiConnected),
        });
        setIsConnecting(false);
        setAuthError(null);
        setOAuthSetupInfo(null);
        toast.success(`${meta.name} authenticated successfully!`);
      } else if (event.data?.type === "OAUTH_AUTH_ERROR") {
        setIsConnecting(false);
        const msg = event.data?.error || `${meta.name} authentication was cancelled or failed.`;
        setAuthError(msg);
        toast.error(msg);
      }
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [platformId, meta.name, user?.email]);

  const handleOfficialPlatformSignIn = async () => {
    setAuthError(null);
    setOAuthSetupInfo(null);
    setIsConnecting(true);

    try {
      const data = await fetchPlatformOAuthUrl(platformId);
      if (data.configured && data.url) {
        const popup = window.open(
          data.url,
          `brandpilot_oauth_${platformId}`,
          "width=600,height=700"
        );
        if (!popup) {
          setIsConnecting(false);
          setAuthError("Popup was blocked by your browser. Please allow popups and try again.");
          return;
        }
        // Reset spinner cleanly if the user closes the popup without completing OAuth
        const pollTimer = window.setInterval(() => {
          if (popup.closed) {
            window.clearInterval(pollTimer);
            setIsConnecting(false);
          }
        }, 500);
      } else {
        setIsConnecting(false);
        setOAuthSetupInfo({
          requiredEnvVars: data.requiredEnvVars || [],
          devCallback: data.callbackUrls?.dev || "",
          sharedCallback: data.callbackUrls?.shared || "",
        });
      }
    } catch {
      setIsConnecting(false);
      setAuthError(`Could not reach ${meta.name} authentication service. Please try again.`);
    }
  };

  const handleDisconnect = async () => {
    setIsDisconnecting(true);
    try {
      await disconnectPlatformAccount(platformId);
      await disconnectChannel(platformId);
      await loadOAuthStatus();
      toast.info(`${meta.name} disconnected.`);
    } catch {
      toast.error(`Failed to disconnect ${meta.name}.`);
    } finally {
      setIsDisconnecting(false);
    }
  };

  const handleRefreshToken = async () => {
    setIsRefreshingToken(true);
    try {
      await refreshPlatformOAuth(platformId as SocialPlatform);
      await loadOAuthStatus();
      toast.success(`Refreshed ${meta.name} OAuth access token.`);
    } catch (err) {
      toast.error((err as Error).message || `Failed to refresh ${meta.name} token.`);
    } finally {
      setIsRefreshingToken(false);
    }
  };

  if (!isAuthenticated) {
    return null;
  }

  const isConnected = Boolean(currentChannel?.isConnected);
  const backLink =
    nextPath === "/schedule"
      ? { to: "/schedule", label: "Back to Schedule" }
      : nextPath === "/settings" || nextPath.startsWith("/settings?")
      ? { to: "/settings?tab=channels", label: "Back to Settings" }
      : { to: "/apps", label: "Back to Apps" };

  const continueLabel =
    nextPath === "/schedule"
      ? "Return to Schedule"
      : nextPath === "/settings" || nextPath.startsWith("/settings?")
      ? "Return to Settings"
      : `Continue to ${meta.assistName}`;

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground selection:bg-[#5A54F9] selection:text-white">
      <Navbar />

      <main className="flex-1 flex flex-col items-center justify-center pt-24 pb-16 px-4 sm:px-6">
        <div className="w-full max-w-[460px] space-y-5">
          <Link
            to={backLink.to}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{backLink.label}</span>
          </Link>

          <div className="bg-card border border-border rounded-3xl p-7 sm:p-9 shadow-sm text-center space-y-6">
            {/* Single Platform Brand Icon */}
            <div className="w-16 h-16 rounded-2xl bg-secondary/70 dark:bg-zinc-800/80 border border-border/80 flex items-center justify-center mx-auto shadow-xs overflow-hidden">
              {renderBrandIcon(platformId, 42)}
            </div>

            {isConnected && currentChannel ? (
              <>
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Authenticated</span>
                  </div>
                  <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
                    {meta.name} Connected
                  </h1>
                  <p className="text-sm text-muted-foreground">
                    Signed in as{" "}
                    <span className="font-semibold text-foreground">
                      {currentChannel.displayName}
                    </span>
                    {currentChannel.handle && (
                      <>
                        {" "}
                        <span aria-hidden="true">·</span>{" "}
                        <span className="font-mono text-xs text-foreground">
                          {currentChannel.handle}
                        </span>
                      </>
                    )}
                  </p>
                </div>

                <div className="space-y-3 pt-1">
                  <button
                    type="button"
                    onClick={() => navigate(nextPath)}
                    className="w-full py-3 px-4 rounded-xl bg-[#5A54F9] hover:bg-[#4842e8] text-white text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                  >
                    <span>{continueLabel}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <div className="flex flex-wrap items-center justify-center gap-3 pt-1 text-xs">
                    <button
                      type="button"
                      onClick={handleOfficialPlatformSignIn}
                      disabled={isConnecting}
                      className="font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {isConnecting ? "Opening..." : `Switch ${meta.name} account`}
                    </button>
                    {platformOAuthStatus?.hasRefreshToken && (
                      <>
                        <span className="text-border" aria-hidden="true">
                          |
                        </span>
                        <button
                          type="button"
                          onClick={handleRefreshToken}
                          disabled={isRefreshingToken}
                          className="inline-flex items-center gap-1 font-medium text-[#5A54F9] hover:underline transition-colors cursor-pointer disabled:opacity-60"
                        >
                          <RefreshCw className={`w-3 h-3 ${isRefreshingToken ? "animate-spin" : ""}`} />
                          <span>{isRefreshingToken ? "Refreshing..." : "Refresh Token"}</span>
                        </button>
                      </>
                    )}
                    <span className="text-border" aria-hidden="true">
                      |
                    </span>
                    <button
                      type="button"
                      onClick={handleDisconnect}
                      disabled={isDisconnecting}
                      className="inline-flex items-center gap-1 font-medium text-red-600 dark:text-red-400 hover:underline transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>{isDisconnecting ? "Disconnecting..." : "Disconnect"}</span>
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="space-y-2">
                  <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
                    Connect {meta.name}
                  </h1>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Sign in with your official {meta.name} account to verify ownership and publish
                    posts directly.
                  </p>
                </div>

                <div className="pt-1 space-y-3">
                  <button
                    type="button"
                    onClick={handleOfficialPlatformSignIn}
                    disabled={isConnecting}
                    className={`w-full py-3.5 px-5 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2.5 shadow-sm transition-all cursor-pointer disabled:opacity-60 ${meta.buttonClass}`}
                  >
                    {isConnecting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Opening {meta.name} Sign-In...</span>
                      </>
                    ) : (
                      <>
                        {renderBrandIcon(platformId, 20)}
                        <span>Continue with {meta.name}</span>
                      </>
                    )}
                  </button>

                  {authError && (
                    <div className="p-3 rounded-xl border border-red-500/30 bg-red-500/10 text-left text-xs text-red-600 dark:text-red-400 flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{authError}</span>
                    </div>
                  )}

                  {oauthSetupInfo && (
                    <div className="p-4 rounded-2xl border border-border bg-muted/40 text-left text-xs space-y-2.5">
                      <div className="font-semibold text-foreground">
                        {meta.name} OAuth App Keys Required
                      </div>
                      <p className="text-muted-foreground leading-relaxed">
                        To launch official {meta.name} sign-in, configure{" "}
                        <span className="font-mono text-[11px] text-foreground">
                          {oauthSetupInfo.requiredEnvVars.join(" & ")}
                        </span>{" "}
                        in your server environment and add this callback URL in{" "}
                        <a
                          href={meta.developerPortalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-[#5A54F9] hover:underline"
                        >
                          <span>{meta.developerPortalLabel}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        :
                      </p>
                      {oauthSetupInfo.devCallback && (
                        <div className="space-y-1.5">
                          <div className="text-[10px] font-semibold text-muted-foreground uppercase">
                            Dev OAuth Callback
                          </div>
                          <div className="font-mono text-[11px] bg-background border border-border rounded-lg p-2 break-all text-muted-foreground select-all">
                            {oauthSetupInfo.devCallback}
                          </div>
                        </div>
                      )}
                      {oauthSetupInfo.sharedCallback && (
                        <div className="space-y-1.5">
                          <div className="text-[10px] font-semibold text-muted-foreground uppercase">
                            Shared / Production OAuth Callback
                          </div>
                          <div className="font-mono text-[11px] bg-background border border-border rounded-lg p-2 break-all text-muted-foreground select-all">
                            {oauthSetupInfo.sharedCallback}
                          </div>
                        </div>
                      )}
                      {platformOAuthStatus?.webhooks?.dev && (
                        <div className="space-y-1.5">
                          <div className="text-[10px] font-semibold text-muted-foreground uppercase">
                            Real-Time Webhook URL
                          </div>
                          <div className="font-mono text-[11px] bg-background border border-border rounded-lg p-2 break-all text-muted-foreground select-all">
                            {platformOAuthStatus.webhooks.dev}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default PlatformConnectPage;
