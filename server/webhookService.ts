import crypto from "crypto";
import axios from "axios";
import type { Request } from "express";
import { publishingEngine } from "./publishingEngine";
import { growthEngine, InboxThread, SocialPlatform } from "./growthEngine";

export type WebhookPlatform = "linkedin" | "x" | "instagram" | "youtube" | "pinterest" | "reddit";

export interface WebhookEventLog {
  id: string;
  platform: WebhookPlatform;
  eventType: string;
  senderHandle: string;
  preview: string;
  signatureVerified: boolean;
  triggeredRuleName?: string;
  deliveryMode: "live_api" | "sandbox";
  receivedAt: string;
}

const recentWebhookEvents: WebhookEventLog[] = [];

export function getWebhookVerifyToken(): string {
  return process.env.WEBHOOK_VERIFY_TOKEN?.trim() || "brandpilot_verify_token";
}

export function getRecentWebhookEvents(): WebhookEventLog[] {
  return recentWebhookEvents.slice(0, 25);
}

function recordWebhookEvent(evt: WebhookEventLog) {
  recentWebhookEvents.unshift(evt);
  if (recentWebhookEvents.length > 50) {
    recentWebhookEvents.length = 50;
  }
  growthEngine.broadcast("webhook_received", evt);
}

function safeTimingEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyWebhookSignature(
  platform: WebhookPlatform,
  req: Request,
  rawBody: string
): { valid: boolean; verifiedBySecret: boolean; reason?: string } {
  // Check Meta / Instagram SHA-256 signature if secret configured
  if (platform === "instagram") {
    const secret =
      process.env.INSTAGRAM_WEBHOOK_SECRET?.trim() ||
      process.env.INSTAGRAM_CLIENT_SECRET?.trim();
    const sig = req.get("x-hub-signature-256");
    if (secret && sig) {
      const expected =
        "sha256=" + crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
      const ok = safeTimingEqual(sig, expected);
      return { valid: ok, verifiedBySecret: true, reason: ok ? undefined : "Invalid X-Hub-Signature-256" };
    }
  }

  // Check X Account Activity SHA-256 signature if secret configured
  if (platform === "x") {
    const secret = process.env.X_CLIENT_SECRET?.trim();
    const sig = req.get("x-twitter-webhooks-signature");
    if (secret && sig) {
      const expected =
        "sha256=" + crypto.createHmac("sha256", secret).update(rawBody).digest("base64");
      const ok = safeTimingEqual(sig, expected);
      return { valid: ok, verifiedBySecret: true, reason: ok ? undefined : "Invalid X-Twitter-Webhooks-Signature" };
    }
  }

  // Check LinkedIn HMAC-SHA256 signature if secret configured
  if (platform === "linkedin") {
    const secret = process.env.LINKEDIN_CLIENT_SECRET?.trim();
    const sig = req.get("x-li-signature");
    if (secret && sig) {
      const expected =
        "hmacsha256=" + crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
      const ok = safeTimingEqual(sig, expected);
      return { valid: ok, verifiedBySecret: true, reason: ok ? undefined : "Invalid X-LI-Signature" };
    }
  }

  // Optional shared token header check if caller provided x-webhook-token and env token is set
  const envToken = process.env.WEBHOOK_VERIFY_TOKEN?.trim();
  const headerToken = req.get("x-webhook-token")?.trim();
  if (envToken && headerToken) {
    const ok = safeTimingEqual(headerToken, envToken);
    return { valid: ok, verifiedBySecret: true, reason: ok ? undefined : "Invalid X-Webhook-Token" };
  }

  return { valid: true, verifiedBySecret: false };
}

export interface NormalizedInboundEvent {
  platform: Exclude<SocialPlatform, "pinterest">;
  senderName: string;
  senderHandle: string;
  interactionType: "comment" | "dm" | "mention";
  content: string;
  postTitle?: string;
  externalThreadId?: string;
  externalActorId?: string;
}

