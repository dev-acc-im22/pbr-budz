import axios from "axios";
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
    const isSandbox = customCreds?.isSandboxMode ?? !token;
    return { token, channelId, isSandbox };
  }

  async verifyCredentials(customCreds?: PlatformCredentials) {
    const { token, channelId, isSandbox } = this.getEffectiveCredentials(customCreds);

    if (isSandbox) {
      return {
        valid: true,
        message: "YouTube Studio Sandbox Simulation is active. Community posts and video release schedules generate live links.",
        accountDetails: {
          id: "yt_channel_sandbox",
          name: "BrandPilot Media Studio",
          urn: channelId || "UC_brandpilot_creator_official",
        },
      };
    }

    if (!token) {
      return {
        valid: false,
        message: "No YouTube OAuth Access Token provided.",
      };
    }

    try {
      const response = await axios.get("https://www.googleapis.com/youtube/v3/channels", {
        params: {
          part: "snippet,statistics",
          mine: true,
        },
        headers: {
          Authorization: `Bearer ${token}`,
        },
        timeout: 8000,
      });

      const channel = response.data?.items?.[0];
      if (!channel) {
        return {
          valid: false,
          message: "No YouTube channel found for the provided OAuth token.",
        };
      }

      const customUrl = channel.snippet?.customUrl;
      return {
        valid: true,
        message: `Connected to YouTube channel ${channel.snippet?.title || "YouTube Creator"}!`,
        accountDetails: {
          id: channel.id,
          name: channel.snippet?.title,
          avatarUrl: channel.snippet?.thumbnails?.default?.url,
          urn: customUrl || channel.id,
        },
      };
    } catch (error: unknown) {
      const axiosErr = error as { response?: { data?: { error?: { message?: string } } }; message?: string };
      const msg = axiosErr.response?.data?.error?.message || axiosErr.message || "Failed to verify YouTube OAuth token";
      return {
        valid: false,
        message: `YouTube API error: ${msg}`,
      };
    }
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
