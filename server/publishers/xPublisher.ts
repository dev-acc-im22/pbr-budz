import axios from "axios";
import { PlatformPublisher, PublishPayload, PublishResult, PlatformCredentials } from "./types.js";

export class XPublisher implements PlatformPublisher {
  public platformName = "x";

  private getEffectiveCredentials(customCreds?: PlatformCredentials): {
    token: string;
    isSandbox: boolean;
  } {
    const token = customCreds?.accessToken || process.env.TWITTER_BEARER_TOKEN || process.env.X_ACCESS_TOKEN || "";
    const isSandbox = customCreds?.isSandboxMode ?? !token;
    return { token, isSandbox };
  }

  async verifyCredentials(customCreds?: PlatformCredentials) {
    const { token, isSandbox } = this.getEffectiveCredentials(customCreds);

    if (isSandbox) {
      return {
        valid: true,
        message: "X (Twitter) Sandbox Simulation is active. Tweets will simulate dispatch with live thread previews.",
        accountDetails: {
          id: "x_sandbox_1",
          name: "BrandPilot Creator",
          urn: "@brandpilot_ai",
        },
      };
    }

    if (!token) {
      return {
        valid: false,
        message: "No X / Twitter API credentials provided. Using simulation mode.",
      };
    }

    try {
      const response = await axios.get("https://api.twitter.com/2/users/me", {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 8000,
      });

      const user = response.data?.data;
      return {
        valid: true,
        message: `Successfully connected to X as @${user?.username || "user"}!`,
        accountDetails: {
          id: user?.id,
          name: user?.name,
          urn: `@${user?.username}`,
        },
      };
    } catch (error: unknown) {
      const axiosErr = error as { response?: { data?: { detail?: string } }; message?: string };
      const msg = axiosErr.response?.data?.detail || axiosErr.message || "Failed to verify X credentials";
      return {
        valid: false,
        message: `X API error: ${msg}`,
      };
    }
  }

  async publish(payload: PublishPayload, customCreds?: PlatformCredentials): Promise<PublishResult> {
    const { token, isSandbox } = this.getEffectiveCredentials(customCreds);
    const nowIso = new Date().toISOString();

    if (!payload.content || payload.content.trim().length === 0) {
      return {
        success: false,
        platform: "x",
        error: "Tweet content cannot be empty.",
        timestamp: nowIso,
      };
    }

    const handle = (payload.profileHandle || "creator").replace(/^@/, "");
    const threadTweets =
      Array.isArray(payload.tweets) && payload.tweets.length > 0
        ? payload.tweets.map((t) => t.trim()).filter(Boolean)
        : payload.content.length > 280 && payload.content.includes("\n\n")
        ? payload.content
            .split(/\n\n+/)
            .map((t) => t.trim())
            .filter(Boolean)
        : [payload.content.trim()];

    // Sandbox / Simulation
    if (isSandbox || !token) {
      const simulatedTweetId = `${Date.now()}`;
      const simulatedUrl = `https://x.com/${handle}/status/${simulatedTweetId}`;

      let commentResult: { success: boolean; commentId?: string; error?: string } | undefined = undefined;

      if (payload.firstComment && payload.firstComment.trim()) {
        const simReplyId = `${Date.now() + 1}`;
        commentResult = {
          success: true,
          commentId: simReplyId,
        };
      }

      return {
        success: true,
        platform: "x",
        isSimulated: true,
        platformPostId: simulatedTweetId,
        publishedUrl: simulatedUrl,
        timestamp: nowIso,
        commentResult,
        details: {
          characterCount: payload.content.length,
          tweetCount: threadTweets.length,
          handle,
          mode: "sandbox_simulation",
        },
      };
    }

    // Production X API v2 Dispatch (single tweet or threaded reply chain)
    try {
      let rootTweetId: string | undefined;
      let previousTweetId: string | undefined;

      for (const tweetText of threadTweets) {
        const body: Record<string, unknown> = { text: tweetText.slice(0, 280) };
        if (previousTweetId) {
          body.reply = { in_reply_to_tweet_id: previousTweetId };
        }
        const tweetResponse = await axios.post(
          "https://api.twitter.com/2/tweets",
          body,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            timeout: 10000,
          }
        );
        const createdId = tweetResponse.data?.data?.id as string | undefined;
        if (!rootTweetId) rootTweetId = createdId;
        previousTweetId = createdId;
      }

      const tweetId = rootTweetId;
      const publishedUrl = `https://x.com/${handle}/status/${tweetId}`;

      let commentResult: { success: boolean; commentId?: string; error?: string } | undefined = undefined;

      if (payload.firstComment && payload.firstComment.trim() && (previousTweetId || tweetId)) {
        try {
          const replyResponse = await axios.post(
            "https://api.twitter.com/2/tweets",
            {
              text: payload.firstComment.slice(0, 280),
              reply: { in_reply_to_tweet_id: previousTweetId || tweetId },
            },
            {
              headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
              },
              timeout: 10000,
            }
          );
          commentResult = {
            success: true,
            commentId: replyResponse.data?.data?.id,
          };
        } catch (cErr: unknown) {
          const err = cErr as Error;
          commentResult = { success: false, error: err.message };
        }
      }

      return {
        success: true,
        platform: "x",
        isSimulated: false,
        platformPostId: tweetId,
        publishedUrl,
        timestamp: nowIso,
        commentResult,
      };
    } catch (error: unknown) {
      const axiosErr = error as { response?: { data?: { detail?: string; title?: string } }; message?: string };
      const errorMsg = axiosErr.response?.data?.detail || axiosErr.response?.data?.title || axiosErr.message || "Failed to publish tweet";
      return {
        success: false,
        platform: "x",
        error: `X Publishing Error: ${errorMsg}`,
        timestamp: nowIso,
      };
    }
  }
}

export const xPublisher = new XPublisher();