export function parsePlatformWebhookEvents(
  platform: WebhookPlatform,
  body: Record<string, unknown>,
  rawBody: string
): NormalizedInboundEvent[] {
  const events: NormalizedInboundEvent[] = [];

  // 1. Meta / Instagram native Graph webhook format
  if (platform === "instagram" && Array.isArray(body.entry)) {
    for (const entry of body.entry as Array<Record<string, unknown>>) {
      if (Array.isArray(entry.changes)) {
        for (const ch of entry.changes as Array<Record<string, unknown>>) {
          const val = (ch.value || {}) as Record<string, unknown>;
          const from = (val.from || {}) as Record<string, unknown>;
          const text = String(val.text || val.message || "").trim();
          if (text) {
            const username = String(from.username || "ig_creator");
            events.push({
              platform: "instagram",
              senderName: username,
              senderHandle: username.startsWith("@") ? username : `@${username}`,
              interactionType: ch.field === "mentions" ? "mention" : "comment",
              content: text,
              postTitle: typeof val.media_id === "string" ? `Media ${val.media_id}` : undefined,
              externalThreadId: typeof val.id === "string" ? val.id : undefined,
              externalActorId: typeof from.id === "string" ? from.id : undefined,
            });
          }
        }
      }
      if (Array.isArray(entry.messaging)) {
        for (const msgEvt of entry.messaging as Array<Record<string, unknown>>) {
          const sender = (msgEvt.sender || {}) as Record<string, unknown>;
          const message = (msgEvt.message || {}) as Record<string, unknown>;
          const text = String(message.text || "").trim();
          if (text) {
            const senderId = String(sender.id || "ig_dm_user");
            events.push({
              platform: "instagram",
              senderName: `IG User ${senderId.slice(-4)}`,
              senderHandle: `@ig_${senderId.slice(-6)}`,
              interactionType: "dm",
              content: text,
              externalThreadId: typeof message.mid === "string" ? message.mid : undefined,
              externalActorId: senderId,
            });
          }
        }
      }
    }
  }

  // 2. X (Twitter) Account Activity native events
  if (platform === "x") {
    if (Array.isArray(body.tweet_create_events)) {
      for (const tw of body.tweet_create_events as Array<Record<string, unknown>>) {
        const user = (tw.user || {}) as Record<string, unknown>;
        const text = String(tw.text || "").trim();
        if (text) {
          const screenName = String(user.screen_name || "x_user");
          events.push({
            platform: "x",
            senderName: String(user.name || screenName),
            senderHandle: `@${screenName}`,
            interactionType: tw.in_reply_to_status_id_str ? "comment" : "mention",
            content: text,
            externalThreadId: typeof tw.id_str === "string" ? tw.id_str : undefined,
            externalActorId: typeof user.id_str === "string" ? user.id_str : undefined,
          });
        }
      }
    }
    if (Array.isArray(body.direct_message_events)) {
      for (const dm of body.direct_message_events as Array<Record<string, unknown>>) {
        const msgCreate = (dm.message_create || {}) as Record<string, unknown>;
        const msgData = (msgCreate.message_data || {}) as Record<string, unknown>;
        const text = String(msgData.text || "").trim();
        const senderId = String(msgCreate.sender_id || "x_dm");
        if (text) {
          events.push({
            platform: "x",
            senderName: `X User ${senderId.slice(-4)}`,
            senderHandle: `@user_${senderId.slice(-6)}`,
            interactionType: "dm",
            content: text,
            externalThreadId: typeof dm.id === "string" ? dm.id : undefined,
            externalActorId: senderId,
          });
        }
      }
    }
  }

  // 3. YouTube PubSubHubbub Atom XML feed fallback
  if (platform === "youtube" && events.length === 0 && rawBody.includes("<feed")) {
    const titleMatch = rawBody.match(/<title>([^<]+)<\/title>/gi);
    const videoTitle = titleMatch && titleMatch[1]
      ? titleMatch[1].replace(/<\/?title>/gi, "").trim()
      : "YouTube Channel Activity";
    const authorMatch = rawBody.match(/<name>([^<]+)<\/name>/i);
    const author = authorMatch?.[1]?.trim() || "YouTube Subscriber";
    events.push({
      platform: "youtube",
      senderName: author,
      senderHandle: `@${author.toLowerCase().replace(/[^a-z0-9]+/g, "") || "ytuser"}`,
      interactionType: "mention",
      content: `Channel feed notification: ${videoTitle}`,
      postTitle: videoTitle,
    });
  }

  // 4. Generic normalized JSON webhook payload (supports LinkedIn, Reddit, custom test triggers)
  if (events.length === 0 && typeof body.content === "string" && body.content.trim()) {
    const inboxPlat: Exclude<SocialPlatform, "pinterest"> =
      platform === "pinterest" ? "linkedin" : platform;
    const rawType = String(body.interactionType || "comment");
    const interactionType = rawType === "dm" || rawType === "mention" ? rawType : "comment";
    const senderName = String(body.senderName || `${platform.toUpperCase()} Webhook User`);
    const senderHandle = String(
      body.senderHandle || `@${senderName.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`
    );

    events.push({
      platform: inboxPlat,
      senderName,
      senderHandle,
      interactionType,
      content: body.content.trim(),
      postTitle: typeof body.postTitle === "string" ? body.postTitle : undefined,
      externalThreadId: typeof body.externalThreadId === "string" ? body.externalThreadId : undefined,
      externalActorId: typeof body.externalActorId === "string" ? body.externalActorId : undefined,
    });
  }

  return events;
}

