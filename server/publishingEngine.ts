import fs from "fs";
import path from "path";
import { EventEmitter } from "events";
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

export interface QueueSlot {
  id: string;
  time: string;
  label: string;
  days: number[];
}

export interface DispatchedOutcome {
  status: "published" | "failed";
  publishedAt?: string;
  publishedUrl?: string;
  platformPostId?: string;
  errorMessage?: string;
  platform: string;
  updatedAt: string;
}

export interface PendingFirstComment {
  id: string;
  postId: string;
  postTitle: string;
  platform: string;
  platformPostId?: string;
  publishedUrl?: string;
  comment: string;
  delayLabel: string;
  executeAt: string;
  status: "scheduled" | "posted" | "failed";
  createdAt: string;
  executedAt?: string;
  errorMessage?: string;
}

export interface EvergreenItemRecord {
  id: string;
  title: string;
  content: string;
  platform: "linkedin" | "youtube" | "instagram" | "x" | "pinterest" | "reddit";
  targetPlatforms: ("linkedin" | "youtube" | "instagram" | "x" | "pinterest" | "reddit")[];
  recycleDays: number;
  status: "active" | "paused" | "recycled";
  viralityScore: number;
  views: number;
  likes: number;
  reposts: number;
  comments: number;
  originalPublishedDate: string;
  lastRecycledDate?: string | null;
  nextScheduledDate: string;
  autoPilot: boolean;
  preferredStrategy: "ai_hook_remix" | "contrarian" | "story" | "step_by_step" | "direct_repost";
  tags: string[];
}

export interface ServerUserSettings {
  timezone: string;
  bio: string;
  smartScheduling: boolean;
  emailDigest: boolean;
  evergreenAutoQueue: boolean;
  defaultFirstCommentDelay?: string;
  defaultAutoFirstComment?: boolean;
  timeSlots?: Array<{ time: string; hours: number; days: boolean[] }>;
}

interface PersistedPublishingStore {
  queue: PublishPayload[];
  dispatchLogs: PublishingLogEntry[];
  pendingFirstComments: PendingFirstComment[];
  evergreenItems: EvergreenItemRecord[];
  verifiedAccounts: Record<string, VerifiedAccountInfo>;
  credentials: Record<string, PlatformCredentials>;
  queueSlots: QueueSlot[];
  dispatchedOutcomes: Record<string, DispatchedOutcome>;
  totalDispatched: number;
  totalFailed: number;
  userSettings: ServerUserSettings;
}

const DEFAULT_QUEUE_SLOTS: QueueSlot[] = [
  { id: "slot_morning", time: "09:00", label: "Morning Peak", days: [1, 2, 3, 4, 5] },
  { id: "slot_midday", time: "13:30", label: "Midday Buzz", days: [1, 2, 3, 4, 5] },
  { id: "slot_evening", time: "18:00", label: "Evening Catchup", days: [0, 1, 2, 3, 4, 5, 6] },
];

const DEFAULT_USER_SETTINGS: ServerUserSettings = {
  timezone: "America/Los_Angeles (Pacific Time - GMT-7)",
  bio: "Head of Growth @ BrandPilot. Scaling multi-channel presence across 6 networks.",
  smartScheduling: true,
  emailDigest: true,
  evergreenAutoQueue: true,
  defaultFirstCommentDelay: "Immediately",
  defaultAutoFirstComment: true,
  timeSlots: [
    { time: "08:15 AM", hours: 8, days: [true, true, true, true, true, false, false] },
    { time: "12:15 PM", hours: 12, days: [true, true, true, true, true, false, false] },
    { time: "05:15 PM", hours: 17, days: [true, true, true, true, true, true, true] },
  ],
};

export const normalizePlatformKey = (platform = "linkedin"): string => {
  const lower = String(platform || "linkedin").toLowerCase().trim();
  if (lower === "twitter") return "x";
  return lower;
};

class PublishingEngine {
  public events = new EventEmitter();

  private readonly dataDir = path.join(process.cwd(), ".brandpilot-data");
  private readonly storePath = path.join(process.cwd(), ".brandpilot-data", "publishing-store.json");

