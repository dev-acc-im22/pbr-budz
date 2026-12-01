import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import crypto from "crypto";
import axios from "axios";
import cron from "node-cron";
import { publishingEngine, normalizePlatformKey, VerifiedAccountInfo } from "./server/publishingEngine";
import { getPublisher } from "./server/publishers/index";
import { handleGeminiAction } from "./server/geminiServer";
import {
  growthEngine,
  ROLE_PERMISSIONS,
  SocialPlatform,
  WorkspaceRole,
} from "./server/growthEngine";
import {
  dispatchLiveReplyOrDm,
  getRecentWebhookEvents,
  getWebhookVerifyToken,
  ingestWebhookBatch,
  parsePlatformWebhookEvents,
  verifyWebhookSignature,
  WebhookPlatform,
} from "./server/webhookService";

const VALID_SOCIAL_PLATFORMS = ["linkedin", "instagram", "x", "youtube", "pinterest", "reddit"] as const;
type ValidSocialPlatform = (typeof VALID_SOCIAL_PLATFORMS)[number];

const normalizePlatform = (val: unknown): string =>
  typeof val === "string" ? normalizePlatformKey(val) : "";

const isValidPlatform = (val: unknown): val is ValidSocialPlatform => {
  const norm = normalizePlatform(val);
  return (VALID_SOCIAL_PLATFORMS as readonly string[]).includes(norm);
};

const sanitizeSafeHttpUrl = (raw?: string): string => {
  if (!raw || typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed.startsWith("http://") || trimmed.startsWith("https://") ? trimmed : `https://${trimmed}`);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return "";
    return parsed.toString();
  } catch {
    return "";
  }
};

const isPublicHttpUrl = (raw: string): URL | null => {
  try {
    const normalized = raw.startsWith("http://") || raw.startsWith("https://") ? raw : `https://${raw}`;
    const parsed = new URL(normalized);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "::1" ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      host.startsWith("127.") ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.startsWith("169.254.") ||
      host.startsWith("0.") ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      host.startsWith("fc") ||
      host.startsWith("fd") ||
      host.startsWith("fe80")
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
};

const extractPlainTextFromHtml = (html: string): string => {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 8000);
};

const DEV_APP_URL = "https://ais-dev-4zigsuioqznuvxgyav6bnv-367217140407.asia-southeast1.run.app";
const SHARED_APP_URL = "https://ais-pre-4zigsuioqznuvxgyav6bnv-367217140407.asia-southeast1.run.app";

const getBaseAppUrl = (): string => {
  const configured = process.env.APP_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  return DEV_APP_URL;
};

interface OAuthPlatformConfig {
  clientId?: string;
  clientSecret?: string;
  authorizeUrl: string;
  tokenUrl: string;
  scope: string;
  clientIdEnv: string;
  clientSecretEnv: string;
  usePkce?: boolean;
}

const getOAuthConfig = (platform: ValidSocialPlatform): OAuthPlatformConfig => {
  switch (platform) {
    case "linkedin":
      return {
        clientId: process.env.LINKEDIN_CLIENT_ID,
        clientSecret: process.env.LINKEDIN_CLIENT_SECRET,
        authorizeUrl: "https://www.linkedin.com/oauth/v2/authorization",
        tokenUrl: "https://www.linkedin.com/oauth/v2/accessToken",
        scope: "openid profile email w_member_social",
        clientIdEnv: "LINKEDIN_CLIENT_ID",
        clientSecretEnv: "LINKEDIN_CLIENT_SECRET",
      };
    case "x":
      return {
        clientId: process.env.X_CLIENT_ID,
        clientSecret: process.env.X_CLIENT_SECRET,
        authorizeUrl: "https://twitter.com/i/oauth2/authorize",
        tokenUrl: "https://api.twitter.com/2/oauth2/token",
        scope: "tweet.read tweet.write users.read offline.access",
        clientIdEnv: "X_CLIENT_ID",
        clientSecretEnv: "X_CLIENT_SECRET",
        usePkce: true,
      };
    case "instagram":
      return {
        clientId: process.env.INSTAGRAM_CLIENT_ID,
        clientSecret: process.env.INSTAGRAM_CLIENT_SECRET,
        authorizeUrl: "https://www.facebook.com/v19.0/dialog/oauth",
        tokenUrl: "https://graph.facebook.com/v19.0/oauth/access_token",
        scope: "instagram_basic,instagram_content_publish,pages_show_list",
        clientIdEnv: "INSTAGRAM_CLIENT_ID",
        clientSecretEnv: "INSTAGRAM_CLIENT_SECRET",
      };
    case "youtube":
      return {
        clientId: process.env.YOUTUBE_CLIENT_ID,
        clientSecret: process.env.YOUTUBE_CLIENT_SECRET,
        authorizeUrl: "https://accounts.google.com/o/oauth2/v2/auth",
        tokenUrl: "https://oauth2.googleapis.com/token",
        scope: "https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/youtube.force-ssl",
        clientIdEnv: "YOUTUBE_CLIENT_ID",
        clientSecretEnv: "YOUTUBE_CLIENT_SECRET",
      };
    case "pinterest":
      return {
        clientId: process.env.PINTEREST_CLIENT_ID,
        clientSecret: process.env.PINTEREST_CLIENT_SECRET,
        authorizeUrl: "https://www.pinterest.com/oauth/",
        tokenUrl: "https://api.pinterest.com/v5/oauth/token",
        scope: "boards:read,pins:read,pins:write,user_accounts:read",
        clientIdEnv: "PINTEREST_CLIENT_ID",
        clientSecretEnv: "PINTEREST_CLIENT_SECRET",
      };
    case "reddit":
      return {
        clientId: process.env.REDDIT_CLIENT_ID,
        clientSecret: process.env.REDDIT_CLIENT_SECRET,
        authorizeUrl: "https://www.reddit.com/api/v1/authorize",
        tokenUrl: "https://www.reddit.com/api/v1/access_token",
        scope: "identity submit read",
        clientIdEnv: "REDDIT_CLIENT_ID",
        clientSecretEnv: "REDDIT_CLIENT_SECRET",
      };
  }
};

const oauthStateStore = new Map<
  string,
  { platform: ValidSocialPlatform; codeVerifier?: string; expiresAt: number }
