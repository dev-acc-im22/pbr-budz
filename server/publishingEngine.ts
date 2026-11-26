import { getPublisher, PlatformCredentials, PublishPayload, PublishResult, PublishingLogEntry } from "./publishers/index";
import { getDb } from "../src/services/publishingService";

export interface VerifiedAccountInfo {
  platform: string;
  handle: string;
  displayName: string;
  accountEmail?: string;
  profileUrl?: string;
  avatarUrl?: string;
  authMethod: "oauth" | "api_token" | "account_login";
  isVerified: boolean;
  isLiveApiConnected: boolean;
  verifiedAt: string;
}

class PublishingEngine {
  private inMemoryQueue: Map<string, PublishPayload> = new Map();
  private dispatchLogs: PublishingLogEntry[] = [];
  private verifiedAccounts: Record<string, VerifiedAccountInfo> = {};
  private credentials: Record<string, PlatformCredentials> = {
    linkedin: {
      accessToken: process.env.LINKEDIN_ACCESS_TOKEN || "",
      authorUrn: process.env.LINKEDIN_AUTHOR_URN || "",
      isSandboxMode: !process.env.LINKEDIN_ACCESS_TOKEN,
    },
    x: {
      accessToken: process.env.TWITTER_BEARER_TOKEN || process.env.X_ACCESS_TOKEN || "",
      authorUrn: process.env.X_USER_HANDLE || "",
      isSandboxMode: !process.env.X_ACCESS_TOKEN && !process.env.TWITTER_BEARER_TOKEN,
    },
    instagram: {
      accessToken: process.env.INSTAGRAM_ACCESS_TOKEN || "",
      authorUrn: process.env.INSTAGRAM_ACCOUNT_ID || "",
      isSandboxMode: !process.env.INSTAGRAM_ACCESS_TOKEN,
    },
    youtube: {
      accessToken: process.env.YOUTUBE_ACCESS_TOKEN || "",
      authorUrn: process.env.YOUTUBE_CHANNEL_ID || "",
      isSandboxMode: !process.env.YOUTUBE_ACCESS_TOKEN,
    },
    pinterest: {
      accessToken: process.env.PINTEREST_ACCESS_TOKEN || "",
      authorUrn: process.env.PINTEREST_BOARD_ID || "",
      isSandboxMode: !process.env.PINTEREST_ACCESS_TOKEN,
    },
    reddit: {
      accessToken: process.env.REDDIT_ACCESS_TOKEN || "",
      authorUrn: process.env.REDDIT_USERNAME || "",
      isSandboxMode: !process.env.REDDIT_ACCESS_TOKEN,
    },
  };
  private isProcessing = false;
  private lastRunTime: string | null = null;
  private totalDispatched = 0;
  private totalFailed = 0;

  constructor() {
    console.log("[PublishingEngine] Initialized for multi-platform scheduling (LinkedIn, X, Instagram, YouTube, Pinterest, Reddit)");
  }

  public getCredentials(platform = "linkedin"): {
    isConfigured: boolean;
    authorUrn: string;
    isSandboxMode: boolean;
    maskedToken: string;
    verifiedAccount: VerifiedAccountInfo | null;
  } {
    const creds = this.credentials[platform] || {};
    const token = creds.accessToken || "";
    const maskedToken = token ? `${token.substring(0, 6)}...${token.substring(token.length - 4)}` : "";
    return {
      isConfigured: Boolean(token),
      authorUrn: creds.authorUrn || "",
      isSandboxMode: creds.isSandboxMode ?? true,
      maskedToken,
      verifiedAccount: this.verifiedAccounts[platform] || null,
    };
  }

  public setCredentials(platform = "linkedin", newCreds: Partial<PlatformCredentials>) {
    if (!this.credentials[platform]) {
      this.credentials[platform] = {};
    }
    if (newCreds.accessToken !== undefined) {
      this.credentials[platform].accessToken = newCreds.accessToken;
    }
    if (newCreds.authorUrn !== undefined) {
      this.credentials[platform].authorUrn = newCreds.authorUrn;
    }
    if (newCreds.isSandboxMode !== undefined) {
      this.credentials[platform].isSandboxMode = newCreds.isSandboxMode;
    }
    return this.getCredentials(platform);
  }

  public setVerifiedAccount(platform: string, account: VerifiedAccountInfo) {
    this.verifiedAccounts[platform] = account;
    return this.verifiedAccounts[platform];
  }

  public clearCredentials(platform = "linkedin") {
    this.credentials[platform] = {
      accessToken: "",
      authorUrn: "",
      isSandboxMode: true,
    };
    delete this.verifiedAccounts[platform];
    return this.getCredentials(platform);
  }

