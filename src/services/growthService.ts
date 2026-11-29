export type SocialPlatform = "linkedin" | "x" | "instagram" | "youtube" | "pinterest" | "reddit";
export type WorkspaceRole = "admin" | "publisher" | "editor" | "writer";

export interface BrandVoiceProfile {
  id: string;
  name: string;
  sourceType: "posts" | "url" | "docs";
  sourceLabel: string;
  summary: string;
  toneTraits: string[];
  cadencePattern: string;
  vocabularyCues: string[];
  avoidList: string[];
  sampleHook: string;
  directivePrompt: string;
  isActive: boolean;
  createdAt: string;
}

export interface BrandVoiceAnalysis {
  summary: string;
  toneTraits: string[];
  cadencePattern: string;
  vocabularyCues: string[];
  avoidList: string[];
  sampleHook: string;
  directivePrompt: string;
}

export interface VaultItem {
  id: string;
  type: "snippet" | "media" | "swipe" | "brand_kit";
  title: string;
  content: string;
  mediaUrl?: string;
  sourceUrl?: string;
  platformTag?: SocialPlatform | "all";
  tags: string[];
  usageCount: number;
  createdAt: string;
}

export interface RolePermissionSpec {
  label: string;
  description: string;
  canDraft: boolean;
  canEditOthers: boolean;
  canApprove: boolean;
  canPublishNow: boolean;
  canManageTeam: boolean;
}

export interface WorkspaceMember {
  id: string;
  name: string;
  email: string;
  role: WorkspaceRole;
  status: "active" | "invited";
  invitedAt: string;
}

export interface TeamStateResponse {
  members: WorkspaceMember[];
  activeRole: WorkspaceRole;
  permissions: RolePermissionSpec;
  roleMatrix: Record<WorkspaceRole, RolePermissionSpec>;
}

export interface ApprovalComment {
  id: string;
  postId: string;
  authorName: string;
  authorRole: "client" | "team";
  text: string;
  createdAt: string;
}

export interface ApprovalPostItem {
  id: string;
  title: string;
  content: string;
  platform: SocialPlatform;
  scheduledDate?: string | null;
  reviewStatus: "pending" | "approved" | "changes_requested";
}

export interface ApprovalPortal {
  id: string;
  token: string;
  title: string;
  clientName: string;
  allowComments: boolean;
  allowApprove: boolean;
  posts: ApprovalPostItem[];
  comments: ApprovalComment[];
  createdAt: string;
  updatedAt: string;
}

export interface TrackedLink {
  id: string;
  code: string;
  title: string;
  destinationUrl: string;
  fullUtmUrl: string;
  platform: SocialPlatform | "all";
  postId?: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  utmContent?: string;
  clicks: number;
  conversions: number;
  createdAt: string;
  lastClickedAt?: string;
}

export interface ClickEvent {
  id: string;
  code: string;
  platform: SocialPlatform | "direct";
  timestamp: string;
  dayOfWeek: number;
  hour: number;
  device: "Desktop" | "Mobile";
  referer: string;
}

export interface AnalyticsOverviewResponse {
  summary: {
    totalClicks: number;
    totalConversions: number;
    conversionRate: number;
    totalAutoDms: number;
    activeLinks: number;
  };
  platformBreakdown: Array<{ platform: string; clicks: number; conversions: number }>;
  dailySeries: Array<{ day: string; clicks: number; conversions: number }>;
  recentClicks: ClickEvent[];
}

export interface HeatmapCell {
  dayIndex: number;
  dayName: string;
  time: string;
  timeLabel: string;
  period: string;
  clicks: number;
  score: number;
}

export interface RecommendedSlot {
  title: string;
  time: string;
  timeLabel: string;
  dateOffset: number;
  score: number;
  observedClicks: number;
  targetNote: string;
}

export interface BestTimesResponse {
  matrix: Array<{ dayIndex: number; dayName: string; cells: HeatmapCell[] }>;
  recommendedSlots: RecommendedSlot[];
  totalSignals: number;
}

export interface InboxReply {
  id: string;
  sender: "me" | "auto_dm";
  senderLabel: string;
  text: string;
  sentAt: string;
  deliveryMode?: "live_api" | "sandbox";
  externalReplyId?: string;
  deliveryError?: string;
}