  private inMemoryQueue: Map<string, PublishPayload> = new Map();
  private dispatchLogs: PublishingLogEntry[] = [];
  private pendingFirstComments: PendingFirstComment[] = [];
  private evergreenItems: EvergreenItemRecord[] = [];
  private lastAutopilotCheckMs = 0;
  private verifiedAccounts: Record<string, VerifiedAccountInfo> = {};
  private queueSlots: QueueSlot[] = [...DEFAULT_QUEUE_SLOTS];
  private dispatchedOutcomes: Record<string, DispatchedOutcome> = {};
  private userSettings: ServerUserSettings = { ...DEFAULT_USER_SETTINGS };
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
    this.events.setMaxListeners(100);
    this.loadStore();
    console.log("[PublishingEngine] Initialized for multi-platform scheduling (LinkedIn, X, Instagram, YouTube, Pinterest, Reddit)");
  }

  private emitUpdate(type: string, payload: unknown) {
    this.events.emit("update", {
      type,
      timestamp: new Date().toISOString(),
      payload,
    });
  }

  private loadStore() {
    try {
      if (!fs.existsSync(this.storePath)) return;
      const raw = fs.readFileSync(this.storePath, "utf8");
      if (!raw.trim()) return;
      const parsed = JSON.parse(raw) as Partial<PersistedPublishingStore>;

      if (Array.isArray(parsed.queue)) {
        this.inMemoryQueue = new Map();
        for (const post of parsed.queue) {
          if (post && post.id) {
            this.inMemoryQueue.set(post.id, post);
          }
        }
      }
      if (Array.isArray(parsed.dispatchLogs)) {
        this.dispatchLogs = parsed.dispatchLogs.slice(0, 50);
      }
      if (Array.isArray(parsed.pendingFirstComments)) {
        this.pendingFirstComments = parsed.pendingFirstComments.slice(0, 100);
      }
      if (Array.isArray(parsed.evergreenItems)) {
        this.evergreenItems = parsed.evergreenItems;
      }
      if (parsed.verifiedAccounts && typeof parsed.verifiedAccounts === "object") {
        this.verifiedAccounts = parsed.verifiedAccounts;
      }
      if (parsed.credentials && typeof parsed.credentials === "object") {
        for (const [plat, creds] of Object.entries(parsed.credentials)) {
          const normalized = normalizePlatformKey(plat);
          this.credentials[normalized] = {
            ...this.credentials[normalized],
            ...creds,
          };
        }
      }
      if (Array.isArray(parsed.queueSlots) && parsed.queueSlots.length > 0) {
        this.queueSlots = parsed.queueSlots;
      }
      if (parsed.dispatchedOutcomes && typeof parsed.dispatchedOutcomes === "object") {
        this.dispatchedOutcomes = parsed.dispatchedOutcomes;
      }
      if (typeof parsed.totalDispatched === "number") {
        this.totalDispatched = parsed.totalDispatched;
      }
      if (typeof parsed.totalFailed === "number") {
        this.totalFailed = parsed.totalFailed;
      }
      if (parsed.userSettings && typeof parsed.userSettings === "object") {
        this.userSettings = {
          ...DEFAULT_USER_SETTINGS,
          ...parsed.userSettings,
        };
      }
    } catch (err) {
      console.warn("[PublishingEngine] Failed to load persisted publishing store:", err);
    }
  }

  private persistStore() {
    try {
      fs.mkdirSync(this.dataDir, { recursive: true });
      const payload: PersistedPublishingStore = {
        queue: Array.from(this.inMemoryQueue.values()),
        dispatchLogs: this.dispatchLogs.slice(0, 50),
        pendingFirstComments: this.pendingFirstComments.slice(0, 100),
        evergreenItems: this.evergreenItems,
        verifiedAccounts: this.verifiedAccounts,
        credentials: this.credentials,
        queueSlots: this.queueSlots,
        dispatchedOutcomes: this.dispatchedOutcomes,
        totalDispatched: this.totalDispatched,
        totalFailed: this.totalFailed,
        userSettings: this.userSettings,
      };
      fs.writeFileSync(this.storePath, JSON.stringify(payload, null, 2), "utf8");
    } catch (err) {
      console.warn("[PublishingEngine] Failed to persist publishing store:", err);
    }
  }

  public getRawCredentials(platform = "linkedin"): PlatformCredentials {
    const key = normalizePlatformKey(platform);
    return { ...(this.credentials[key] || {}) };
  }

  public getCredentials(platform = "linkedin"): {
    isConfigured: boolean;
    authorUrn: string;
    isSandboxMode: boolean;
    maskedToken: string;
    hasRefreshToken: boolean;
    expiresAt?: string;
    verifiedAccount: VerifiedAccountInfo | null;
  } {
    const key = normalizePlatformKey(platform);
    const creds = this.credentials[key] || {};
    const token = creds.accessToken || "";
    const maskedToken = token ? `${token.substring(0, 6)}...${token.substring(token.length - 4)}` : "";
    return {
      isConfigured: Boolean(token),
      authorUrn: creds.authorUrn || "",
      isSandboxMode: creds.isSandboxMode ?? true,
      maskedToken,
      hasRefreshToken: Boolean(creds.refreshToken),
      expiresAt: creds.expiresAt,
      verifiedAccount: this.verifiedAccounts[key] || null,
    };
  }

  public setCredentials(platform = "linkedin", newCreds: Partial<PlatformCredentials>) {
    const key = normalizePlatformKey(platform);
    if (!this.credentials[key]) {
      this.credentials[key] = {};
    }
    if (newCreds.accessToken !== undefined) {
      this.credentials[key].accessToken = newCreds.accessToken;
    }
    if (newCreds.refreshToken !== undefined) {
      this.credentials[key].refreshToken = newCreds.refreshToken;
    }
    if (newCreds.expiresAt !== undefined) {
      this.credentials[key].expiresAt = newCreds.expiresAt;
    }
    if (newCreds.authorUrn !== undefined) {
      this.credentials[key].authorUrn = newCreds.authorUrn;
    }
    if (newCreds.isSandboxMode !== undefined) {
      this.credentials[key].isSandboxMode = newCreds.isSandboxMode;
    }
    this.persistStore();
    return this.getCredentials(key);
  }

  public setVerifiedAccount(platform: string, account: VerifiedAccountInfo) {
    const key = normalizePlatformKey(platform);
    this.verifiedAccounts[key] = account;
    this.persistStore();
    return this.verifiedAccounts[key];
  }

  public clearCredentials(platform = "linkedin") {
    const key = normalizePlatformKey(platform);
    this.credentials[key] = {
      accessToken: "",
      authorUrn: "",
      isSandboxMode: true,
    };
    delete this.verifiedAccounts[key];
    this.persistStore();
    return this.getCredentials(key);
  }

  public getQueueSlots(): QueueSlot[] {
    return this.queueSlots;
  }

  public setQueueSlots(slots: QueueSlot[]): QueueSlot[] {
    if (Array.isArray(slots)) {
      this.queueSlots = slots;
      this.persistStore();
      this.emitUpdate("slots_updated", { slots: this.queueSlots });
    }
    return this.queueSlots;
  }

  public getNextAvailableSlot(tzOffsetMinutes?: number): { nextSlotTime: string; formatted: string } {
    const nowMs = Date.now();
    const hasOffset = typeof tzOffsetMinutes === "number" && Number.isFinite(tzOffsetMinutes);
    const offsetMs = hasOffset ? tzOffsetMinutes * 60 * 1000 : 0;

    const occupiedTimestamps = Array.from(this.inMemoryQueue.values())
      .map((p) => (p.scheduledDate ? new Date(p.scheduledDate).getTime() : NaN))
      .filter((ts) => Number.isFinite(ts));

    const isSlotOccupied = (candidateMs: number) => {
      return occupiedTimestamps.some((ts) => Math.abs(ts - candidateMs) < 15 * 60 * 1000);
    };

    const sortedSlots = [...this.queueSlots].sort((a, b) => a.time.localeCompare(b.time));
    let nextDate: Date | null = null;
    let matchedHour = 9;
    let matchedMinute = 0;

    for (let dayOffset = 0; dayOffset <= 30 && !nextDate; dayOffset++) {
      let targetDay: number;
      let year = 0;
      let month = 0;
      let dateNum = 0;
      let checkLocalDate: Date | null = null;

      if (hasOffset) {
        const shifted = new Date(nowMs - offsetMs);
        shifted.setUTCDate(shifted.getUTCDate() + dayOffset);
        targetDay = shifted.getUTCDay();
        year = shifted.getUTCFullYear();
        month = shifted.getUTCMonth();
        dateNum = shifted.getUTCDate();
      } else {
        checkLocalDate = new Date(nowMs);
        checkLocalDate.setDate(checkLocalDate.getDate() + dayOffset);
        targetDay = checkLocalDate.getDay();
      }

      for (const slot of sortedSlots) {
        if (!Array.isArray(slot.days) || !slot.days.includes(targetDay)) continue;
        const [sH, sM] = String(slot.time || "09:00").split(":").map(Number);
        if (Number.isNaN(sH) || Number.isNaN(sM)) continue;

        let candidateMs: number;
        if (hasOffset) {
          candidateMs = Date.UTC(year, month, dateNum, sH, sM, 0, 0) + offsetMs;
        } else {
          const candidate = new Date(checkLocalDate!);
          candidate.setHours(sH, sM, 0, 0);
          candidateMs = candidate.getTime();
        }

        if (candidateMs <= nowMs + 5 * 60 * 1000) continue;
        if (isSlotOccupied(candidateMs)) continue;

        nextDate = new Date(candidateMs);
        matchedHour = sH;
        matchedMinute = sM;
        break;
      }
    }

    const formatClock = (h24: number, m: number) => {
      const period = h24 >= 12 ? "PM" : "AM";
      const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
      return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${period}`;
    };

    return {
      nextSlotTime: nextDate ? nextDate.toISOString() : new Date(nowMs + 3600000).toISOString(),
      formatted: nextDate ? formatClock(matchedHour, matchedMinute) : "In 1 hour",
    };
  }

  public getUserSettings(): ServerUserSettings {
    return this.userSettings;
  }

  public setUserSettings(partial: Partial<ServerUserSettings>): ServerUserSettings {
    this.userSettings = {
      ...this.userSettings,
      ...partial,
    };

    if (Array.isArray(partial.timeSlots)) {
      this.queueSlots = partial.timeSlots.map((slot, index) => {
        const hh = String(slot.hours ?? 9).padStart(2, "0");
        const timeMatch = String(slot.time || "").match(/(\d{1,2}):(\d{2})/);
        const mins = timeMatch ? timeMatch[2] : "00";
        const days: number[] = [];
        if (Array.isArray(slot.days)) {
          // slot.days is Monday-indexed [Mon..Sun] -> convert to JS getDay() [0..6]
          slot.days.forEach((enabled, dIdx) => {
            if (enabled) {
              days.push(dIdx === 6 ? 0 : dIdx + 1);
            }
          });
        }
        return {
          id: `slot_${index}_${hh}${mins}`,
          time: `${hh}:${mins}`,
          label: `Peak Slot ${index + 1}`,
          days: days.length > 0 ? days : [1, 2, 3, 4, 5],
        };
      });
    }

    this.persistStore();
    this.emitUpdate("settings_updated", this.userSettings);
    return this.userSettings;
  }

  public upsertScheduledPost(post: PublishPayload) {
    if (!post?.id) return { queued: false };
    const normalized: PublishPayload = {
      ...post,
      platform: normalizePlatformKey(post.platform),
      status: post.status || "scheduled",
    };

    if (normalized.status !== "scheduled") {
      this.inMemoryQueue.delete(normalized.id);
      this.persistStore();
      this.emitUpdate("queue_updated", { queueDepth: this.inMemoryQueue.size });
      return { queued: false };
    }

    // Re-scheduling clears prior outcome if scheduled for a future time
    const schedTime = normalized.scheduledDate ? new Date(normalized.scheduledDate).getTime() : NaN;
    if (this.dispatchedOutcomes[normalized.id] && Number.isFinite(schedTime) && schedTime > Date.now() - 5000) {
      delete this.dispatchedOutcomes[normalized.id];
    }

    this.inMemoryQueue.set(normalized.id, normalized);
    this.persistStore();
    this.emitUpdate("queue_updated", { queueDepth: this.inMemoryQueue.size, postId: normalized.id });
    return { queued: true, queueDepth: this.inMemoryQueue.size };
  }

  public removeScheduledPost(postId: string) {
    const removed = this.inMemoryQueue.delete(postId);
    if (removed) {
      this.persistStore();
      this.emitUpdate("queue_updated", { queueDepth: this.inMemoryQueue.size, removedId: postId });
    }
    return { removed, queueDepth: this.inMemoryQueue.size };
  }

  public syncPosts(posts: PublishPayload[], replaceQueue = false) {
    if (replaceQueue) {
      this.inMemoryQueue.clear();
    }

    for (const post of posts) {
      if (!post?.id) continue;
      if (post.status && post.status !== "scheduled") {
        this.inMemoryQueue.delete(post.id);
        continue;
      }

      // Guard against stale client state re-queueing an already-dispatched post
      const priorOutcome = this.dispatchedOutcomes[post.id];
      if (priorOutcome) {
        const schedMs = post.scheduledDate ? new Date(post.scheduledDate).getTime() : 0;
        const outcomeMs = new Date(priorOutcome.updatedAt).getTime();
        // Skip stale client re-sync unless user explicitly rescheduled later than outcome time
        if (!Number.isFinite(schedMs) || schedMs <= outcomeMs) {
          continue;
        }
        delete this.dispatchedOutcomes[post.id];
      }

      this.inMemoryQueue.set(post.id, {
        ...post,
        platform: normalizePlatformKey(post.platform),
        status: "scheduled",
      });
    }

    this.persistStore();
    this.emitUpdate("queue_updated", { queueDepth: this.inMemoryQueue.size });
    return { syncedCount: this.inMemoryQueue.size };
  }

  public getJobsSnapshot() {
    return {
      queue: Array.from(this.inMemoryQueue.values()),
      dispatchedOutcomes: this.dispatchedOutcomes,
      dispatchLogs: this.dispatchLogs.slice(0, 20),
    };
  }

  public getStatus() {
    return {
      active: true,
      schedulerInterval: "Real-time worker (10s tick + cron * * * * *)",
      lastRunTime: this.lastRunTime,
      queueDepth: this.inMemoryQueue.size,
      totalDispatched: this.totalDispatched,
      totalFailed: this.totalFailed,
      platformsSupported: ["linkedin", "x", "instagram", "youtube", "pinterest", "reddit"],
      recentLogs: this.dispatchLogs.slice(0, 20),
      pendingFirstComments: this.pendingFirstComments.slice(0, 30),
    };
  }

  private parseFirstCommentDelayMs(delayLabel?: string): number {
    if (!delayLabel) return 0;
    const normalized = delayLabel.toLowerCase();
    if (normalized.includes("immediate")) return 0;
    const minMatch = normalized.match(/(\d+)\s*min/i);
    if (minMatch) return Number(minMatch[1]) * 60 * 1000;
    const hourMatch = normalized.match(/(\d+)\s*hour/i);
    if (hourMatch) return Number(hourMatch[1]) * 60 * 60 * 1000;
    return 0;
  }

  public async dispatchPostNow(post: PublishPayload): Promise<PublishResult> {
    const normalizedPlatform = normalizePlatformKey(post.platform || "linkedin");
    const normalizedPost: PublishPayload = {
      ...post,
      platform: normalizedPlatform,
    };

    if (normalizedPost.id) {
      this.emitUpdate("post_status_updated", {
        id: normalizedPost.id,
        status: "publishing",
        platform: normalizedPlatform,
      });
    }

    const shouldAttachFirstComment =
      Boolean(normalizedPost.firstComment?.trim()) && normalizedPost.autoFirstComment !== false;
    const delayLabel =
      normalizedPost.firstCommentDelay || this.userSettings.defaultFirstCommentDelay || "Immediately";
    const delayMs = shouldAttachFirstComment ? this.parseFirstCommentDelayMs(delayLabel) : 0;

    const payloadForPublisher: PublishPayload = {
      ...normalizedPost,
      firstComment: shouldAttachFirstComment && delayMs === 0 ? normalizedPost.firstComment?.trim() : undefined,
    };

    const publisher = getPublisher(normalizedPlatform);
    const creds = this.credentials[publisher.platformName] || {};

    const result = await publisher.publish(payloadForPublisher, creds);

    let firstCommentStatus: "posted" | "scheduled" | "failed" | "none" = "none";
    if (shouldAttachFirstComment) {
      if (result.success && delayMs > 0) {
        const pendingEntry: PendingFirstComment = {
          id: `fc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          postId: normalizedPost.id,
          postTitle: normalizedPost.title || normalizedPost.content.substring(0, 40),
          platform: normalizedPlatform,
          platformPostId: result.platformPostId,
          publishedUrl: result.publishedUrl,
          comment: normalizedPost.firstComment!.trim(),
          delayLabel,
          executeAt: new Date(Date.now() + delayMs).toISOString(),
          status: "scheduled",
          createdAt: new Date().toISOString(),
        };
        this.pendingFirstComments.unshift(pendingEntry);
        if (this.pendingFirstComments.length > 100) {
          this.pendingFirstComments.pop();
        }
        firstCommentStatus = "scheduled";
        this.emitUpdate("first_comment_updated", { entry: pendingEntry });
      } else if (delayMs === 0) {
        firstCommentStatus = result.commentResult?.success
          ? "posted"
          : result.commentResult?.error || !result.success
          ? "failed"
          : "none";
      } else {
        firstCommentStatus = "failed";
      }
    }

    const logEntry: PublishingLogEntry = {
      id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      postId: normalizedPost.id,
      postTitle: normalizedPost.title || normalizedPost.content.substring(0, 40),
      platform: normalizedPlatform,
      status: result.success ? (result.isSimulated ? "simulated" : "success") : "failed",
      publishedUrl: result.publishedUrl,
      platformPostId: result.platformPostId,
      errorMessage: result.error,
      timestamp: result.timestamp,
      hasFirstComment: shouldAttachFirstComment,
      firstCommentStatus,
    };

    this.dispatchLogs.unshift(logEntry);
    if (this.dispatchLogs.length > 50) {
      this.dispatchLogs.pop();
    }

    if (result.success) {
      this.totalDispatched++;
      if (normalizedPost.id) {
        this.inMemoryQueue.delete(normalizedPost.id);
        this.dispatchedOutcomes[normalizedPost.id] = {
          status: "published",
          publishedAt: result.timestamp,
          publishedUrl: result.publishedUrl,
          platformPostId: result.platformPostId,
          platform: normalizedPlatform,
          updatedAt: new Date().toISOString(),
        };
      }

      try {
        const firestore = getDb();
        if (firestore && normalizedPost.id) {
          await firestore.collection("posts").doc(normalizedPost.id).update({
            status: "published",
            publishedAt: new Date(),
            publishedUrl: result.publishedUrl || null,
            platformPostId: result.platformPostId || null,
          });
        }
      } catch (err) {
        console.warn("[PublishingEngine] Firestore status update note:", err);
      }

      if (normalizedPost.id) {
        this.emitUpdate("post_status_updated", {
          id: normalizedPost.id,
          status: "published",
          publishedAt: result.timestamp,
          publishedUrl: result.publishedUrl,
          platformPostId: result.platformPostId,
          platform: normalizedPlatform,
        });
      }
    } else {
      this.totalFailed++;
      if (normalizedPost.id) {
        this.inMemoryQueue.delete(normalizedPost.id);
        this.dispatchedOutcomes[normalizedPost.id] = {
          status: "failed",
          errorMessage: result.error || "Publication failed",
          platform: normalizedPlatform,
          updatedAt: new Date().toISOString(),
        };
      }

      try {
        const firestore = getDb();
        if (firestore && normalizedPost.id) {
          await firestore.collection("posts").doc(normalizedPost.id).update({
            status: "failed",
            errorMessage: result.error || "Publication failed",
          });
        }
      } catch (err) {
        console.warn("[PublishingEngine] Firestore error update note:", err);
      }

      if (normalizedPost.id) {
        this.emitUpdate("post_status_updated", {
          id: normalizedPost.id,
          status: "failed",
          errorMessage: result.error || "Publication failed",
          platform: normalizedPlatform,
        });
      }
    }

    this.persistStore();
    return result;
  }

  public async processScheduledQueue(): Promise<{ processed: number; success: number; failed: number }> {
    if (this.isProcessing) {
      return { processed: 0, success: 0, failed: 0 };
    }

    this.isProcessing = true;
    this.lastRunTime = new Date().toISOString();
    let successCount = 0;
    let failedCount = 0;
    const now = new Date();

    try {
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
              platform: normalizePlatformKey(data.platform || "linkedin"),
              firstComment: data.firstComment,
              autoFirstComment: data.autoFirstComment,
              profileName: data.profileName,
              profileHandle: data.profileHandle,
              scheduledDate: data.scheduledDate?.toDate ? data.scheduledDate.toDate() : data.scheduledDate,
            });
          }
        }
      } catch {
        // Fallback to persistent queue
      }

      for (const [id, post] of this.inMemoryQueue.entries()) {
        if (!postsToProcess.some((p) => p.id === id)) {
          if (post.scheduledDate) {
            const schedDate = new Date(post.scheduledDate);
            if (!Number.isNaN(schedDate.getTime()) && schedDate <= now) {
              postsToProcess.push(post);
            }
          }
        }
      }

      for (const post of postsToProcess) {
        console.log(`[PublishingEngine] Executing scheduled dispatch for post: ${post.id} (${post.platform})`);
        const result = await this.dispatchPostNow(post);
        if (result.success) {
          successCount++;
        } else {
          failedCount++;
        }
      }

      await this.processPendingFirstComments();

      if (this.userSettings.evergreenAutoQueue && Date.now() - this.lastAutopilotCheckMs >= 60_000) {
        this.lastAutopilotCheckMs = Date.now();
        await this.runEvergreenAutopilot(false);
      }

      this.persistStore();
      return {
        processed: postsToProcess.length,
        success: successCount,
        failed: failedCount,
      };
    } finally {
      this.isProcessing = false;
    }
  }

  private async processPendingFirstComments(): Promise<void> {
    const nowMs = Date.now();
    let changed = false;

    for (const item of this.pendingFirstComments) {
      if (item.status !== "scheduled") continue;
      const executeMs = new Date(item.executeAt).getTime();
      if (!Number.isFinite(executeMs) || executeMs > nowMs) continue;

      try {
        const creds = this.credentials[item.platform];
        if (item.platform === "x" && creds?.accessToken && !creds.isSandboxMode && item.platformPostId) {
          const axios = (await import("axios")).default;
          await axios.post(
            "https://api.twitter.com/2/tweets",
            {
              text: item.comment.slice(0, 280),
              reply: { in_reply_to_tweet_id: item.platformPostId },
            },
            {
              headers: {
                Authorization: `Bearer ${creds.accessToken}`,
                "Content-Type": "application/json",
              },
              timeout: 10000,
            }
          );
        } else if (
          item.platform === "linkedin" &&
          creds?.accessToken &&
          creds?.authorUrn &&
          !creds.isSandboxMode &&
          item.platformPostId
        ) {
          const axios = (await import("axios")).default;
          const formattedAuthor = creds.authorUrn.startsWith("urn:li:")
            ? creds.authorUrn
            : `urn:li:person:${creds.authorUrn}`;
          await axios.post(
            `https://api.linkedin.com/v2/socialActions/${encodeURIComponent(item.platformPostId)}/comments`,
            {
              actor: formattedAuthor,
              message: { text: item.comment },
            },
            {
              headers: {
                Authorization: `Bearer ${creds.accessToken}`,
                "X-Restli-Protocol-Version": "2.0.0",
                "Content-Type": "application/json",
              },
              timeout: 10000,
            }
          );
        }

        item.status = "posted";
        item.executedAt = new Date().toISOString();
        const matchingLog = this.dispatchLogs.find((l) => l.postId === item.postId && l.hasFirstComment);
        if (matchingLog) {
          matchingLog.firstCommentStatus = "posted";
        }
        changed = true;
        this.emitUpdate("first_comment_updated", { entry: item });
      } catch (err: unknown) {
        item.status = "failed";
        item.executedAt = new Date().toISOString();
        item.errorMessage = (err as Error).message || "Delayed first comment failed";
        const matchingLog = this.dispatchLogs.find((l) => l.postId === item.postId && l.hasFirstComment);
        if (matchingLog) {
          matchingLog.firstCommentStatus = "failed";
        }
        changed = true;
        this.emitUpdate("first_comment_updated", { entry: item });
      }
    }

    if (changed) {
      this.persistStore();
    }
  }

  // ==============================
  // Evergreen Auto-Queue Management
  // ==============================
  public getEvergreenItems(): EvergreenItemRecord[] {
    return this.evergreenItems;
  }

  public syncEvergreenItems(items: EvergreenItemRecord[], replace = false): EvergreenItemRecord[] {
    if (!Array.isArray(items)) return this.evergreenItems;
    if (replace) {
      this.evergreenItems = items;
    } else {
      const existingMap = new Map(this.evergreenItems.map((i) => [i.id, i]));
      for (const incoming of items) {
        if (incoming?.id) {
          existingMap.set(incoming.id, incoming);
        }
      }
      this.evergreenItems = Array.from(existingMap.values());
    }
    this.persistStore();
    this.emitUpdate("evergreen_updated", { count: this.evergreenItems.length });
    return this.evergreenItems;
  }

  public upsertEvergreenItem(item: EvergreenItemRecord): EvergreenItemRecord {
    const idx = this.evergreenItems.findIndex((i) => i.id === item.id);
    if (idx >= 0) {
      this.evergreenItems[idx] = item;
    } else {
      this.evergreenItems.unshift(item);
    }
    this.persistStore();
    this.emitUpdate("evergreen_updated", { itemId: item.id });
    return item;
  }

  public toggleEvergreenItem(id: string): EvergreenItemRecord | null {
    const item = this.evergreenItems.find((i) => i.id === id);
    if (!item) return null;
    item.status = item.status === "active" ? "paused" : "active";
    this.persistStore();
    this.emitUpdate("evergreen_updated", { itemId: item.id, status: item.status });
    return item;
  }

  public deleteEvergreenItem(id: string): EvergreenItemRecord[] {
    this.evergreenItems = this.evergreenItems.filter((i) => i.id !== id);
    this.persistStore();
    this.emitUpdate("evergreen_updated", { deletedId: id });
    return this.evergreenItems;
  }

  public recycleEvergreenItem(
    id: string,
    payload?: {
      title?: string;
      content?: string;
      platform?: string;
      scheduledDate?: string;
      tags?: string[];
    }
  ): { item: EvergreenItemRecord | null; queuedPost: PublishPayload | null } {
    const item = this.evergreenItems.find((i) => i.id === id);
    if (!item && !payload?.content) {
      return { item: null, queuedPost: null };
    }

    const slot = this.getNextAvailableSlot();
    const targetPlatform = normalizePlatformKey(payload?.platform || item?.platform || "linkedin");
    const targetDate = payload?.scheduledDate || slot.nextSlotTime;

    const queuedPost: PublishPayload = {
      id: `eg_post_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      title: payload?.title || `Remix: ${item?.title || "Evergreen Winner"}`,
      content: payload?.content || item?.content || "",
      platform: targetPlatform,
      status: "scheduled",
      scheduledDate: targetDate,
    };

    this.upsertScheduledPost(queuedPost);

    if (item) {
      const daysAhead = item.recycleDays || 60;
      item.lastRecycledDate = new Date().toISOString();
      item.nextScheduledDate = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();
      item.views = Math.round((item.views || 1000) * 1.15);
      item.likes = Math.round((item.likes || 50) * 1.12);
    }

    this.persistStore();
    this.emitUpdate("evergreen_updated", { itemId: id, queuedPost });
    return { item: item || null, queuedPost };
  }

  public async runEvergreenAutopilot(forceRun = false): Promise<{
    recycledCount: number;
    recycledItems: EvergreenItemRecord[];
    queuedPosts: PublishPayload[];
  }> {
    if (!this.userSettings.evergreenAutoQueue && !forceRun) {
      return { recycledCount: 0, recycledItems: [], queuedPosts: [] };
    }

    const nowMs = Date.now();
    const eligible = this.evergreenItems.filter((item) => {
      if (item.status !== "active" || !item.autoPilot) return false;
      if (item.lastRecycledDate && nowMs - new Date(item.lastRecycledDate).getTime() < 60 * 60 * 1000 && !forceRun) {
        return false;
      }
      const nextMs = item.nextScheduledDate ? new Date(item.nextScheduledDate).getTime() : Infinity;
      const origMs = item.originalPublishedDate ? new Date(item.originalPublishedDate).getTime() : nowMs;
      const daysSinceOrig = (nowMs - origMs) / (1000 * 60 * 60 * 24);
      if (nextMs <= nowMs) return true;
      if (forceRun && !item.lastRecycledDate && daysSinceOrig >= item.recycleDays) return true;
      return false;
    });

    const targets = eligible.length > 0 ? eligible : forceRun ? this.evergreenItems.filter((i) => i.status === "active").slice(0, 1) : [];
    const recycledItems: EvergreenItemRecord[] = [];
    const queuedPosts: PublishPayload[] = [];

    for (const item of targets.slice(0, 3)) {
      let remixedTitle = `Auto-Pilot Remix: ${item.title}`;
      let remixedContent = item.content;

      try {
        const { handleGeminiAction } = await import("./geminiServer");
        const remix = (await handleGeminiAction("remixEvergreenPost", {
          originalTitle: item.title,
          originalContent: item.content,
          originalPlatform: item.platform,
          targetPlatform: item.platform,
          recycleDays: item.recycleDays,
          strategy: item.preferredStrategy,
        })) as { remixedPost?: { title?: string; content?: string } } | null;

        if (remix?.remixedPost?.content) {
          remixedContent = remix.remixedPost.content;
        }
        if (remix?.remixedPost?.title) {
          remixedTitle = remix.remixedPost.title;
        }
      } catch {
        remixedContent = `Quick tactical reminder:\n\n${item.content}`;
      }

      const outcome = this.recycleEvergreenItem(item.id, {
        title: remixedTitle,
        content: remixedContent,
        platform: item.platform,
      });

      if (outcome.item) recycledItems.push(outcome.item);
      if (outcome.queuedPost) queuedPosts.push(outcome.queuedPost);
    }

    return {
      recycledCount: queuedPosts.length,
      recycledItems,
      queuedPosts,
    };
  }
}

export const publishingEngine = new PublishingEngine();
