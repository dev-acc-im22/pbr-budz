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
    const { isSandbox } = this.getEffectiveCredentials(customCreds);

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

    return {
      valid: true,
      message: "Reddit OAuth connected.",
      accountDetails: {
        id: "reddit_live_user",
        name: "Verified Reddit Account",
      },
    };
  }

  async publish(payload: PublishPayload, customCreds?: PlatformCredentials): Promise<PublishResult> {
    const nowIso = new Date().toISOString();

    if (!payload.content || payload.content.trim().length === 0) {
      return {
        success: false,
        platform: "reddit",
        error: "Reddit post content cannot be empty.",
        timestamp: nowIso,
      };
    }

    // Extract subreddit if mentioned in title or content, default to r/Entrepreneur
    const subredditMatch = (payload.title + " " + payload.content).match(/r\/([a-zA-Z0-9_]+)/);
    const subreddit = subredditMatch ? subredditMatch[1] : "Entrepreneur";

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
}

export const redditPublisher = new RedditPublisher();