export interface InboxThread {
  id: string;
  platform: Exclude<SocialPlatform, "pinterest">;
  senderName: string;
  senderHandle: string;
  interactionType: "comment" | "dm" | "mention";
  postTitle?: string;
  content: string;
  receivedAt: string;
  status: "unread" | "replied" | "auto_replied" | "resolved";
  triggeredRuleName?: string;
  replies: InboxReply[];
  source?: "webhook" | "manual_test" | "seed";
  externalThreadId?: string;
  externalActorId?: string;
}

export interface AutoDmRule {
  id: string;
  name: string;
  platform: "all" | Exclude<SocialPlatform, "pinterest">;
  keyword: string;
  matchType: "contains" | "exact";
  dmTemplate: string;
  shortLinkCode?: string;
  isActive: boolean;
  triggeredCount: number;
  conversionsCount: number;
  createdAt: string;
}

export interface AutoDmLog {
  id: string;
  ruleId: string;
  ruleName: string;
  threadId: string;
  platform: string;
  recipientHandle: string;
  keywordMatched: string;
  dmSent: string;
  timestamp: string;
  deliveryMode?: "live_api" | "sandbox";
  deliveryError?: string;
}

export type GrowthEventType =
  | "connected"
  | "inbox_updated"
  | "automations_updated"
  | "webhook_received"
  | "post_status_updated"
  | "settings_updated"
  | string;

export interface GrowthEventMessage {
  type: GrowthEventType;
  timestamp: string;
  payload?: unknown;
}

export interface WebhookEndpointInfo {
  platform: SocialPlatform;
  devUrl: string;
  sharedUrl: string;
  liveApiConnected: boolean;
}

export interface WebhookEventLog {
  id: string;
  platform: SocialPlatform;
  senderHandle: string;
  interactionType: "comment" | "dm" | "mention";
  verifiedBySecret: boolean;
  triggeredAutoDm: boolean;
  deliveryMode?: "live_api" | "sandbox";
  receivedAt: string;
}

export interface WebhooksConfigResponse {
  endpoints: WebhookEndpointInfo[];
  verifyTokenHint: string;
  recentEvents: WebhookEventLog[];
}

export interface PlatformOAuthStatus {
  platform: SocialPlatform;
  oauthConfigured: boolean;
  requiredEnvVars: string[];
  liveTokenActive: boolean;
  hasRefreshToken: boolean;
  expiresAt: string | null;
  callbacks: {
    dev: string;
    shared: string;
  };
  webhooks: {
    dev: string;
    shared: string;
  };
}

export interface OAuthStatusResponse {
  platforms: PlatformOAuthStatus[];
  verifyTokenConfigured: boolean;
}

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  const data = await res.json();
  if (!res.ok || data?.success === false) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export function getShortLinkUrl(code: string): string {
  if (typeof window !== "undefined") {
    return `${window.location.origin}/r/${code}`;
  }
  return `/r/${code}`;
}

export function getApprovalPortalUrl(token: string): string {
  if (typeof window !== "undefined") {
    return `${window.location.origin}/approve/${token}`;
  }
  return `/approve/${token}`;
}

export function subscribeToGrowthEvents(onEvent: (event: GrowthEventMessage) => void): () => void {
  if (typeof window === "undefined" || typeof EventSource === "undefined") {
    return () => {};
  }
  let source: EventSource | null = null;
  let closed = false;
  let retryTimeout: ReturnType<typeof setTimeout> | null = null;

  const connect = () => {
    if (closed) return;
    source = new EventSource("/api/events/stream");
    source.onmessage = (e) => {
      try {
        const parsed = JSON.parse(e.data) as GrowthEventMessage;
        onEvent(parsed);
      } catch {
        // Ignore keep-alive comments
      }
    };
    source.onerror = () => {
      source?.close();
      if (!closed) {
        retryTimeout = setTimeout(connect, 3500);
      }
    };
  };

  connect();

  return () => {
    closed = true;
    if (retryTimeout) clearTimeout(retryTimeout);
    source?.close();
  };
}

// 1. Brand Voice DNA
export const fetchVoiceProfiles = () =>
  apiJson<{ profiles: BrandVoiceProfile[]; activeProfile: BrandVoiceProfile | null }>("/api/voice/profiles");