export async function dispatchLiveReplyOrDm(
  thread: Pick<InboxThread, "platform" | "interactionType" | "externalThreadId" | "externalActorId" | "senderHandle">,
  text: string
): Promise<{ deliveryMode: "live_api" | "sandbox"; externalReplyId?: string; deliveryError?: string }> {
  const creds = publishingEngine.getRawCredentials(thread.platform);
  const token = creds.accessToken?.trim();
  const isSandbox = creds.isSandboxMode ?? !token;

  if (isSandbox || !token) {
    return { deliveryMode: "sandbox" };
  }

  try {
    if (thread.platform === "x") {
      if (thread.interactionType === "dm" && thread.externalActorId) {
        const res = await axios.post(
          `https://api.twitter.com/2/dm_conversations/with/${encodeURIComponent(thread.externalActorId)}/messages`,
          { text: text.slice(0, 1000) },
          { headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, timeout: 10000 }
        );
        return { deliveryMode: "live_api", externalReplyId: res.data?.data?.dm_event_id };
      }
      if (thread.externalThreadId) {
        const res = await axios.post(
          "https://api.twitter.com/2/tweets",
          {
            text: text.slice(0, 280),
            reply: { in_reply_to_tweet_id: thread.externalThreadId },
          },
          { headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, timeout: 10000 }
        );
        return { deliveryMode: "live_api", externalReplyId: res.data?.data?.id };
      }
    }

    if (thread.platform === "instagram") {
      const igUserId = creds.authorUrn?.trim();
      if (thread.interactionType === "dm" && thread.externalActorId && igUserId) {
        const res = await axios.post(
          `https://graph.facebook.com/v19.0/${encodeURIComponent(igUserId)}/messages`,
          {
            recipient: { id: thread.externalActorId },
            message: { text: text.slice(0, 1000) },
          },
          { params: { access_token: token }, timeout: 10000 }
        );
        return { deliveryMode: "live_api", externalReplyId: res.data?.message_id };
      }
      if (thread.externalThreadId) {
        const res = await axios.post(
          `https://graph.facebook.com/v19.0/${encodeURIComponent(thread.externalThreadId)}/replies`,
          null,
          { params: { message: text.slice(0, 1000), access_token: token }, timeout: 10000 }
        );
        return { deliveryMode: "live_api", externalReplyId: res.data?.id };
      }
    }

    if (thread.platform === "linkedin" && thread.externalThreadId && creds.authorUrn) {
      const formattedActor = creds.authorUrn.startsWith("urn:li:")
        ? creds.authorUrn
        : `urn:li:person:${creds.authorUrn}`;
      const res = await axios.post(
        `https://api.linkedin.com/v2/socialActions/${encodeURIComponent(thread.externalThreadId)}/comments`,
        {
          actor: formattedActor,
          message: { text: text.slice(0, 1250) },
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
      return { deliveryMode: "live_api", externalReplyId: res.data?.id };
    }

    if (thread.platform === "reddit" && thread.externalThreadId) {
      const params = new URLSearchParams({
        api_type: "json",
        thing_id: thread.externalThreadId,
        text: text.slice(0, 4000),
      });
      const res = await axios.post("https://oauth.reddit.com/api/comment", params.toString(), {
        headers: {
          Authorization: `Bearer ${token}`,
          "User-Agent": "BrandPilotAI/1.0",
          "Content-Type": "application/x-www-form-urlencoded",
        },
        timeout: 10000,
      });
      return {
        deliveryMode: "live_api",
        externalReplyId: res.data?.json?.data?.things?.[0]?.data?.id,
      };
    }

    if (thread.platform === "youtube" && thread.externalThreadId) {
      const res = await axios.post(
        "https://www.googleapis.com/youtube/v3/comments",
        {
          snippet: {
            parentId: thread.externalThreadId,
            textOriginal: text.slice(0, 2000),
          },
        },
        {
          params: { part: "snippet" },
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          timeout: 10000,
        }
      );
      return { deliveryMode: "live_api", externalReplyId: res.data?.id };
    }

    // Live token connected, but inbound event did not carry an external platform thread/actor ID
    return {
      deliveryMode: "sandbox",
      deliveryError: "Live API connected, waiting for external thread ID from webhook payload.",
    };
  } catch (err: unknown) {
    const msg = (err as Error)?.message || "Live platform API dispatch failed";
    return { deliveryMode: "sandbox", deliveryError: msg };
  }
}

export async function ingestWebhookBatch(
  platform: WebhookPlatform,
  events: NormalizedInboundEvent[],
  signatureVerified: boolean
) {
  const processed = [];

  for (const evt of events) {
    const result = growthEngine.processInboundInteraction({
      ...evt,
      source: "webhook",
    });

    let deliveryMode: "live_api" | "sandbox" = "sandbox";
    if (result.triggeredRule && result.dmLog && result.replyId) {
      const dispatch = await dispatchLiveReplyOrDm(result.thread, result.dmLog.dmSent);
      deliveryMode = dispatch.deliveryMode;
      growthEngine.updateReplyDeliveryStatus(result.thread.id, result.replyId, result.dmLog.id, dispatch);
    }

    recordWebhookEvent({
      id: `wh_${crypto.randomBytes(4).toString("hex")}`,
      platform,
      eventType: evt.interactionType,
      senderHandle: evt.senderHandle,
      preview: evt.content.slice(0, 90),
      signatureVerified,
      triggeredRuleName: result.triggeredRule?.name,
      deliveryMode,
      receivedAt: new Date().toISOString(),
    });

    processed.push({
      threadId: result.thread.id,
      triggeredRule: result.triggeredRule?.name || null,
      deliveryMode,
    });
  }

  return processed;
}
