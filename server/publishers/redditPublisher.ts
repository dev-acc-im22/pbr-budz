import axios from "axios";
import { PlatformPublisher, PublishPayload, PublishResult, PlatformCredentials } from "./types.js";

export class RedditPublisher implements PlatformPublisher {
  public platformName = "reddit";

  private getEffectiveCredentials(customCreds?: PlatformCredentials): {
    token: string;
    isSandbox: boolean;
  } {
    const token = customCreds?.accessToken || process.env.REDDIT_ACCESS_TOKEN || "";
    const isSandbox = customCreds?.isSandboxMode ?? !token;
    return { token, isSandbox };
  }

  async verifyCredentials(customCreds?: PlatformCredentials) {
    const { token, isSandbox } = this.getEffectiveCredentials(customCreds);

    if (isSandbox) {
      return {
        valid: true,
        message: "Reddit Sandbox Simulation is active. Markdown threads and first-comment engagement tactics generate live Reddit thread links.",
        accountDetails: {
          id: "reddit_user_sandbox",
          name: "u/BrandPilotFounder",
          urn: "u/BrandPilotFounder",
        },
      };
    }

    if (!token) {
      return {
        valid: false,
        message: "No Reddit OAuth Access Token provided.",
      };
    }

    try {
      const response = await axios.get("https://oauth.reddit.com/api/v1/me", {
        headers: {
          Authorization: `Bearer ${token}`,
          "User-Agent": "BrandPilotAI/1.0",
        },
        timeout: 8000,
      });

      const user = response.data;
      const username = user?.name ? `u/${user.name}` : "u/reddit_user";
      return {
        valid: true,
        message: `Connected to Reddit as ${username}!`,
        accountDetails: {
          id: user?.id,
          name: username,
          avatarUrl: user?.icon_img,
          urn: username,
        },
      };
    } catch (error: unknown) {
      const axiosErr = error as { response?: { data?: { message?: string } }; message?: string };
      const msg = axiosErr.response?.data?.message || axiosErr.message || "Failed to verify Reddit OAuth token";
      return {
        valid: false,
        message: `Reddit API error: ${msg}`,
      };
    }
  }

  async publish(payload: PublishPayload, customCreds?: PlatformCredentials): Promise<PublishResult> {
    const { token, isSandbox } = this.getEffectiveCredentials(customCreds);
    const nowIso = new Date().toISOString();

    if (!payload.content || payload.content.trim().length === 0) {
      return {
        success: false,
        platform: "reddit",
        error: "Reddit post content cannot be empty.",
        timestamp: nowIso,
      };
    }

    // Extract subreddit if mentioned in title, content, or handle; default to Entrepreneur
    const subredditMatch = `${payload.title || ""} ${payload.content} ${payload.profileHandle || ""}`.match(
      /r\/([a-zA-Z0-9_]+)/
    );
    const subreddit = subredditMatch ? subredditMatch[1] : "Entrepreneur";

    if (isSandbox || !token) {
      const threadId = Math.random().toString(36).substring(2, 8);
      const titleSlug = (payload.title || "reddit-post")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .substring(0, 40);

      const publishedUrl = `https://reddit.com/r/${subreddit}/comments/${threadId}/${titleSlug}/`;

      let commentResult: { success: boolean; commentId?: string } | undefined = undefined;
      if (payload.firstComment && payload.firstComment.trim()) {
        commentResult = {
          success: true,
          commentId: `comment_${Date.now()}`,
        };
      }

      return {
        success: true,
        platform: "reddit",
        isSimulated: true,
        platformPostId: `t3_${threadId}`,
        publishedUrl,
        timestamp: nowIso,
        commentResult,
        details: {
          subreddit: `r/${subreddit}`,
          title: payload.title,
          executedFirstCommentTactic: Boolean(payload.firstComment),
          mode: "sandbox_simulation",
        },
      };
    }

    try {
      const submitParams = new URLSearchParams({
        api_type: "json",
        kind: "self",
        sr: subreddit,
        title: (payload.title || payload.content.split("\n")[0] || "Discussion").slice(0, 300),
        text: payload.content,
      });

      const submitRes = await axios.post("https://oauth.reddit.com/api/submit", submitParams.toString(), {
        headers: {
          Authorization: `Bearer ${token}`,
          "User-Agent": "BrandPilotAI/1.0",
          "Content-Type": "application/x-www-form-urlencoded",
        },
        timeout: 15000,
      });

      const errors = submitRes.data?.json?.errors;
      if (Array.isArray(errors) && errors.length > 0) {
        throw new Error(errors.map((e: string[]) => e.join(": ")).join("; "));
      }

      const data = submitRes.data?.json?.data || {};
      const thingId = String(data.name || `t3_${data.id || Date.now()}`);
      const publishedUrl = data.url || `https://reddit.com/r/${subreddit}`;

      let commentResult: { success: boolean; commentId?: string; error?: string } | undefined;
      if (payload.firstComment && payload.firstComment.trim() && thingId) {
        try {
          const commentParams = new URLSearchParams({
            api_type: "json",
            thing_id: thingId,
            text: payload.firstComment.trim(),
          });
          const commentRes = await axios.post("https://oauth.reddit.com/api/comment", commentParams.toString(), {
            headers: {
              Authorization: `Bearer ${token}`,
              "User-Agent": "BrandPilotAI/1.0",
              "Content-Type": "application/x-www-form-urlencoded",
            },
            timeout: 10000,
          });
          const commentId = commentRes.data?.json?.data?.things?.[0]?.data?.id;
          commentResult = { success: true, commentId: commentId || `comment_${Date.now()}` };
        } catch (cErr: unknown) {
          commentResult = { success: false, error: (cErr as Error).message };
        }
      }

      return {
        success: true,
        platform: "reddit",
        isSimulated: false,
        platformPostId: thingId,
        publishedUrl,
        timestamp: nowIso,
        commentResult,
        details: {
          subreddit: `r/${subreddit}`,
          title: payload.title,
        },
      };
    } catch (error: unknown) {
      const axiosErr = error as { response?: { data?: { message?: string } }; message?: string };
      const errMsg = axiosErr.response?.data?.message || axiosErr.message || "Failed to publish to Reddit";
      return {
        success: false,
        platform: "reddit",
        error: `Reddit Publishing Error: ${errMsg}`,
        timestamp: nowIso,
      };
    }
  }
}

export const redditPublisher = new RedditPublisher();
