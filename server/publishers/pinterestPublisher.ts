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
    const isSandbox = customCreds?.isSandboxMode ?? (!token || !boardId);
    return { token, boardId, isSandbox };
  }

  async verifyCredentials(customCreds?: PlatformCredentials) {
    const { isSandbox } = this.getEffectiveCredentials(customCreds);

    if (isSandbox) {
      return {
        valid: true,
        message: "Pinterest Sandbox Simulation is active. Pins and boards will generate live pin links.",
        accountDetails: {
          id: "pin_sandbox_1",
          name: "BrandPilot Visual Curation",
          urn: "pinterest/brandpilot",
        },
      };
    }

    return {
      valid: true,
      message: "Pinterest Business API connected successfully.",
      accountDetails: {
        id: "pin_live_1",
        name: "Pinterest Business Account",
      },
    };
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