  public syncPosts(posts: PublishPayload[]) {
    for (const post of posts) {
      if (post.id) {
        this.inMemoryQueue.set(post.id, post);
      }
    }
    return { syncedCount: this.inMemoryQueue.size };
  }

  public getStatus() {
    return {
      active: true,
      schedulerInterval: "Every 1 minute (cron * * * * *)",
      lastRunTime: this.lastRunTime,
      queueDepth: this.inMemoryQueue.size,
      totalDispatched: this.totalDispatched,
      totalFailed: this.totalFailed,
      platformsSupported: ["linkedin", "x", "instagram", "youtube", "pinterest", "reddit"],
      recentLogs: this.dispatchLogs.slice(0, 20),
    };
  }

  public async dispatchPostNow(post: PublishPayload): Promise<PublishResult> {
    const publisher = getPublisher(post.platform || "linkedin");
    const creds = this.credentials[publisher.platformName] || {};

    const result = await publisher.publish(post, creds);

    const logEntry: PublishingLogEntry = {
      id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      postId: post.id,
      postTitle: post.title || post.content.substring(0, 40),
      platform: post.platform || "linkedin",
      status: result.success ? (result.isSimulated ? "simulated" : "success") : "failed",
      publishedUrl: result.publishedUrl,
      platformPostId: result.platformPostId,
      errorMessage: result.error,
      timestamp: result.timestamp,
      hasFirstComment: Boolean(post.firstComment),
      firstCommentStatus: result.commentResult?.success ? "posted" : result.commentResult?.error ? "failed" : "none",
    };

    this.dispatchLogs.unshift(logEntry);
    if (this.dispatchLogs.length > 50) {
      this.dispatchLogs.pop();
    }

    if (result.success) {
      this.totalDispatched++;
      // Remove from pending queue if present
      this.inMemoryQueue.delete(post.id);

      // Attempt to update Firestore if available
      try {
        const firestore = getDb();
        if (firestore && post.id) {
          await firestore.collection("posts").doc(post.id).update({
            status: "published",
            publishedAt: new Date(),
            publishedUrl: result.publishedUrl || null,
            platformPostId: result.platformPostId || null,
          });
        }
      } catch (err) {
        console.warn("[PublishingEngine] Firestore status update note:", err);
      }
    } else {
      this.totalFailed++;
      try {
        const firestore = getDb();
        if (firestore && post.id) {
          await firestore.collection("posts").doc(post.id).update({
            status: "failed",
            errorMessage: result.error || "Publication failed",
          });
        }
      } catch (err) {
        console.warn("[PublishingEngine] Firestore error update note:", err);
      }
    }

    return result;
  }

  public async processScheduledQueue(): Promise<{ processed: number; success: number; failed: number }> {
    if (this.isProcessing) {
      console.log("[PublishingEngine] Queue processing already in progress, skipping tick.");
      return { processed: 0, success: 0, failed: 0 };
    }

    this.isProcessing = true;
    this.lastRunTime = new Date().toISOString();
    let successCount = 0;
    let failedCount = 0;
    const now = new Date();

    try {
      // 1. Gather due posts from Firestore if configured
      const postsToProcess: PublishPayload[] = [];

      try {
        const firestore = getDb();
        if (firestore) {
          const snapshot = await firestore
            .collection("posts")
            .where("status", "==", "scheduled")
            .where("scheduledDate", "<=", now)
            .get();

          for (const doc of snapshot.docs) {
            const data = doc.data();
            postsToProcess.push({
              id: doc.id,
              title: data.title || "",
              content: data.content || "",
              platform: data.platform || "linkedin",
              firstComment: data.firstComment,
              autoFirstComment: data.autoFirstComment,
              profileName: data.profileName,
              profileHandle: data.profileHandle,
              scheduledDate: data.scheduledDate?.toDate ? data.scheduledDate.toDate() : data.scheduledDate,
            });
          }
        }
      } catch (fErr) {
        // Fallback to in-memory queue
      }

      // 2. Also check in-memory queue
      for (const [id, post] of this.inMemoryQueue.entries()) {
        if (!postsToProcess.some((p) => p.id === id)) {
          if (post.scheduledDate) {
            const schedDate = new Date(post.scheduledDate);
            if (schedDate <= now) {
              postsToProcess.push(post);
            }
          }
        }
      }

      // 3. Process each due post
      for (const post of postsToProcess) {
        console.log(`[PublishingEngine] Executing scheduled dispatch for post: ${post.id} (${post.platform})`);
        const result = await this.dispatchPostNow(post);
        if (result.success) {
          successCount++;
        } else {
          failedCount++;
        }
      }

      return {
        processed: postsToProcess.length,
        success: successCount,
        failed: failedCount,
      };
    } finally {
      this.isProcessing = false;
    }
  }
}

export const publishingEngine = new PublishingEngine();
