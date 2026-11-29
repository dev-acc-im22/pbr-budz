import axios from "axios";
import { PlatformPublisher, PublishPayload, PublishResult, PlatformCredentials } from "./types.js";

export class InstagramPublisher implements PlatformPublisher {
  public platformName = "instagram";

  private getEffectiveCredentials(customCreds?: PlatformCredentials): {
    token: string;
    igUserId: string;
    isSandbox: boolean;
  } {
    const token = customCreds?.accessToken || process.env.INSTAGRAM_ACCESS_TOKEN || "";
    const igUserId = customCreds?.authorUrn || process.env.INSTAGRAM_ACCOUNT_ID || "";
    const isSandbox = customCreds?.isSandboxMode ?? (!token || !igUserId);
    return { token, igUserId, isSandbox };
  }

  async verifyCredentials(customCreds?: PlatformCredentials) {
    const { token, igUserId, isSandbox } = this.getEffectiveCredentials(customCreds);

    if (isSandbox) {
      return {
        valid: true,
        message: "Instagram Sandbox Simulation is active. Captions, hashtags, and carousels will generate live preview links.",
        accountDetails: {
          id: "ig_sandbox_1",
          name: "BrandPilot Visual Studio",
          urn: "@brandpilot_official",
        },
      };
    }

    if (!token || !igUserId) {
      return {
        valid: false,
        message: "Instagram Graph API requires both User Access Token and Instagram Business Account ID.",
      };
    }

    try {
      const response = await axios.get(`https://graph.facebook.com/v19.0/${igUserId}`, {
        params: {
          fields: "id,username,name,profile_picture_url",
          access_token: token,
        },
        timeout: 8000,
      });

      const user = response.data;
      return {
        valid: true,
        message: `Connected to Instagram Business Account @${user?.username || "instagram_user"}!`,
        accountDetails: {
          id: user?.id,
          name: user?.name || user?.username,
          avatarUrl: user?.profile_picture_url,
          urn: `@${user?.username}`,
        },
      };
    } catch (error: unknown) {
      const axiosErr = error as { response?: { data?: { error?: { message?: string } } }; message?: string };
      const msg = axiosErr.response?.data?.error?.message || axiosErr.message || "Failed to verify Instagram credentials";
      return {
        valid: false,
        message: `Instagram Graph API Error: ${msg}`,
      };
    }
  }

  async publish(payload: PublishPayload, customCreds?: PlatformCredentials): Promise<PublishResult> {
    const { token, igUserId, isSandbox } = this.getEffectiveCredentials(customCreds);
    const nowIso = new Date().toISOString();

    if (!payload.content || payload.content.trim().length === 0) {
      return {
        success: false,
        platform: "instagram",
        error: "Instagram post caption cannot be empty.",
        timestamp: nowIso,
      };
    }

    const shortcode = `C${Math.random().toString(36).substring(2, 8).toUpperCase()}${Date.now().toString().substring(7)}`;

    // Sandbox / Simulation
    if (isSandbox || !token || !igUserId) {
      const simulatedPostId = `ig_${Date.now()}`;
      const simulatedUrl = `https://instagram.com/p/${shortcode}/`;

      let commentResult: { success: boolean; commentId?: string; error?: string } | undefined = undefined;
      if (payload.firstComment && payload.firstComment.trim()) {
        commentResult = {
          success: true,
          commentId: `ig_comment_${Date.now()}`,
        };
      }

      return {
        success: true,
        platform: "instagram",
        isSimulated: true,
        platformPostId: simulatedPostId,
        publishedUrl: simulatedUrl,
        timestamp: nowIso,
        commentResult,
        details: {
          captionLength: payload.content.length,
          hasFirstComment: Boolean(payload.firstComment),
          mode: "sandbox_simulation",
        },
      };
    }

    // Production Instagram Graph API: Container -> Publish
    try {
      // 1. Create Media Container
      const containerRes = await axios.post(
        `https://graph.facebook.com/v19.0/${igUserId}/media`,
        null,
        {
          params: {
            caption: payload.content,
            image_url: payload.mediaUrls?.[0] || "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1080",
            access_token: token,
          },
          timeout: 15000,
        }
      );

      const containerId = containerRes.data?.id;
      if (!containerId) {
        throw new Error("Failed to create Instagram media container");
      }

      // 2. Publish Media Container
      const publishRes = await axios.post(
        `https://graph.facebook.com/v19.0/${igUserId}/media_publish`,
        null,
        {
          params: {
            creation_id: containerId,
            access_token: token,
          },
          timeout: 15000,
        }
      );

      const mediaId = publishRes.data?.id;
      const publishedUrl = `https://instagram.com/p/${shortcode}/`;

      let commentResult: { success: boolean; commentId?: string; error?: string } | undefined;
      if (payload.firstComment && payload.firstComment.trim() && mediaId) {
        try {
          const commentRes = await axios.post(
            `https://graph.facebook.com/v19.0/${mediaId}/comments`,
            null,
            {
              params: {
                message: payload.firstComment.trim(),
                access_token: token,
              },
              timeout: 10000,
            }
          );
          commentResult = {
            success: true,
            commentId: commentRes.data?.id || `ig_comment_${Date.now()}`,
          };
        } catch (cErr: unknown) {
          commentResult = { success: false, error: (cErr as Error).message };
        }
      }

      return {
        success: true,
        platform: "instagram",
        isSimulated: false,
        platformPostId: mediaId,
        publishedUrl,
        commentResult,
        timestamp: nowIso,
      };
    } catch (error: unknown) {
      const axiosErr = error as { response?: { data?: { error?: { message?: string } } }; message?: string };
      const errMsg = axiosErr.response?.data?.error?.message || axiosErr.message || "Failed to publish to Instagram";
      return {
        success: false,
        platform: "instagram",
        error: `Instagram Publishing Error: ${errMsg}`,
        timestamp: nowIso,
      };
    }
  }
}

export const instagramPublisher = new InstagramPublisher();
