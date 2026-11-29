import axios from "axios";
import { PlatformPublisher, PublishPayload, PublishResult, PlatformCredentials } from "./types.js";

export class PinterestPublisher implements PlatformPublisher {
  public platformName = "pinterest";

  private getEffectiveCredentials(customCreds?: PlatformCredentials): {
    token: string;
    boardId: string;
    isSandbox: boolean;
  } {
    const token = customCreds?.accessToken || process.env.PINTEREST_ACCESS_TOKEN || "";
    const boardId = customCreds?.authorUrn || process.env.PINTEREST_BOARD_ID || "";
    const isSandbox = customCreds?.isSandboxMode ?? !token;
    return { token, boardId, isSandbox };
  }

  async verifyCredentials(customCreds?: PlatformCredentials) {
    const { token, boardId, isSandbox } = this.getEffectiveCredentials(customCreds);

    if (isSandbox) {
      return {
        valid: true,
        message: "Pinterest Sandbox Simulation is active. Pins and boards will generate live pin links.",
        accountDetails: {
          id: "pin_sandbox_1",
          name: "BrandPilot Visual Curation",
          urn: boardId || "pinterest/brandpilot",
        },
      };
    }

    if (!token) {
      return {
        valid: false,
        message: "No Pinterest OAuth Access Token provided.",
      };
    }

    try {
      const response = await axios.get("https://api.pinterest.com/v5/user_account", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        timeout: 8000,
      });

      const user = response.data;
      return {
        valid: true,
        message: `Connected to Pinterest account @${user?.username || "pinterest_user"}!`,
        accountDetails: {
          id: user?.username,
          name: user?.business_name || user?.username,
          avatarUrl: user?.profile_image,
          urn: user?.username ? `@${user.username}` : boardId,
        },
      };
    } catch (error: unknown) {
      const axiosErr = error as { response?: { data?: { message?: string } }; message?: string };
      const msg = axiosErr.response?.data?.message || axiosErr.message || "Failed to verify Pinterest token";
      return {
        valid: false,
        message: `Pinterest API error: ${msg}`,
      };
    }
  }

  async publish(payload: PublishPayload, customCreds?: PlatformCredentials): Promise<PublishResult> {
    const { token, boardId, isSandbox } = this.getEffectiveCredentials(customCreds);
    const nowIso = new Date().toISOString();

    if (!payload.content && !payload.title) {
      return {
        success: false,
        platform: "pinterest",
        error: "Pin must include a title or description.",
        timestamp: nowIso,
      };
    }

    if (isSandbox || !token) {
      const pinId = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
      const publishedUrl = `https://www.pinterest.com/pin/${pinId}/`;

      return {
        success: true,
        platform: "pinterest",
        isSimulated: true,
        platformPostId: pinId,
        publishedUrl,
        timestamp: nowIso,
        details: {
          pinTitle: payload.title,
          descriptionLength: payload.content.length,
          mode: "sandbox_simulation",
        },
      };
    }

    try {
      let resolvedBoardId = boardId && !boardId.startsWith("@") && !boardId.includes("/") ? boardId : "";
      if (!resolvedBoardId) {
        const boardsRes = await axios.get("https://api.pinterest.com/v5/boards", {
          headers: { Authorization: `Bearer ${token}` },
          params: { page_size: 5 },
          timeout: 8000,
        });
        resolvedBoardId = boardsRes.data?.items?.[0]?.id || "";
      }

      if (!resolvedBoardId) {
        return {
          success: false,
          platform: "pinterest",
          error: "Pinterest live publish requires at least one board (or set Board ID in Channels).",
          timestamp: nowIso,
        };
      }

      const imageUrl =
        payload.mediaUrls?.[0] ||
        "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1080";

      const pinRes = await axios.post(
        "https://api.pinterest.com/v5/pins",
        {
          board_id: resolvedBoardId,
          title: (payload.title || payload.content).slice(0, 100),
          description: payload.content.slice(0, 500),
          media_source: {
            source_type: "image_url",
            url: imageUrl,
          },
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          timeout: 15000,
        }
      );

      const pinId = String(pinRes.data?.id || Date.now());
      return {
        success: true,
        platform: "pinterest",
        isSimulated: false,
        platformPostId: pinId,
        publishedUrl: `https://www.pinterest.com/pin/${pinId}/`,
        timestamp: nowIso,
        details: {
          boardId: resolvedBoardId,
          pinTitle: payload.title,
        },
      };
    } catch (error: unknown) {
      const axiosErr = error as { response?: { data?: { message?: string } }; message?: string };
      const errMsg = axiosErr.response?.data?.message || axiosErr.message || "Failed to create Pinterest Pin";
      return {
        success: false,
        platform: "pinterest",
        error: `Pinterest Publishing Error: ${errMsg}`,
        timestamp: nowIso,
      };
    }
  }
}

export const pinterestPublisher = new PinterestPublisher();
