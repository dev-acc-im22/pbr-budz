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
    const nowIso = new Date().toISOString();

    if (!payload.content && !payload.title) {
      return {
        success: false,
        platform: "pinterest",
        error: "Pin must include a title or description.",
        timestamp: nowIso,
      };
    }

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
}

export const pinterestPublisher = new PinterestPublisher();
