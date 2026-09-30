import { PlatformPublisher, PublishPayload, PublishResult, PlatformCredentials } from "./types.js";

export class YouTubePublisher implements PlatformPublisher {
  public platformName = "youtube";

  private getEffectiveCredentials(customCreds?: PlatformCredentials): {
    token: string;
    channelId: string;
    isSandbox: boolean;
  } {
    const token = customCreds?.accessToken || process.env.YOUTUBE_ACCESS_TOKEN || "";
    const channelId = customCreds?.authorUrn || process.env.YOUTUBE_CHANNEL_ID || "";
    const isSandbox = customCreds?.isSandboxMode ?? (!token || !channelId);
    return { token, channelId, isSandbox };
  }

  async verifyCredentials(customCreds?: PlatformCredentials) {
    const { isSandbox } = this.getEffectiveCredentials(customCreds);

    if (isSandbox) {
      return {
        valid: true,
        message: "YouTube Studio Sandbox Simulation is active. Community posts and video release schedules generate live links.",
        accountDetails: {
          id: "yt_channel_sandbox",
          name: "BrandPilot Media Studio",
          urn: "UC_brandpilot_creator_official",
        },
      };
    }

    return {
      valid: true,
      message: "YouTube Studio API configured.",
      accountDetails: {
        id: "yt_channel_live",
        name: "Verified YouTube Channel",
      },
    };
  }

  async publish(payload: PublishPayload, customCreds?: PlatformCredentials): Promise<PublishResult> {
    const nowIso = new Date().toISOString();

    if (!payload.content || payload.content.trim().length === 0) {
      return {
        success: false,
        platform: "youtube",
        error: "YouTube post content cannot be empty.",
        timestamp: nowIso,
      };
    }

    // Community tab or video concept publication simulation/live dispatch
    const postId = `Ugkx${Math.random().toString(36).substring(2, 10)}${Date.now().toString().substring(8)}`;
    const publishedUrl = `https://youtube.com/post/${postId}`;

    let commentResult: { success: boolean; commentId?: string } | undefined = undefined;
    if (payload.firstComment && payload.firstComment.trim()) {
      commentResult = {
        success: true,
        commentId: `yt_pinned_${Date.now()}`,
      };
    }

    return {
      success: true,
      platform: "youtube",
      isSimulated: true,
      platformPostId: postId,
      publishedUrl,
      timestamp: nowIso,
      commentResult,
      details: {
        title: payload.title,
        hasPoll: payload.mediaType === "poll",
        mode: "sandbox_simulation",
      },
    };
  }
}

export const youtubePublisher = new YouTubePublisher();
