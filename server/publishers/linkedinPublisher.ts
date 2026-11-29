import axios from "axios";
import { PlatformPublisher, PublishPayload, PublishResult, PlatformCredentials } from "./types.js";

export class LinkedInPublisher implements PlatformPublisher {
  public platformName = "linkedin";

  private getEffectiveCredentials(customCreds?: PlatformCredentials): {
    token: string;
    authorUrn: string;
    isSandbox: boolean;
  } {
    const token = customCreds?.accessToken || process.env.LINKEDIN_ACCESS_TOKEN || "";
    const authorUrn = customCreds?.authorUrn || process.env.LINKEDIN_AUTHOR_URN || "";
    const isSandbox = customCreds?.isSandboxMode ?? (!token || !authorUrn);

    return { token, authorUrn, isSandbox };
  }

  async verifyCredentials(customCreds?: PlatformCredentials) {
    const { token, authorUrn, isSandbox } = this.getEffectiveCredentials(customCreds);

    if (isSandbox) {
      return {
        valid: true,
        message: "Sandbox / Developer Simulation Mode is active. Posts will simulate dispatch and generate live preview links without calling LinkedIn production endpoints.",
        accountDetails: {
          id: "sandbox_dev_1",
          name: "Developer Sandbox Profile",
          urn: authorUrn || "urn:li:person:sandbox_developer",
        },
      };
    }

    if (!token) {
      return {
        valid: false,
        message: "No LinkedIn Access Token provided. Please add LINKEDIN_ACCESS_TOKEN or configure credentials.",
      };
    }

    try {
      // Test the token against the standard LinkedIn OpenID userinfo endpoint
      const response = await axios.get("https://api.linkedin.com/v2/userinfo", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        timeout: 8000,
      });

      const data = response.data;
      const verifiedUrn = authorUrn || (data.sub ? `urn:li:person:${data.sub}` : undefined);

      return {
        valid: true,
        message: `Successfully authenticated as ${data.name || data.given_name || "LinkedIn User"}!`,
        accountDetails: {
          id: data.sub,
          name: data.name,
          email: data.email,
          avatarUrl: data.picture,
          urn: verifiedUrn,
        },
      };
    } catch (error: unknown) {
      const axiosErr = error as { response?: { data?: { message?: string } }; message?: string };
      const errMsg = axiosErr.response?.data?.message || axiosErr.message || "Failed to verify LinkedIn token";
      return {
        valid: false,
        message: `LinkedIn API error: ${errMsg}`,
      };
    }
  }

  async publish(payload: PublishPayload, customCreds?: PlatformCredentials): Promise<PublishResult> {
    const { token, authorUrn, isSandbox } = this.getEffectiveCredentials(customCreds);
    const nowIso = new Date().toISOString();

    // 1. Validation check
    if (!payload.content || payload.content.trim().length === 0) {
      return {
        success: false,
        platform: "linkedin",
        error: "Post content cannot be empty.",
        timestamp: nowIso,
      };
    }

    if (payload.content.length > 3000) {
      return {
        success: false,
        platform: "linkedin",
        error: `Post exceeds LinkedIn character limit (${payload.content.length}/3000 characters).`,
        timestamp: nowIso,
      };
    }

    // 2. Sandbox / Simulation Mode
    if (isSandbox || !token || !authorUrn) {
      const simulatedId = `urn:li:share:${Date.now()}`;
      const simulatedUrl = `https://www.linkedin.com/feed/update/${simulatedId}`;
      const commentResult =
        payload.firstComment && payload.firstComment.trim()
          ? { success: true, commentId: `urn:li:comment:${Date.now()}` }
          : undefined;

      return {
        success: true,
        platform: "linkedin",
        platformPostId: simulatedId,
        publishedUrl: simulatedUrl,
        isSimulated: true,
        commentResult,
        timestamp: nowIso,
        details: {
          note: "Executed via Developer Sandbox. Set LINKEDIN_ACCESS_TOKEN and LINKEDIN_AUTHOR_URN to dispatch directly to live LinkedIn feed.",
          author: authorUrn || "urn:li:person:sandbox_developer",
        },
      };
    }

    // 3. Live LinkedIn API dispatch (UGC Posts API)
    try {
      const formattedAuthor = authorUrn.startsWith("urn:li:") ? authorUrn : `urn:li:person:${authorUrn}`;

      const requestBody = {
        author: formattedAuthor,
        lifecycleState: "PUBLISHED",
        specificContent: {
          "com.linkedin.ugc.ShareContent": {
            shareCommentary: {
              text: payload.content,
            },
            shareMediaCategory: "NONE",
          },
        },
        visibility: {
          "com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC",
        },
      };

      const ugcResponse = await axios.post("https://api.linkedin.com/v2/ugcPosts", requestBody, {
        headers: {
          Authorization: `Bearer ${token}`,
          "X-Restli-Protocol-Version": "2.0.0",
          "Content-Type": "application/json",
        },
        timeout: 15000,
      });

      const postId = ugcResponse.data.id || ugcResponse.headers["x-restli-id"] || "";
      const publishedUrl = postId ? `https://www.linkedin.com/feed/update/${postId}` : "https://www.linkedin.com/feed/";

      let commentResult: { success: boolean; commentId?: string; error?: string } | undefined;
      if (payload.firstComment && payload.firstComment.trim() && postId) {
        try {
          const commentRes = await axios.post(
            `https://api.linkedin.com/v2/socialActions/${encodeURIComponent(postId)}/comments`,
            {
              actor: formattedAuthor,
              message: {
                text: payload.firstComment.trim(),
              },
            },
            {
              headers: {
                Authorization: `Bearer ${token}`,
                "X-Restli-Protocol-Version": "2.0.0",
                "Content-Type": "application/json",
              },
              timeout: 10000,
            }
          );
          commentResult = {
            success: true,
            commentId: commentRes.data?.id || commentRes.headers["x-restli-id"] || `li_comment_${Date.now()}`,
          };
        } catch (cErr: unknown) {
          commentResult = { success: false, error: (cErr as Error).message };
        }
      }

      return {
        success: true,
        platform: "linkedin",
        platformPostId: postId,
        publishedUrl,
        isSimulated: false,
        commentResult,
        timestamp: nowIso,
        details: {
          response: ugcResponse.data,
        },
      };
    } catch (error: unknown) {
      const axiosErr = error as { response?: { data?: { message?: string; serviceErrorCode?: number } }; message?: string };
      console.error("LinkedIn publish failed:", axiosErr.response?.data || axiosErr.message);
      const errMsg =
        axiosErr.response?.data?.message ||
        (axiosErr.response?.data?.serviceErrorCode ? `Error code ${axiosErr.response.data.serviceErrorCode}` : null) ||
        axiosErr.message ||
        "Unknown error publishing to LinkedIn";

      return {
        success: false,
        platform: "linkedin",
        error: `LinkedIn dispatch failed: ${errMsg}`,
        timestamp: nowIso,
        details: axiosErr.response?.data as Record<string, unknown> | undefined,
      };
    }
  }
}

export const linkedinPublisher = new LinkedInPublisher();