>();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(
    express.json({
      limit: "20mb",
      verify: (req, _res, buf) => {
        (req as express.Request & { rawBody?: string }).rawBody = buf.toString("utf8");
      },
    })
  );
  app.use(
    express.text({
      type: ["application/atom+xml", "application/xml", "text/xml"],
      limit: "2mb",
    })
  );

  // API routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Gemini AI Generation API (Server-side proxy with active Brand Voice DNA + Creator Bio)
  app.post("/api/gemini/execute", async (req, res) => {
    try {
      const { action, payload = {} } = req.body;
      if (!action) {
        return res.status(400).json({ success: false, error: "Action is required" });
      }

      const enrichedPayload: Record<string, unknown> = { ...(payload || {}) };
      if (action === "repurposeContent" && typeof enrichedPayload.content === "string") {
        const rawInput = enrichedPayload.content.trim();
        if (
          (enrichedPayload.sourceType === "article" || enrichedPayload.sourceType === "pdf") &&
          /^https?:\/\//i.test(rawInput)
        ) {
          const safeUrl = isPublicHttpUrl(rawInput);
          if (safeUrl) {
            try {
              const pageRes = await axios.get(safeUrl.toString(), {
                timeout: 8000,
                maxContentLength: 2_000_000,
                headers: { "User-Agent": "BrandPilotRepurposer/1.0" },
              });
              const extracted = extractPlainTextFromHtml(String(pageRes.data || ""));
              if (extracted.length > 80) {
                enrichedPayload.content = `Source URL: ${safeUrl.toString()}\n\nExtracted Article Content:\n${extracted}`;
              }
            } catch {
              // Keep original URL/content if external host blocks scraping
            }
          }
        }
      }

      const voiceDirective = growthEngine.getActiveVoiceDirective();
      const userBio = publishingEngine.getUserSettings().bio?.trim();
      const activeDirective = [voiceDirective, userBio ? `Creator Persona Guidance: ${userBio}` : ""]
        .filter(Boolean)
        .join("\n\n") || undefined;
      const data = await handleGeminiAction(action, enrichedPayload, activeDirective);
      res.json({ success: true, data });
    } catch (error: unknown) {
      console.error("Error in /api/gemini/execute:", error);
      const err = error as Error & { status?: number };
      const msg = err.message || "Failed to execute Gemini action";
      if (msg === "NO_API_KEY") {
        return res.status(503).json({
          success: false,
          error: "Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.",
        });
      }
      const statusCode =
        typeof err.status === "number" && err.status >= 400 && err.status < 600
          ? err.status
          : 500;
      res.status(statusCode).json({ success: false, error: msg });
    }
  });

  // Publishing Engine API
  app.get("/api/publish/status", (req, res) => {
    res.json(publishingEngine.getStatus());
  });

  app.post("/api/publish/now", async (req, res) => {
    try {
      const post = req.body;
      if (!post || !post.content) {
        return res.status(400).json({ success: false, error: "Post content is required" });
      }
      const result = await publishingEngine.dispatchPostNow(post);
      res.json(result);
    } catch (error: unknown) {
      console.error("Error in /api/publish/now:", error);
      const err = error as Error;
      res.status(500).json({ success: false, error: err.message || "Internal server error" });
    }
  });

  app.post("/api/publish/run-scheduled", async (req, res) => {
    try {
      const result = await publishingEngine.processScheduledQueue();
      res.json({ success: true, ...result });
    } catch (error: unknown) {
      console.error("Error in /api/publish/run-scheduled:", error);
      const err = error as Error;
      res.status(500).json({ success: false, error: err.message || "Internal server error" });
    }
  });

  app.get("/api/publish/credentials", (req, res) => {
    const rawPlatform = (req.query.platform as string) || "linkedin";
    if (!isValidPlatform(rawPlatform)) {
      return res.status(400).json({ success: false, error: "Unsupported platform" });
    }
    res.json(publishingEngine.getCredentials(normalizePlatform(rawPlatform)));
  });

  app.post("/api/publish/credentials", (req, res) => {
    try {
      const { platform: rawPlatform = "linkedin", accessToken, authorUrn, isSandboxMode } = req.body;
      if (!isValidPlatform(rawPlatform)) {
        return res.status(400).json({ success: false, error: "Unsupported platform" });
      }
      const platform = normalizePlatform(rawPlatform);
      const updated = publishingEngine.setCredentials(platform, {
        accessToken,
        authorUrn,
        isSandboxMode,
      });
      res.json({ success: true, credentials: updated });
    } catch (error: unknown) {
      const err = error as Error;
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post("/api/publish/authenticate", async (req, res) => {
    try {
      const {
        platform: rawPlatform,
        handle,
        displayName,
        accountEmail,
        profileUrl,
        authMethod = "account_login",
        accessToken,
        authorUrn,
      } = req.body || {};

      if (!isValidPlatform(rawPlatform)) {
        return res.status(400).json({ success: false, message: "Invalid social platform specified." });
      }
      const platform = normalizePlatform(rawPlatform) as ValidSocialPlatform;

      const trimmedHandle = typeof handle === "string" ? handle.trim().slice(0, 120) : "";
      const trimmedName = typeof displayName === "string" ? displayName.trim().slice(0, 120) : "";
      const trimmedEmail = typeof accountEmail === "string" ? accountEmail.trim().slice(0, 160) : "";
      const safeProfileUrl = sanitizeSafeHttpUrl(profileUrl);
      const cleanToken = typeof accessToken === "string" ? accessToken.trim() : "";
      const cleanUrn = typeof authorUrn === "string" ? authorUrn.trim().slice(0, 180) : "";

      if (cleanToken) {
        const publisher = getPublisher(platform);
        const verification = await publisher.verifyCredentials({
          accessToken: cleanToken,
          authorUrn: cleanUrn || trimmedHandle,
          isSandboxMode: false,
        });

        if (!verification.valid) {
          return res.status(400).json({
            success: false,
            verified: false,
            message: verification.message || "Platform API rejected the access token.",
          });
        }

        const resolvedUrn = verification.accountDetails?.urn || cleanUrn || trimmedHandle;
        const resolvedName = verification.accountDetails?.name || trimmedName || resolvedUrn || trimmedHandle;
        const resolvedHandle =
          trimmedHandle ||
          (verification.accountDetails?.urn?.startsWith("@") || verification.accountDetails?.urn?.startsWith("u/")
            ? verification.accountDetails.urn
            : resolvedName);

        publishingEngine.setCredentials(platform, {
          accessToken: cleanToken,
          authorUrn: resolvedUrn,
          isSandboxMode: false,
        });

        const verifiedAccount: VerifiedAccountInfo = {
          platform,
          handle: resolvedHandle,
          displayName: resolvedName,
          accountEmail: verification.accountDetails?.email || trimmedEmail,
          profileUrl: safeProfileUrl,
          avatarUrl: verification.accountDetails?.avatarUrl,
          authMethod: "api_token",
          isVerified: true,
          isLiveApiConnected: true,
          verifiedAt: new Date().toISOString(),
        };
        publishingEngine.setVerifiedAccount(platform, verifiedAccount);

        return res.json({
          success: true,
          verified: true,
          isLiveApiConnected: true,
          message: verification.message,
          accountDetails: verification.accountDetails,
          verifiedAccount,
          credentials: publishingEngine.getCredentials(platform),
        });
      }

      if (!trimmedHandle || !trimmedName) {
        return res.status(400).json({
          success: false,
          verified: false,
          message: "Account handle and display name are required to verify ownership.",
        });
      }

      const normalizedMethod =
        authMethod === "oauth" || authMethod === "api_token" ? authMethod : "account_login";

      publishingEngine.setCredentials(platform, {
        accessToken: "",
        authorUrn: cleanUrn || trimmedHandle,
        isSandboxMode: true,
      });

      const verifiedAccount: VerifiedAccountInfo = {
        platform,
        handle: trimmedHandle,
        displayName: trimmedName,
        accountEmail: trimmedEmail,
        profileUrl: safeProfileUrl,
        authMethod: normalizedMethod,
        isVerified: true,
        isLiveApiConnected: false,
        verifiedAt: new Date().toISOString(),
      };
      publishingEngine.setVerifiedAccount(platform, verifiedAccount);

      return res.json({
        success: true,
        verified: true,
        isLiveApiConnected: false,
        message: `Authenticated ${trimmedName} (${trimmedHandle}) for ${platform} scheduling.`,
        verifiedAccount,
        credentials: publishingEngine.getCredentials(platform),
      });
    } catch (error: unknown) {
      const err = error as Error;
      return res.status(500).json({ success: false, message: err.message || "Authentication failed" });
    }
  });

  app.post("/api/publish/disconnect", (req, res) => {
    try {
      const { platform: rawPlatform } = req.body || {};
      if (!isValidPlatform(rawPlatform)) {
        return res.status(400).json({ success: false, error: "Unsupported platform" });
      }
      const credentials = publishingEngine.clearCredentials(normalizePlatform(rawPlatform));
      res.json({ success: true, credentials });
    } catch (error: unknown) {
      const err = error as Error;
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post("/api/publish/test-connection", async (req, res) => {
    try {
      const { platform: rawPlatform = "linkedin", accessToken, authorUrn, isSandboxMode } = req.body;
      if (!isValidPlatform(rawPlatform)) {
        return res.status(400).json({ valid: false, message: "Unsupported platform" });
      }
      const platform = normalizePlatform(rawPlatform);
      const publisher = getPublisher(platform);
      const creds = accessToken || authorUrn !== undefined ? { accessToken, authorUrn, isSandboxMode } : undefined;
      const result = await publisher.verifyCredentials(creds);
      res.json(result);
    } catch (error: unknown) {
      const err = error as Error;
      res.status(500).json({ valid: false, message: err.message });
    }
  });

  // Third-Party OAuth Popup Endpoints (External Provider URL Directly)
  app.get("/api/oauth/:platform/url", (req, res) => {
    const rawParam = req.params.platform;
    if (!isValidPlatform(rawParam)) {
      return res.status(400).json({ configured: false, error: "Unsupported platform" });
    }
    const platformParam = normalizePlatform(rawParam) as ValidSocialPlatform;

    const cfg = getOAuthConfig(platformParam);
    const appUrl = getBaseAppUrl();
    const callbackPath = `/api/oauth/${platformParam}/callback`;

    if (!cfg.clientId || !cfg.clientSecret) {
      return res.json({
        configured: false,
        platform: platformParam,
        requiredEnvVars: [cfg.clientIdEnv, cfg.clientSecretEnv],
        callbackUrls: {
          dev: `${DEV_APP_URL}${callbackPath}`,
          shared: `${SHARED_APP_URL}${callbackPath}`,
        },
      });
    }

    const state = crypto.randomBytes(24).toString("hex");
    const redirectUri = `${appUrl}${callbackPath}`;

    const params = new URLSearchParams({
      response_type: "code",
      client_id: cfg.clientId,
      redirect_uri: redirectUri,
      scope: cfg.scope,
      state,
    });

    let codeVerifier: string | undefined;
    if (cfg.usePkce) {
      codeVerifier = crypto.randomBytes(32).toString("base64url");
      const challenge = crypto.createHash("sha256").update(codeVerifier).digest("base64url");
      params.set("code_challenge", challenge);
      params.set("code_challenge_method", "S256");
    }

    if (platformParam === "youtube") {
      params.set("access_type", "offline");
      params.set("prompt", "consent");
    }
    if (platformParam === "reddit") {
      params.set("duration", "permanent");
    }

    oauthStateStore.set(state, {
      platform: platformParam,
      codeVerifier,
      expiresAt: Date.now() + 10 * 60 * 1000,
    });

    return res.json({
      configured: true,
      platform: platformParam,
      url: `${cfg.authorizeUrl}?${params.toString()}`,
    });
  });

  const handleOAuthCallback = async (req: express.Request, res: express.Response) => {
    const rawPlatformParam = req.params.platform;
    const platformParam = normalizePlatform(rawPlatformParam) as ValidSocialPlatform;
    const code = typeof req.query.code === "string" ? req.query.code : "";
    const state = typeof req.query.state === "string" ? req.query.state : "";
    const oauthError = typeof req.query.error === "string" ? req.query.error : "";

    const renderCallbackHtml = (payload: Record<string, unknown>, statusText: string) => {
      const safeJson = JSON.stringify(payload).replace(/</g, "\\u003c");
      const safeText = statusText.replace(/[<>&"']/g, "");
      return `<!DOCTYPE html>
<html>
  <head><title>BrandPilot AI Authentication</title></head>
  <body style="font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;background:#09090b;color:#f4f4f5;margin:0;">
    <div style="text-align:center;max-width:420px;padding:24px;">
      <p style="font-size:15px;font-weight:600;margin:0 0 8px;">${safeText}</p>
      <p style="font-size:12px;color:#a1a1aa;margin:0;">You may close this window if it does not close automatically.</p>
    </div>
    <script>
      (function () {
        var payload = ${safeJson};
        if (window.opener) {
          window.opener.postMessage(payload, "*");
          window.close();
        } else {
          window.location.href = "/connect/" + encodeURIComponent(payload.platform || "linkedin");
        }
      })();
    </script>
  </body>
</html>`;
    };

    if (!isValidPlatform(rawPlatformParam)) {
      return res.status(400).send(renderCallbackHtml({ type: "OAUTH_AUTH_ERROR", error: "Unsupported platform" }, "Unsupported platform."));
    }

    if (oauthError || !code || !state) {
      return res.status(400).send(
        renderCallbackHtml(
          { type: "OAUTH_AUTH_ERROR", platform: platformParam, error: oauthError || "Authorization cancelled" },
          "Authentication cancelled or incomplete."
        )
      );
    }

    const stored = oauthStateStore.get(state);
    oauthStateStore.delete(state);
    if (!stored || stored.platform !== platformParam || stored.expiresAt < Date.now()) {
      return res.status(400).send(
        renderCallbackHtml(
          { type: "OAUTH_AUTH_ERROR", platform: platformParam, error: "Invalid or expired OAuth state" },
          "Authentication session expired. Please try again."
        )
      );
    }

    const cfg = getOAuthConfig(platformParam);
    if (!cfg.clientId || !cfg.clientSecret) {
      return res.status(400).send(
        renderCallbackHtml(
          { type: "OAUTH_AUTH_ERROR", platform: platformParam, error: "OAuth credentials missing on server" },
          "Server OAuth configuration missing."
        )
      );
    }

    try {
      const redirectUri = `${getBaseAppUrl()}/api/oauth/${platformParam}/callback`;
      const bodyParams = new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: redirectUri,
      });

      const headers: Record<string, string> = {
        "Content-Type": "application/x-www-form-urlencoded",
      };

      if (platformParam === "x" || platformParam === "reddit" || platformParam === "pinterest") {
        const basic = Buffer.from(`${cfg.clientId}:${cfg.clientSecret}`).toString("base64");
        headers.Authorization = `Basic ${basic}`;
        if (stored.codeVerifier) {
          bodyParams.set("code_verifier", stored.codeVerifier);
        }
        if (platformParam === "reddit") {
          headers["User-Agent"] = "BrandPilotAI/1.0";
        }
      } else {
        bodyParams.set("client_id", cfg.clientId);
        bodyParams.set("client_secret", cfg.clientSecret);
      }

      const tokenRes = await axios.post(cfg.tokenUrl, bodyParams.toString(), { headers, timeout: 12000 });
      const accessToken: string | undefined = tokenRes.data?.access_token;
      const refreshToken: string | undefined = tokenRes.data?.refresh_token;
      const expiresIn = Number(tokenRes.data?.expires_in);
      const expiresAt =
        Number.isFinite(expiresIn) && expiresIn > 0
          ? new Date(Date.now() + expiresIn * 1000).toISOString()
          : undefined;

      if (!accessToken) {
        throw new Error("No access token returned by provider.");
      }

      let resolvedAuthorUrn: string | undefined;
      let resolvedNameOverride: string | undefined;
      let resolvedAvatarOverride: string | undefined;

      // Resolve Meta Instagram Business Account ID automatically after OAuth
      if (platformParam === "instagram") {
        try {
          const pagesRes = await axios.get("https://graph.facebook.com/v19.0/me/accounts", {
            params: {
              fields: "id,name,instagram_business_account{id,username,name,profile_picture_url}",
              access_token: accessToken,
            },
            timeout: 8000,
          });
          const pages = Array.isArray(pagesRes.data?.data) ? pagesRes.data.data : [];
          const withIg = pages.find((p: { instagram_business_account?: { id?: string } }) => p.instagram_business_account?.id);
          if (withIg?.instagram_business_account?.id) {
            const ig = withIg.instagram_business_account;
            resolvedAuthorUrn = String(ig.id);
            resolvedNameOverride = ig.username ? `@${ig.username}` : ig.name;
            resolvedAvatarOverride = ig.profile_picture_url;
          }
        } catch {
          // Fall back to verifyCredentials
        }
      }

      // Resolve default Pinterest Board ID automatically after OAuth
      if (platformParam === "pinterest") {
        try {
          const boardsRes = await axios.get("https://api.pinterest.com/v5/boards", {
            headers: { Authorization: `Bearer ${accessToken}` },
            params: { page_size: 5 },
            timeout: 8000,
          });
          const firstBoard = boardsRes.data?.items?.[0];
          if (firstBoard?.id) {
            resolvedAuthorUrn = String(firstBoard.id);
          }
        } catch {
          // Fall back to verifyCredentials
        }
      }

      const publisher = getPublisher(platformParam);
      const verification = await publisher.verifyCredentials({
        accessToken,
        authorUrn: resolvedAuthorUrn,
        isSandboxMode: false,
      });

      const accountName = resolvedNameOverride || verification.accountDetails?.name || `${platformParam} Account`;
      const accountHandle =
        verification.accountDetails?.urn || resolvedAuthorUrn || accountName;

      publishingEngine.setCredentials(platformParam, {
        accessToken,
        refreshToken,
        expiresAt,
        authorUrn: resolvedAuthorUrn || accountHandle,
        isSandboxMode: false,
      });

      const verifiedAccount: VerifiedAccountInfo = {
        platform: platformParam,
        handle: accountHandle,
        displayName: accountName,
        accountEmail: verification.accountDetails?.email,
        avatarUrl: resolvedAvatarOverride || verification.accountDetails?.avatarUrl,
        authMethod: "oauth",
        isVerified: true,
        isLiveApiConnected: verification.valid,
        verifiedAt: new Date().toISOString(),
      };
      publishingEngine.setVerifiedAccount(platformParam, verifiedAccount);

      return res.send(
        renderCallbackHtml(
          {
            type: "OAUTH_AUTH_SUCCESS",
            platform: platformParam,
            verifiedAccount,
          },
          `Authenticated ${accountName} successfully!`
        )
      );
    } catch (error: unknown) {
      const err = error as Error;
      return res.status(500).send(
        renderCallbackHtml(
          {
            type: "OAUTH_AUTH_ERROR",
            platform: platformParam,
            error: err.message || "OAuth token exchange failed",
          },
          "Authentication failed during token verification."
        )
      );
    }
  };

  app.get(["/api/oauth/:platform/callback", "/api/oauth/:platform/callback/"], handleOAuthCallback);

  app.get("/api/oauth/status", (req, res) => {
    const platforms = VALID_SOCIAL_PLATFORMS.map((plat) => {
      const cfg = getOAuthConfig(plat);
      const creds = publishingEngine.getCredentials(plat);
      return {
        platform: plat,
        oauthConfigured: Boolean(cfg.clientId && cfg.clientSecret),
        requiredEnvVars: [cfg.clientIdEnv, cfg.clientSecretEnv],
        liveTokenActive: Boolean(creds.isConfigured && !creds.isSandboxMode),
        hasRefreshToken: creds.hasRefreshToken,
        expiresAt: creds.expiresAt || null,
        callbacks: {
          dev: `${DEV_APP_URL}/api/oauth/${plat}/callback`,
          shared: `${SHARED_APP_URL}/api/oauth/${plat}/callback`,
        },
        webhooks: {
          dev: `${DEV_APP_URL}/api/webhooks/${plat}`,
          shared: `${SHARED_APP_URL}/api/webhooks/${plat}`,
        },
      };
    });
    res.json({ platforms, verifyTokenConfigured: Boolean(process.env.WEBHOOK_VERIFY_TOKEN?.trim()) });
  });

  app.post("/api/oauth/:platform/refresh", async (req, res) => {
    const rawParam = req.params.platform;
    if (!isValidPlatform(rawParam)) {
      return res.status(400).json({ success: false, error: "Unsupported platform" });
    }
    const platformParam = normalizePlatform(rawParam) as ValidSocialPlatform;
    const rawCreds = publishingEngine.getRawCredentials(platformParam);
    const cfg = getOAuthConfig(platformParam);

    if (!rawCreds.refreshToken) {
      return res.status(400).json({ success: false, error: "No refresh token stored for this platform." });
    }
    if (!cfg.clientId || !cfg.clientSecret) {
      return res.status(400).json({ success: false, error: "OAuth client credentials not configured on server." });
    }

    try {
      const bodyParams = new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: rawCreds.refreshToken,
      });
      const headers: Record<string, string> = {
        "Content-Type": "application/x-www-form-urlencoded",
      };
      if (platformParam === "x" || platformParam === "reddit" || platformParam === "pinterest") {
        const basic = Buffer.from(`${cfg.clientId}:${cfg.clientSecret}`).toString("base64");
        headers.Authorization = `Basic ${basic}`;
        if (platformParam === "reddit") headers["User-Agent"] = "BrandPilotAI/1.0";
      } else {
        bodyParams.set("client_id", cfg.clientId);
        bodyParams.set("client_secret", cfg.clientSecret);
      }

      const tokenRes = await axios.post(cfg.tokenUrl, bodyParams.toString(), { headers, timeout: 12000 });
      const accessToken = tokenRes.data?.access_token as string | undefined;
      if (!accessToken) throw new Error("Provider did not return a refreshed access token.");
      const nextRefresh = (tokenRes.data?.refresh_token as string | undefined) || rawCreds.refreshToken;
      const expiresIn = Number(tokenRes.data?.expires_in);
      const expiresAt =
        Number.isFinite(expiresIn) && expiresIn > 0
          ? new Date(Date.now() + expiresIn * 1000).toISOString()
          : rawCreds.expiresAt;

      const updated = publishingEngine.setCredentials(platformParam, {
        accessToken,
        refreshToken: nextRefresh,
        expiresAt,
        isSandboxMode: false,
      });
      res.json({ success: true, credentials: updated });
    } catch (error: unknown) {
      res.status(500).json({ success: false, error: (error as Error).message });
    }
  });

  // Queue Slots Management (Persistent)
  app.get("/api/publish/queue-slots", (req, res) => {
    res.json({ slots: publishingEngine.getQueueSlots() });
  });

  app.post("/api/publish/queue-slots", (req, res) => {
    try {
      const { slots } = req.body;
      const updated = Array.isArray(slots)
        ? publishingEngine.setQueueSlots(slots)
        : publishingEngine.getQueueSlots();
      res.json({ success: true, slots: updated });
    } catch (error: unknown) {
      const err = error as Error;
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Calculate next open collision-free queue slot
  app.get("/api/publish/next-slot", (req, res) => {
    try {
      const rawOffset = req.query.offset;
      const tzOffsetMinutes =
        rawOffset !== undefined && rawOffset !== "" && Number.isFinite(Number(rawOffset))
          ? Number(rawOffset)
          : undefined;
      res.json(publishingEngine.getNextAvailableSlot(tzOffsetMinutes));
    } catch (error: unknown) {
      const err = error as Error;
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Real-time Scheduled Jobs & Settings Sync Endpoints
  app.get("/api/publish/jobs", (req, res) => {
    res.json(publishingEngine.getJobsSnapshot());
  });

  app.post("/api/publish/jobs", async (req, res) => {
    try {
      const post = req.body;
      if (!post || !post.id) {
        return res.status(400).json({ success: false, error: "Post id is required" });
      }
      const result = publishingEngine.upsertScheduledPost(post);
      // If due immediately, trigger queue processing right away
      if (result.queued && post.scheduledDate && new Date(post.scheduledDate) <= new Date()) {
        void publishingEngine.processScheduledQueue();
      }
      res.json({ success: true, ...result });
    } catch (error: unknown) {
      const err = error as Error;
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.delete("/api/publish/jobs/:id", (req, res) => {
    try {
      const result = publishingEngine.removeScheduledPost(req.params.id);
      res.json({ success: true, ...result });
    } catch (error: unknown) {
      const err = error as Error;
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.get("/api/publish/settings", (req, res) => {
    res.json({ settings: publishingEngine.getUserSettings() });
  });

  app.post("/api/publish/settings", (req, res) => {
    try {
      const updated = publishingEngine.setUserSettings(req.body || {});
      res.json({ success: true, settings: updated });
    } catch (error: unknown) {
      const err = error as Error;
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post("/api/publish/sync-posts", (req, res) => {
    try {
      const { posts = [], replaceQueue = false } = req.body || {};
      const result = publishingEngine.syncPosts(posts, Boolean(replaceQueue));
      if (Array.isArray(posts) && posts.some((p: { scheduledDate?: string }) => p.scheduledDate && new Date(p.scheduledDate) <= new Date())) {
        void publishingEngine.processScheduledQueue();
      }
      res.json({ success: true, ...result });
    } catch (error: unknown) {
      const err = error as Error;
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Evergreen Queue Management Routes
  app.get("/api/evergreen", (req, res) => {
    res.json({
      items: publishingEngine.getEvergreenItems(),
      autoQueueEnabled: publishingEngine.getUserSettings().evergreenAutoQueue,
    });
  });

  app.post("/api/evergreen", (req, res) => {
    try {
      const item = req.body;
      if (!item?.id || !item?.title || !item?.content) {
        return res.status(400).json({ success: false, error: "Evergreen item id, title, and content are required." });
      }
      const saved = publishingEngine.upsertEvergreenItem(item);
      res.json({ success: true, item: saved, items: publishingEngine.getEvergreenItems() });
    } catch (error: unknown) {
      res.status(500).json({ success: false, error: (error as Error).message });
    }
  });

  app.post("/api/evergreen/sync", (req, res) => {
    try {
      const { items = [], replace = false } = req.body || {};
      const synced = publishingEngine.syncEvergreenItems(items, Boolean(replace));
      res.json({ success: true, items: synced });
    } catch (error: unknown) {
      res.status(500).json({ success: false, error: (error as Error).message });
    }
  });

  app.post("/api/evergreen/run-autopilot", async (req, res) => {
    try {
      const result = await publishingEngine.runEvergreenAutopilot(true);
      res.json({ success: true, ...result, items: publishingEngine.getEvergreenItems() });
    } catch (error: unknown) {
      res.status(500).json({ success: false, error: (error as Error).message });
    }
  });

  app.patch("/api/evergreen/:id/toggle", (req, res) => {
    const updated = publishingEngine.toggleEvergreenItem(req.params.id);
    if (!updated) return res.status(404).json({ success: false, error: "Evergreen item not found" });
    res.json({ success: true, item: updated, items: publishingEngine.getEvergreenItems() });
  });

  app.post("/api/evergreen/:id/recycle", (req, res) => {
    try {
      const outcome = publishingEngine.recycleEvergreenItem(req.params.id, req.body || {});
      res.json({ success: true, ...outcome, items: publishingEngine.getEvergreenItems() });
    } catch (error: unknown) {
      res.status(500).json({ success: false, error: (error as Error).message });
    }
  });

  app.delete("/api/evergreen/:id", (req, res) => {
    const items = publishingEngine.deleteEvergreenItem(req.params.id);
    res.json({ success: true, items });
  });

  // ==============================
  // REAL-TIME SSE STREAM
  // ==============================
  app.get("/api/events/stream", (req, res) => {
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    });

    res.write(`data: ${JSON.stringify({ type: "connected", timestamp: new Date().toISOString() })}\n\n`);

    const onUpdate = (evt: unknown) => {
      try {
        res.write(`data: ${JSON.stringify(evt)}\n\n`);
      } catch {
        // Ignore broken pipe on disconnect
      }
    };

    growthEngine.events.on("update", onUpdate);
    publishingEngine.events.on("update", onUpdate);
    const heartbeat = setInterval(() => {
      try {
        res.write(`: heartbeat\n\n`);
      } catch {
        // Ignore
      }
    }, 25000);

    req.on("close", () => {
      clearInterval(heartbeat);
      growthEngine.events.off("update", onUpdate);
      publishingEngine.events.off("update", onUpdate);
    });
  });

  // ==============================
  // 1. BRAND VOICE DNA ROUTES
  // ==============================
  app.get("/api/voice/profiles", (req, res) => {
    res.json({
      profiles: growthEngine.getVoiceProfiles(),
      activeProfile: growthEngine.getActiveVoiceProfile(),
    });
  });

  app.post("/api/voice/analyze", async (req, res) => {
    try {
      const { name = "My Brand Voice", sourceType = "posts", rawText = "", websiteUrl = "" } = req.body || {};
      let contentToAnalyze = typeof rawText === "string" ? rawText.trim() : "";
      let sourceLabel =
        sourceType === "posts"
          ? "Imported past posts"
          : sourceType === "docs"
          ? "Product & messaging docs"
          : "Website URL";

      if (sourceType === "url") {
        const safeUrl = isPublicHttpUrl(String(websiteUrl || contentToAnalyze || "").trim());
        if (!safeUrl) {
          return res.status(400).json({
            success: false,
            error: "Enter a valid public https:// or http:// website URL.",
          });
        }
        sourceLabel = safeUrl.hostname;
        try {
          const resp = await axios.get(safeUrl.toString(), {
            timeout: 8000,
            maxContentLength: 2_000_000,
            headers: { "User-Agent": "BrandPilotVoiceScanner/1.0" },
          });
          const extracted = extractPlainTextFromHtml(String(resp.data || ""));
          if (extracted.length < 40) {
            contentToAnalyze = `Website domain: ${safeUrl.hostname}. Brand messaging focused on practical product value, clear workflows, and measurable customer outcomes.`;
          } else {
            contentToAnalyze = extracted;
          }
        } catch (fetchErr: unknown) {
          console.warn("[VoiceAnalyze] URL fetch failed:", (fetchErr as Error).message);
          return res.status(400).json({
            success: false,
            error: "Could not reach that URL. Paste a snippet of your website copy directly instead.",
          });
        }
      }

      if (!contentToAnalyze || contentToAnalyze.length < 20) {
        return res.status(400).json({
          success: false,
          error: "Provide at least a short writing sample (20+ characters) to extract Brand Voice DNA.",
        });
      }

      const analysis = await handleGeminiAction("analyzeBrandVoice", {
        name,
        sourceType,
        rawText: contentToAnalyze,
      });

      res.json({
        success: true,
        sourceLabel,
        analysis,
      });
    } catch (error: unknown) {
      const err = error as Error & { status?: number };
      const msg = err.message || "Failed to analyze brand voice";
      if (msg === "NO_API_KEY") {
        return res.status(503).json({
          success: false,
          error: "Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.",
        });
      }
      const statusCode =
        typeof err.status === "number" && err.status >= 400 && err.status < 600
          ? err.status
          : 500;
      res.status(statusCode).json({ success: false, error: msg });
    }
  });

  app.post("/api/voice/profiles", (req, res) => {
    try {
      const body = req.body || {};
      if (!body.name || !body.directivePrompt) {
        return res.status(400).json({ success: false, error: "Profile name and directive are required." });
      }
      const saved = growthEngine.saveVoiceProfile(
        {
          name: String(body.name).slice(0, 80),
          sourceType: body.sourceType === "url" || body.sourceType === "docs" ? body.sourceType : "posts",
          sourceLabel: String(body.sourceLabel || "Custom sample").slice(0, 120),
          summary: String(body.summary || "").slice(0, 500),
          toneTraits: Array.isArray(body.toneTraits) ? body.toneTraits.map(String).slice(0, 6) : [],
          cadencePattern: String(body.cadencePattern || "").slice(0, 240),
          vocabularyCues: Array.isArray(body.vocabularyCues) ? body.vocabularyCues.map(String).slice(0, 10) : [],
          avoidList: Array.isArray(body.avoidList) ? body.avoidList.map(String).slice(0, 10) : [],
          sampleHook: String(body.sampleHook || "").slice(0, 300),
          directivePrompt: String(body.directivePrompt).slice(0, 1000),
        },
        body.activateImmediately !== false
      );
      res.json({ success: true, profile: saved, profiles: growthEngine.getVoiceProfiles() });
    } catch (error: unknown) {
      res.status(500).json({ success: false, error: (error as Error).message });
    }
  });

  app.post("/api/voice/profiles/:id/activate", (req, res) => {
    const id = req.params.id === "none" ? null : req.params.id;
    const profiles = growthEngine.activateVoiceProfile(id);
    res.json({ success: true, profiles, activeProfile: growthEngine.getActiveVoiceProfile() });
  });

  app.delete("/api/voice/profiles/:id", (req, res) => {
    const profiles = growthEngine.deleteVoiceProfile(req.params.id);
    res.json({ success: true, profiles, activeProfile: growthEngine.getActiveVoiceProfile() });
  });

  // ==============================
  // 2. ASSET VAULT & SWIPE FILE ROUTES
  // ==============================
  app.get("/api/vault/items", (req, res) => {
    res.json({ items: growthEngine.getVaultItems() });
  });

  app.post("/api/vault/items", (req, res) => {
    try {
      const body = req.body || {};
      if (!body.title || !body.content) {
        return res.status(400).json({ success: false, error: "Title and content are required." });
      }
      const validType =
        body.type === "media" || body.type === "swipe" || body.type === "brand_kit" ? body.type : "snippet";
      const safeMedia = sanitizeSafeHttpUrl(body.mediaUrl);
      const safeSource = sanitizeSafeHttpUrl(body.sourceUrl);
      const created = growthEngine.addVaultItem({
        type: validType,
        title: String(body.title).trim().slice(0, 120),
        content: String(body.content).trim().slice(0, 3000),
        mediaUrl: safeMedia || undefined,
        sourceUrl: safeSource || undefined,
        platformTag: isValidPlatform(body.platformTag) ? body.platformTag : "all",
        tags: Array.isArray(body.tags)
          ? body.tags.map((t: unknown) => String(t).trim()).filter(Boolean).slice(0, 8)
          : [],
      });
      res.json({ success: true, item: created, items: growthEngine.getVaultItems() });
    } catch (error: unknown) {
      res.status(500).json({ success: false, error: (error as Error).message });
    }
  });

  app.post("/api/vault/items/:id/use", (req, res) => {
    const item = growthEngine.incrementVaultUsage(req.params.id);
    if (!item) return res.status(404).json({ success: false, error: "Vault item not found" });
    res.json({ success: true, item });
  });

  app.delete("/api/vault/items/:id", (req, res) => {
    const items = growthEngine.deleteVaultItem(req.params.id);
    res.json({ success: true, items });
  });

  // ==============================
  // 3. TEAM ROLES & CLIENT APPROVAL PORTALS
  // ==============================
  app.get("/api/workspace/team", (req, res) => {
    res.json(growthEngine.getTeamState());
  });

  app.post("/api/workspace/role/active", (req, res) => {
    const role = req.body?.role as WorkspaceRole;
    if (!role || !(role in ROLE_PERMISSIONS)) {
      return res.status(400).json({ success: false, error: "Invalid workspace role" });
    }
    res.json({ success: true, ...growthEngine.setActiveRole(role) });
  });

  app.post("/api/workspace/team/invite", (req, res) => {
    const { name, email, role } = req.body || {};
    if (!name || !email || !(role in ROLE_PERMISSIONS)) {
      return res.status(400).json({ success: false, error: "Name, email, and valid role are required." });
    }
    const member = growthEngine.inviteTeamMember(String(name), String(email), role as WorkspaceRole);
    res.json({ success: true, member, ...growthEngine.getTeamState() });
  });

  app.patch("/api/workspace/team/:id/role", (req, res) => {
    const role = req.body?.role as WorkspaceRole;
    if (!role || !(role in ROLE_PERMISSIONS)) {
      return res.status(400).json({ success: false, error: "Invalid role" });
    }
    const member = growthEngine.updateMemberRole(req.params.id, role);
    if (!member) return res.status(404).json({ success: false, error: "Member not found" });
    res.json({ success: true, member, ...growthEngine.getTeamState() });
  });

  app.delete("/api/workspace/team/:id", (req, res) => {
    growthEngine.removeTeamMember(req.params.id);
    res.json({ success: true, ...growthEngine.getTeamState() });
  });

  app.get("/api/approvals", (req, res) => {
    res.json({ portals: growthEngine.getApprovalPortals() });
  });

  app.post("/api/approvals", (req, res) => {
    try {
      const { title, clientName, allowComments = true, allowApprove = true, posts = [] } = req.body || {};
      if (!title || !clientName || !Array.isArray(posts) || posts.length === 0) {
        return res.status(400).json({
          success: false,
          error: "Portal title, client name, and at least one post are required.",
        });
      }
      const normalizedPosts = posts.map((p: Record<string, unknown>, idx: number) => ({
        id: String(p.id || `post_${idx + 1}`),
        title: String(p.title || "Untitled Post").slice(0, 140),
        content: String(p.content || "").slice(0, 5000),
        platform: (isValidPlatform(p.platform) ? p.platform : "linkedin") as SocialPlatform,
        scheduledDate: typeof p.scheduledDate === "string" ? p.scheduledDate : null,
      }));

      const portal = growthEngine.createApprovalPortal({
        title: String(title),
        clientName: String(clientName),
        allowComments: Boolean(allowComments),
        allowApprove: Boolean(allowApprove),
        posts: normalizedPosts,
      });

      res.json({ success: true, portal, portals: growthEngine.getApprovalPortals() });
    } catch (error: unknown) {
      res.status(500).json({ success: false, error: (error as Error).message });
    }
  });

  app.delete("/api/approvals/:id", (req, res) => {
    const portals = growthEngine.deleteApprovalPortal(req.params.id);
    res.json({ success: true, portals });
  });

  // Public Client Portal endpoints (no auth required)
  app.get("/api/approvals/portal/:token", (req, res) => {
    const portal = growthEngine.getPortalByToken(req.params.token);
    if (!portal) return res.status(404).json({ success: false, error: "Approval portal not found or expired." });
    res.json({ success: true, portal });
  });

  app.post("/api/approvals/portal/:token/action", (req, res) => {
    const { postId, action, authorName, authorRole, comment } = req.body || {};
    if (!postId || !["approve", "request_changes", "comment"].includes(String(action))) {
      return res.status(400).json({ success: false, error: "Valid postId and action are required." });
    }
    const updated = growthEngine.submitPortalAction(req.params.token, {
      postId: String(postId),
      action,
      authorName: String(authorName || "Client Reviewer"),
      authorRole: authorRole === "team" ? "team" : "client",
      comment: typeof comment === "string" ? comment : undefined,
    });
    if (!updated) return res.status(404).json({ success: false, error: "Portal or post not found." });
    res.json({ success: true, portal: updated });
  });

  // ==============================
  // 4. TRACKED UTM SHORT LINKS, REDIRECT & DYNAMIC BEST-TIME ANALYTICS
  // ==============================
  app.get("/api/links", (req, res) => {
    res.json({ links: growthEngine.getTrackedLinks() });
  });

  app.post("/api/links", (req, res) => {
    try {
      const {
        title = "Tracked Social Link",
        destinationUrl,
        platform = "linkedin",
        postId,
        utmSource = "linkedin",
        utmMedium = "social",
        utmCampaign = "launch",
        utmContent,
      } = req.body || {};

      const safeDest = sanitizeSafeHttpUrl(destinationUrl);
      if (!safeDest) {
        return res.status(400).json({
          success: false,
          error: "Enter a valid http:// or https:// destination URL.",
        });
      }

      const link = growthEngine.createTrackedLink({
        title: String(title),
        destinationUrl: safeDest,
        platform: isValidPlatform(platform) ? platform : "all",
        postId: typeof postId === "string" ? postId : undefined,
        utmSource: String(utmSource || platform || "social"),
        utmMedium: String(utmMedium || "social"),
        utmCampaign: String(utmCampaign || "campaign"),
        utmContent: typeof utmContent === "string" ? utmContent : undefined,
      });

      res.json({ success: true, link, links: growthEngine.getTrackedLinks() });
    } catch (error: unknown) {
      res.status(500).json({ success: false, error: (error as Error).message });
    }
  });

  app.post("/api/links/:code/simulate-click", (req, res) => {
    const link = growthEngine.resolveAndTrackClick(req.params.code, {
      userAgent: req.get("user-agent"),
      referer: req.get("referer") || "brandpilot-in-app",
    });
    if (!link) return res.status(404).json({ success: false, error: "Short link not found" });
    res.json({ success: true, link });
  });

  app.post("/api/links/:code/conversion", (req, res) => {
    const link = growthEngine.recordConversion(req.params.code);
    if (!link) return res.status(404).json({ success: false, error: "Short link not found" });
    res.json({ success: true, link });
  });

  app.delete("/api/links/:id", (req, res) => {
    const links = growthEngine.deleteTrackedLink(req.params.id);
    res.json({ success: true, links });
  });

  // Real-time click tracking redirect endpoint
  app.get("/r/:code", (req, res) => {
    const link = growthEngine.resolveAndTrackClick(req.params.code, {
      userAgent: req.get("user-agent"),
      referer: req.get("referer"),
    });
    if (!link) {
      return res.status(404).send("Tracked short link not found.");
    }
    const safeRedirect = sanitizeSafeHttpUrl(link.fullUtmUrl);
    if (!safeRedirect) {
      return res.status(400).send("Invalid destination URL.");
    }
    return res.redirect(302, safeRedirect);
  });

  app.get("/api/analytics/overview", (req, res) => {
    res.json(growthEngine.getAnalyticsOverview());
  });

  app.get("/api/analytics/best-times", (req, res) => {
    const rawPlatforms = typeof req.query.platforms === "string" ? req.query.platforms : "";
    const parsed = rawPlatforms
      .split(",")
      .map((s) => s.trim())
      .filter((s): s is SocialPlatform => isValidPlatform(s));
    res.json(growthEngine.getBestTimesAnalytics(parsed.length > 0 ? parsed : undefined));
  });

  // ==============================
  // 5. UNIFIED INBOX & AUTO-DM KEYWORD TRIGGERS
  // ==============================
  app.get("/api/inbox", (req, res) => {
    res.json(growthEngine.getInboxState());
  });

  app.post("/api/inbox/:id/reply", async (req, res) => {
    const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
    if (!text) return res.status(400).json({ success: false, error: "Reply text is required" });
    const state = growthEngine.getInboxState();
    const existing = state.threads.find((t) => t.id === req.params.id);
    if (!existing) return res.status(404).json({ success: false, error: "Thread not found" });

    const dispatchMeta = await dispatchLiveReplyOrDm(existing, text);
    const thread = growthEngine.addInboxReply(
      req.params.id,
      text,
      "me",
      req.body?.senderLabel || "Alex Creator",
      dispatchMeta
    );
    if (!thread) return res.status(404).json({ success: false, error: "Thread not found" });
    res.json({ success: true, thread, deliveryMode: dispatchMeta.deliveryMode });
  });

  app.patch("/api/inbox/:id/status", (req, res) => {
    const nextStatus = req.body?.status;
    if (!["unread", "auto_replied", "replied", "resolved"].includes(String(nextStatus))) {
      return res.status(400).json({ success: false, error: "Invalid thread status" });
    }
    const thread = growthEngine.updateInboxThreadStatus(req.params.id, nextStatus);
    if (!thread) return res.status(404).json({ success: false, error: "Thread not found" });
    res.json({ success: true, thread });
  });

  app.post("/api/inbox/:id/ai-reply", async (req, res) => {
    try {
      const state = growthEngine.getInboxState();
      const thread = state.threads.find((t) => t.id === req.params.id);
      if (!thread) return res.status(404).json({ success: false, error: "Thread not found" });

      const activeDirective = growthEngine.getActiveVoiceDirective();
      const data = (await handleGeminiAction(
        "draftInboxReply",
        {
          platform: thread.platform,
          interactionType: thread.interactionType,
          senderName: thread.senderName,
          content: thread.content,
          postTitle: thread.postTitle,
        },
        activeDirective
      )) as { reply?: string };

      res.json({ success: true, reply: data?.reply || "" });
    } catch (error: unknown) {
      const err = error as Error & { status?: number };
      const msg = err.message || "Failed to generate AI reply";
      if (msg === "NO_API_KEY") {
        return res.status(503).json({
          success: false,
          error: "Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.",
        });
      }
      const statusCode =
        typeof err.status === "number" && err.status >= 400 && err.status < 600
          ? err.status
          : 500;
      res.status(statusCode).json({ success: false, error: msg });
    }
  });

  app.post("/api/inbox/inbound", async (req, res) => {
    try {
      const {
        platform = "linkedin",
        senderName = "Jordan Lee",
        senderHandle = "@jordan_ops",
        interactionType = "comment",
        content = "",
        postTitle,
        externalThreadId,
        externalActorId,
      } = req.body || {};

      if (!String(content).trim()) {
        return res.status(400).json({ success: false, error: "Incoming message content is required." });
      }
      const validInboxPlatform =
        platform === "x" || platform === "instagram" || platform === "youtube" || platform === "reddit"
          ? platform
          : "linkedin";
      const validType = interactionType === "dm" || interactionType === "mention" ? interactionType : "comment";

      const result = growthEngine.processInboundInteraction({
        platform: validInboxPlatform,
        senderName: String(senderName),
        senderHandle: String(senderHandle),
        interactionType: validType,
        content: String(content),
        postTitle: typeof postTitle === "string" ? postTitle : undefined,
        source: "manual_test",
        externalThreadId: typeof externalThreadId === "string" ? externalThreadId : undefined,
        externalActorId: typeof externalActorId === "string" ? externalActorId : undefined,
      });

      if (result.triggeredRule && result.dmLog && result.replyId) {
        const dispatch = await dispatchLiveReplyOrDm(result.thread, result.dmLog.dmSent);
        growthEngine.updateReplyDeliveryStatus(result.thread.id, result.replyId, result.dmLog.id, dispatch);
      }

      res.json({ success: true, ...result });
    } catch (error: unknown) {
      res.status(500).json({ success: false, error: (error as Error).message });
    }
  });

  // ==============================
  // 6. REAL-TIME SOCIAL WEBHOOKS (VERIFICATION + EVENT INGESTION)
  // ==============================
  app.get("/api/webhooks/config", (req, res) => {
    const endpoints = VALID_SOCIAL_PLATFORMS.map((plat) => ({
      platform: plat,
      devUrl: `${DEV_APP_URL}/api/webhooks/${plat}`,
      sharedUrl: `${SHARED_APP_URL}/api/webhooks/${plat}`,
      liveApiConnected: Boolean(
        publishingEngine.getCredentials(plat).isConfigured &&
          !publishingEngine.getCredentials(plat).isSandboxMode
      ),
    }));
    res.json({
      endpoints,
      verifyTokenHint: process.env.WEBHOOK_VERIFY_TOKEN?.trim()
        ? "Custom WEBHOOK_VERIFY_TOKEN active"
        : "Default preview token (set WEBHOOK_VERIFY_TOKEN in Secrets for production)",
      recentEvents: getRecentWebhookEvents(),
    });
  });

  app.get(["/api/webhooks/:platform", "/api/webhooks/:platform/"], (req, res) => {
    const rawParam = req.params.platform;
    if (!isValidPlatform(rawParam)) {
      return res.status(400).json({ ok: false, error: "Unsupported platform" });
    }
    const platform = normalizePlatform(rawParam) as WebhookPlatform;

    // Instagram / Meta & YouTube Hub Challenge verification
    const hubChallenge = typeof req.query["hub.challenge"] === "string" ? req.query["hub.challenge"] : "";
    const hubVerifyToken = typeof req.query["hub.verify_token"] === "string" ? req.query["hub.verify_token"] : "";
    if (hubChallenge) {
      if (platform === "instagram" && hubVerifyToken !== getWebhookVerifyToken()) {
        return res.status(403).send("Invalid verify token");
      }
      return res.status(200).send(hubChallenge);
    }

    // X Account Activity CRC Challenge
    const crcToken = typeof req.query.crc_token === "string" ? req.query.crc_token : "";
    if (platform === "x" && crcToken) {
      const secret = process.env.X_CLIENT_SECRET?.trim() || getWebhookVerifyToken();
      const hmac = crypto.createHmac("sha256", secret).update(crcToken).digest("base64");
      return res.status(200).json({ response_token: `sha256=${hmac}` });
    }

    // LinkedIn Webhook Validation Challenge
    const challengeCode = typeof req.query.challengeCode === "string" ? req.query.challengeCode : "";
    if (platform === "linkedin" && challengeCode) {
      const secret = process.env.LINKEDIN_CLIENT_SECRET?.trim() || getWebhookVerifyToken();
      const challengeResponse = crypto
        .createHmac("sha256", secret)
        .update(challengeCode)
        .digest("hex");
      return res.status(200).json({ challengeCode, challengeResponse });
    }

    return res.status(200).json({ ok: true, platform, status: "webhook_ready" });
  });

  app.post(["/api/webhooks/:platform", "/api/webhooks/:platform/"], async (req, res) => {
    const rawParam = req.params.platform;
    if (!isValidPlatform(rawParam)) {
      return res.status(400).json({ success: false, error: "Unsupported platform" });
    }
    const platform = normalizePlatform(rawParam) as WebhookPlatform;
    const rawBody =
      (req as express.Request & { rawBody?: string }).rawBody ||
      (typeof req.body === "string" ? req.body : JSON.stringify(req.body || {}));

    const sigCheck = verifyWebhookSignature(platform, req, rawBody);
    if (!sigCheck.valid) {
      return res.status(401).json({ success: false, error: sigCheck.reason || "Invalid webhook signature" });
    }

    const bodyObj =
      typeof req.body === "object" && req.body !== null
        ? (req.body as Record<string, unknown>)
        : {};
    const parsedEvents = parsePlatformWebhookEvents(platform, bodyObj, rawBody);
    if (parsedEvents.length === 0) {
      return res.status(200).json({ success: true, processed: 0, note: "Webhook acknowledged (no inbound message events)." });
    }

    const processed = await ingestWebhookBatch(platform, parsedEvents, sigCheck.verifiedBySecret);
    return res.status(200).json({ success: true, processed: processed.length, items: processed });
  });

  app.get("/api/automations", (req, res) => {
    const state = growthEngine.getInboxState();
    res.json({ rules: state.rules, logs: state.logs });
  });

  app.post("/api/automations", (req, res) => {
    try {
      const {
        name,
        platform = "all",
        keyword,
        matchType = "contains",
        dmTemplate,
        shortLinkCode,
      } = req.body || {};
      if (!name || !keyword || !dmTemplate) {
        return res.status(400).json({
          success: false,
          error: "Rule name, trigger keyword, and DM template are required.",
        });
      }
      const validPlatform =
        platform === "linkedin" ||
        platform === "x" ||
        platform === "instagram" ||
        platform === "youtube" ||
        platform === "reddit"
          ? platform
          : "all";
      const rule = growthEngine.createAutoDmRule({
        name: String(name),
        platform: validPlatform,
        keyword: String(keyword),
        matchType: matchType === "exact" ? "exact" : "contains",
        dmTemplate: String(dmTemplate),
        shortLinkCode: typeof shortLinkCode === "string" ? shortLinkCode : undefined,
      });
      res.json({ success: true, rule, rules: growthEngine.getInboxState().rules });
    } catch (error: unknown) {
      res.status(500).json({ success: false, error: (error as Error).message });
    }
  });

  app.patch("/api/automations/:id/toggle", (req, res) => {
    const rule = growthEngine.toggleAutoDmRule(req.params.id);
    if (!rule) return res.status(404).json({ success: false, error: "Rule not found" });
    res.json({ success: true, rule, rules: growthEngine.getInboxState().rules });
  });

  app.delete("/api/automations/:id", (req, res) => {
    const rules = growthEngine.deleteAutoDmRule(req.params.id);
    res.json({ success: true, rules });
  });

  // Background Scheduler: real-time 10s tick + minute cron
  const runSchedulerTick = async () => {
    try {
      const outcome = await publishingEngine.processScheduledQueue();
      if (outcome.processed > 0) {
        console.log(`[Scheduler] Processed ${outcome.processed} posts (${outcome.success} success, ${outcome.failed} failed)`);
      }
    } catch (error) {
      console.error("[Scheduler] Error running scheduled tasks:", error);
    }
  };

  cron.schedule("* * * * *", runSchedulerTick);
  setInterval(runSchedulerTick, 10000);
  setTimeout(runSchedulerTick, 2000);

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*all', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