export const analyzeBrandVoice = (payload: {
  name: string;
  sourceType: "posts" | "url" | "docs";
  rawText?: string;
  websiteUrl?: string;
}) =>
  apiJson<{ success: boolean; sourceLabel: string; analysis: BrandVoiceAnalysis }>("/api/voice/analyze", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const saveVoiceProfile = (payload: {
  name: string;
  sourceType: "posts" | "url" | "docs";
  sourceLabel: string;
  summary: string;
  toneTraits: string[];
  cadencePattern: string;
  vocabularyCues: string[];
  avoidList: string[];
  sampleHook: string;
  directivePrompt: string;
  activateImmediately?: boolean;
}) =>
  apiJson<{ success: boolean; profile: BrandVoiceProfile; profiles: BrandVoiceProfile[] }>("/api/voice/profiles", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const activateVoiceProfile = (id: string | null) =>
  apiJson<{ success: boolean; profiles: BrandVoiceProfile[]; activeProfile: BrandVoiceProfile | null }>(
    `/api/voice/profiles/${id || "none"}/activate`,
    { method: "POST" }
  );

export const deleteVoiceProfile = (id: string) =>
  apiJson<{ success: boolean; profiles: BrandVoiceProfile[]; activeProfile: BrandVoiceProfile | null }>(
    `/api/voice/profiles/${id}`,
    { method: "DELETE" }
  );

// 2. Asset Vault & Swipe File
export const fetchVaultItems = () => apiJson<{ items: VaultItem[] }>("/api/vault/items");

export const createVaultItem = (payload: {
  type: "snippet" | "media" | "swipe" | "brand_kit";
  title: string;
  content: string;
  mediaUrl?: string;
  sourceUrl?: string;
  platformTag?: SocialPlatform | "all";
  tags?: string[];
}) =>
  apiJson<{ success: boolean; item: VaultItem; items: VaultItem[] }>("/api/vault/items", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const recordVaultUsage = (id: string) =>
  apiJson<{ success: boolean; item: VaultItem }>(`/api/vault/items/${id}/use`, { method: "POST" });

export const deleteVaultItem = (id: string) =>
  apiJson<{ success: boolean; items: VaultItem[] }>(`/api/vault/items/${id}`, { method: "DELETE" });

// 3. Team Collaboration & Client Approvals
export const fetchTeamState = () => apiJson<TeamStateResponse>("/api/workspace/team");

export const setActiveWorkspaceRole = (role: WorkspaceRole) =>
  apiJson<TeamStateResponse & { success: boolean }>("/api/workspace/role/active", {
    method: "POST",
    body: JSON.stringify({ role }),
  });

export const inviteTeamMember = (payload: { name: string; email: string; role: WorkspaceRole }) =>
  apiJson<TeamStateResponse & { success: boolean; member: WorkspaceMember }>("/api/workspace/team/invite", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const updateTeamMemberRole = (id: string, role: WorkspaceRole) =>
  apiJson<TeamStateResponse & { success: boolean }>(`/api/workspace/team/${id}/role`, {
    method: "PATCH",
    body: JSON.stringify({ role }),
  });

export const removeTeamMember = (id: string) =>
  apiJson<TeamStateResponse & { success: boolean }>(`/api/workspace/team/${id}`, {
    method: "DELETE",
  });

export const fetchApprovalPortals = () => apiJson<{ portals: ApprovalPortal[] }>("/api/approvals");

export const createApprovalPortal = (payload: {
  title: string;
  clientName: string;
  allowComments: boolean;
  allowApprove: boolean;
  posts: Array<{
    id: string;
    title: string;
    content: string;
    platform: SocialPlatform;
    scheduledDate?: string | null;
  }>;
}) =>
  apiJson<{ success: boolean; portal: ApprovalPortal; portals: ApprovalPortal[] }>("/api/approvals", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const deleteApprovalPortal = (id: string) =>
  apiJson<{ success: boolean; portals: ApprovalPortal[] }>(`/api/approvals/${id}`, {
    method: "DELETE",
  });

export const fetchPublicApprovalPortal = (token: string) =>
  apiJson<{ success: boolean; portal: ApprovalPortal }>(`/api/approvals/portal/${token}`);

export const submitPublicApprovalAction = (
  token: string,
  payload: {
    postId: string;
    action: "approve" | "request_changes" | "comment";
    authorName: string;
    authorRole?: "client" | "team";
    comment?: string;
  }
) =>
  apiJson<{ success: boolean; portal: ApprovalPortal }>(`/api/approvals/portal/${token}/action`, {
    method: "POST",
    body: JSON.stringify(payload),
  });

// 4. Tracked UTM Links & Real-Time Analytics
export const fetchTrackedLinks = () => apiJson<{ links: TrackedLink[] }>("/api/links");

export const createTrackedLink = (payload: {
  title: string;
  destinationUrl: string;
  platform: SocialPlatform | "all";
  postId?: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  utmContent?: string;
}) =>
  apiJson<{ success: boolean; link: TrackedLink; links: TrackedLink[] }>("/api/links", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const simulateLinkClick = (code: string) =>
  apiJson<{ success: boolean; link: TrackedLink }>(`/api/links/${encodeURIComponent(code)}/simulate-click`, {
    method: "POST",
  });

export const recordLinkConversion = (code: string) =>
  apiJson<{ success: boolean; link: TrackedLink }>(`/api/links/${code}/conversion`, { method: "POST" });

export const deleteTrackedLink = (id: string) =>
  apiJson<{ success: boolean; links: TrackedLink[] }>(`/api/links/${id}`, { method: "DELETE" });

export const fetchAnalyticsOverview = () => apiJson<AnalyticsOverviewResponse>("/api/analytics/overview");

export const fetchBestTimes = (platforms?: SocialPlatform[]) => {
  const query = platforms && platforms.length > 0 ? `?platforms=${encodeURIComponent(platforms.join(","))}` : "";
  return apiJson<BestTimesResponse>(`/api/analytics/best-times${query}`);
};

// 5. Unified Inbox & Auto-DM Rules
export const fetchInboxState = () =>
  apiJson<{ threads: InboxThread[]; rules: AutoDmRule[]; logs: AutoDmLog[] }>("/api/inbox");

export const sendInboxReply = (threadId: string, text: string, senderLabel?: string) =>
  apiJson<{ success: boolean; thread: InboxThread }>(`/api/inbox/${threadId}/reply`, {
    method: "POST",
    body: JSON.stringify({ text, senderLabel }),
  });

export const updateInboxThreadStatus = (threadId: string, status: InboxThread["status"]) =>
  apiJson<{ success: boolean; thread: InboxThread }>(`/api/inbox/${threadId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });

export const draftAiInboxReply = (threadId: string) =>
  apiJson<{ success: boolean; reply: string }>(`/api/inbox/${threadId}/ai-reply`, {
    method: "POST",
  });

export const simulateInboundInteraction = (payload: {
  platform: Exclude<SocialPlatform, "pinterest">;
  senderName: string;
  senderHandle: string;
  interactionType: "comment" | "dm" | "mention";
  content: string;
  postTitle?: string;
}) =>
  apiJson<{
    success: boolean;
    thread: InboxThread;
    triggeredRule: AutoDmRule | null;
    dmLog: AutoDmLog | null;
  }>("/api/inbox/inbound", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const createAutoDmRule = (payload: {
  name: string;
  platform: "all" | Exclude<SocialPlatform, "pinterest">;
  keyword: string;
  matchType: "contains" | "exact";
  dmTemplate: string;
  shortLinkCode?: string;
}) =>
  apiJson<{ success: boolean; rule: AutoDmRule; rules: AutoDmRule[] }>("/api/automations", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const toggleAutoDmRule = (id: string) =>
  apiJson<{ success: boolean; rule: AutoDmRule; rules: AutoDmRule[] }>(`/api/automations/${id}/toggle`, {
    method: "PATCH",
  });

export const deleteAutoDmRule = (id: string) =>
  apiJson<{ success: boolean; rules: AutoDmRule[] }>(`/api/automations/${id}`, { method: "DELETE" });

// 6. Live OAuth Status & Real-Time Webhooks
export const fetchWebhooksConfig = () => apiJson<WebhooksConfigResponse>("/api/webhooks/config");

export const fetchOAuthStatus = () => apiJson<OAuthStatusResponse>("/api/oauth/status");

export const refreshPlatformOAuth = (platform: SocialPlatform) =>
  apiJson<{
    success: boolean;
    credentials?: {
      isConfigured?: boolean;
      isSandboxMode?: boolean;
      hasRefreshToken?: boolean;
      expiresAt?: string;
    };
  }>(`/api/oauth/${encodeURIComponent(platform)}/refresh`, {
    method: "POST",
  });
