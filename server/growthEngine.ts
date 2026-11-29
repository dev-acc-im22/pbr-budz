import fs from "fs";
import path from "path";
import crypto from "crypto";
import { EventEmitter } from "events";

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

export interface WorkspaceMember {
  id: string;
  name: string;
  email: string;
  role: WorkspaceRole;
  status: "active" | "invited";
  invitedAt: string;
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

export interface ClickEvent {
  id: string;
  code: string;
  platform: SocialPlatform | "direct";
  timestamp: string;
  dayOfWeek: number; // 0 (Sun) - 6 (Sat)
  hour: number; // 0 - 23
  device: "Desktop" | "Mobile";
  referer: string;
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
  source?: "webhook" | "manual_test" | "seed";
  externalThreadId?: string;
  externalActorId?: string;
  replies: InboxReply[];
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
  deliveryMode?: "live_api" | "sandbox";
  deliveryError?: string;
  timestamp: string;
}

interface WorkspaceStoreData {
  voiceProfiles: BrandVoiceProfile[];
  vaultItems: VaultItem[];
  teamMembers: WorkspaceMember[];
  activeRole: WorkspaceRole;
  approvalPortals: ApprovalPortal[];
  trackedLinks: TrackedLink[];
  clickEvents: ClickEvent[];
  inboxThreads: InboxThread[];
  autoDmRules: AutoDmRule[];
  autoDmLogs: AutoDmLog[];
}

export const ROLE_PERMISSIONS: Record<
  WorkspaceRole,
  {
    label: string;
    description: string;
    canDraft: boolean;
    canEditOthers: boolean;
    canApprove: boolean;
    canPublishNow: boolean;
    canManageTeam: boolean;
  }
> = {
  admin: {
    label: "Admin",
    description: "Full access to team roles, approvals, billing settings, and live publishing.",
    canDraft: true,
    canEditOthers: true,
    canApprove: true,
    canPublishNow: true,
    canManageTeam: true,
  },
  publisher: {
    label: "Publisher",
    description: "Can schedule, approve, and dispatch live posts across all connected channels.",
    canDraft: true,
    canEditOthers: true,
    canApprove: true,
    canPublishNow: true,
    canManageTeam: false,
  },
  editor: {
    label: "Editor",
    description: "Can review, edit drafts, share client portals, and approve content for publishing.",
    canDraft: true,
    canEditOthers: true,
    canApprove: true,
    canPublishNow: false,
    canManageTeam: false,
  },
  writer: {
    label: "Writer",
    description: "Can create drafts and submit posts for review, but cannot publish live directly.",
    canDraft: true,
    canEditOthers: false,
    canApprove: false,
    canPublishNow: false,
    canManageTeam: false,
  },
};

const DATA_DIR = path.resolve(process.cwd(), ".brandpilot-data");
const STORE_PATH = path.resolve(DATA_DIR, "workspace-store.json");

function createDefaultStore(): WorkspaceStoreData {
  const now = Date.now();
  const iso = (offsetMs: number) => new Date(now + offsetMs).toISOString();

  // Seed realistic baseline click events across past 7 days for meaningful heatmap curves
  const seedClicks: ClickEvent[] = [];
  const samplePatterns: Array<{ day: number; hour: number; platform: SocialPlatform; count: number }> = [
    { day: 1, hour: 8, platform: "linkedin", count: 9 },
    { day: 2, hour: 9, platform: "linkedin", count: 14 },
    { day: 3, hour: 8, platform: "linkedin", count: 11 },
    { day: 4, hour: 12, platform: "linkedin", count: 10 },
    { day: 2, hour: 12, platform: "x", count: 12 },
    { day: 4, hour: 17, platform: "x", count: 15 },
    { day: 5, hour: 18, platform: "instagram", count: 13 },
    { day: 6, hour: 11, platform: "instagram", count: 11 },
    { day: 0, hour: 19, platform: "youtube", count: 10 },
    { day: 3, hour: 20, platform: "reddit", count: 9 },
    { day: 6, hour: 15, platform: "pinterest", count: 8 },
  ];

  samplePatterns.forEach((p, pIdx) => {
    for (let i = 0; i < p.count; i++) {
      seedClicks.push({
        id: `clk_seed_${pIdx}_${i}`,
        code: p.platform === "linkedin" ? "bp_guide" : "bp_kit",
        platform: p.platform,
        timestamp: iso(-((7 - p.day) * 24 + i) * 3600000),
        dayOfWeek: p.day,
        hour: p.hour,
        device: i % 3 === 0 ? "Mobile" : "Desktop",
        referer: `https://${p.platform}.com/`,
      });
    }
  });

  return {
    voiceProfiles: [
      {
        id: "voice_founder_tactical",
        name: "Founder Direct · Tactical B2B",
        sourceType: "posts",
        sourceLabel: "Imported from top 15 high-performing LinkedIn & X posts",
        summary:
          "Crisp, punchy, anti-fluff operator voice combining concrete metrics, short single-sentence hooks, and practical numbered takeaways.",
        toneTraits: ["Direct & Practical", "Data-Backed", "Conversational Authority"],
        cadencePattern: "1-line contrarian hook → 3–4 short scannable takeaways → binary closing question",
        vocabularyCues: ["pipeline", "workflow", "operating system", "playbook", "no fluff"],
        avoidList: ["delve", "synergy", "game-changer", "in today's fast-paced world"],
        sampleHook:
          "Most teams spend 10 hours writing content nobody reads. Here is the 3-step distribution system we run in 45 minutes:",
        directivePrompt:
          "Write in a sharp, practical founder voice. Open with a concrete 1-line hook, keep paragraphs 1-2 sentences max, prefer real operational specifics over hype, avoid corporate buzzwords like 'synergy' or 'delve', and close with a focused question.",
        isActive: true,
        createdAt: iso(-72 * 3600000),
      },
      {
        id: "voice_storyteller",
        name: "Creator Storyteller · Behind-the-Scenes",
        sourceType: "docs",
        sourceLabel: "Brand Messaging & Story Guide",
        summary:
          "Warm narrative cadence centered on founder lessons, candid mistakes, and clear turning points.",
        toneTraits: ["Candid", "Story-Driven", "Relatable"],
        cadencePattern: "Personal moment → tension/mistake → concrete lesson → open takeaway",
        vocabularyCues: ["honestly", "learned the hard way", "turning point", "behind the scenes"],
        avoidList: ["revolutionary", "disruptive", "unleash"],
        sampleHook: "Six months ago we nearly scrapped our entire publishing schedule. Here is what changed:",
        directivePrompt:
          "Write in a candid, story-led creator voice. Lead with a specific scene or lesson learned, keep language natural and human, and avoid salesy jargon.",
        isActive: false,
        createdAt: iso(-48 * 3600000),
      },
    ],
    vaultItems: [
      {
        id: "vault_cta_1",
        type: "snippet",
        title: "Newsletter Lead-Magnet CTA",
        content:
          "Want the full Notion template + prompts? Drop 'GUIDE' in the comments and I will DM you the link directly.",
        platformTag: "linkedin",
        tags: ["CTA", "LeadMagnet", "AutoDM"],
        usageCount: 14,
        createdAt: iso(-50 * 3600000),
      },
      {
        id: "vault_cta_2",
        type: "snippet",
        title: "First-Comment Resource Plug",
        content:
          "Read the full step-by-step teardown and grab our checklist without leaving your feed: https://brandpilot.ai/r/bp_guide",
        platformTag: "all",
        tags: ["FirstComment", "Attribution"],
        usageCount: 9,
        createdAt: iso(-36 * 3600000),
      },
      {
        id: "vault_swipe_1",
        type: "swipe",
        title: "Viral Hook Formula: Pain vs Benchmark",
        content:
          "We audited [Number] [Target Role] workflows last quarter. [X]% were losing [Time/Money] on [Manual Step]. Here is the exact fix:",
        sourceUrl: "https://www.linkedin.com",
        platformTag: "linkedin",
        tags: ["HookFormula", "SwipeFile"],
        usageCount: 6,
        createdAt: iso(-24 * 3600000),
      },
      {
        id: "vault_kit_1",
        type: "brand_kit",
        title: "BrandPilot Primary Visual Guidelines",
        content:
          "Primary Accent: #5A54F9 (Indigo) · Secondary: #10B981 (Emerald) · Display Font: Plus Jakarta Sans · Slide rule: Max 8 words per headline, high contrast background.",
        platformTag: "instagram",
        tags: ["BrandKit", "Carousels"],
        usageCount: 11,
        createdAt: iso(-60 * 3600000),
      },
    ],
    teamMembers: [
      {
        id: "member_owner",
        name: "Alex Creator",
        email: "alex.creator@gmail.com",
        role: "admin",
        status: "active",
        invitedAt: iso(-120 * 3600000),
      },
      {
        id: "member_editor",
        name: "Maya Lin",
        email: "maya.editor@brandpilot.ai",
        role: "editor",
        status: "active",
        invitedAt: iso(-96 * 3600000),
      },
      {
        id: "member_writer",
        name: "Samira Patel",
        email: "samira.writes@brandpilot.ai",
        role: "writer",
        status: "active",
        invitedAt: iso(-48 * 3600000),
      },
    ],
    activeRole: "admin",
    approvalPortals: [
      {
        id: "portal_demo_1",
        token: "acme-q4-launch-review",
        title: "Q4 Product Launch Week — Social Batch",
        clientName: "Acme Cloud Marketing",
        allowComments: true,
        allowApprove: true,
        posts: [
          {
            id: "portal_post_1",
            title: "The 3-Tier Rule of High-Converting B2B Hooks",
            content:
              "Most B2B companies write content like a corporate press release. Nobody reads press releases on LinkedIn.\n\nHere is the 3-tier framework our team uses to generate 1.2M monthly impressions without paying a dime for ads.",
            platform: "linkedin",
            scheduledDate: iso(24 * 3600000),
            reviewStatus: "pending",
          },
          {
            id: "portal_post_2",
            title: "Launch Day Thread: 4 Workflows That Saved 20 Hours",
            content:
              "1/ We rebuilt our entire weekly content loop in 4 hours. Bookmark these 4 workflows if you run lean marketing:",
            platform: "x",
            scheduledDate: iso(30 * 3600000),
            reviewStatus: "approved",
          },
        ],
        comments: [
          {
            id: "cmt_seed_1",
            postId: "portal_post_2",
            authorName: "Jordan (Acme Client)",
            authorRole: "client",
            text: "Love the pacing on tweet 1 — approved to go live Thursday morning.",
            createdAt: iso(-3 * 3600000),
          },
        ],
        createdAt: iso(-18 * 3600000),
        updatedAt: iso(-3 * 3600000),
      },
    ],
    trackedLinks: [
      {
        id: "lnk_1",
        code: "bp_guide",
        title: "B2B Growth Playbook Landing Page",
        destinationUrl: "https://brandpilot.ai/docs",
        fullUtmUrl:
          "https://brandpilot.ai/docs?utm_source=linkedin&utm_medium=social&utm_campaign=b2b_hooks_q4",
        platform: "linkedin",
        utmSource: "linkedin",
        utmMedium: "social",
        utmCampaign: "b2b_hooks_q4",
        utmContent: "first_comment",
        clicks: 64,
        conversions: 11,
        createdAt: iso(-72 * 3600000),
        lastClickedAt: iso(-2 * 3600000),
      },
      {
        id: "lnk_2",
        code: "bp_kit",
        title: "Creator Workflow Kit (X & IG)",
        destinationUrl: "https://brandpilot.ai/pricing",
        fullUtmUrl:
          "https://brandpilot.ai/pricing?utm_source=x&utm_medium=social&utm_campaign=creator_kit",
        platform: "x",
        utmSource: "x",
        utmMedium: "social",
        utmCampaign: "creator_kit",
        utmContent: "auto_dm",
        clicks: 49,
        conversions: 8,
        createdAt: iso(-48 * 3600000),
        lastClickedAt: iso(-4 * 3600000),
      },
    ],
    clickEvents: seedClicks,
    inboxThreads: [
      {
        id: "msg_1",
        platform: "linkedin",
        senderName: "Elena Rostova",
        senderHandle: "@elena-rostova",
        interactionType: "comment",
        postTitle: "The 3-Tier Rule of High-Converting B2B Hooks",
        content: "This breakdown is gold. Can you share the GUIDE template you mentioned?",
        receivedAt: iso(-40 * 60000),
        status: "unread",
        replies: [],
      },
      {
        id: "msg_2",
        platform: "x",
        senderName: "Marcus Chen",
        senderHandle: "@marcusbuilds",
        interactionType: "mention",
        postTitle: "10 AI Workflows that saved 20+ hours this sprint",
        content: "How are you attributing clicks back to specific X threads vs LinkedIn posts?",
        receivedAt: iso(-125 * 60000),
        status: "unread",
        replies: [],
      },
      {
        id: "msg_3",
        platform: "instagram",
        senderName: "Priya Kapoor",
        senderHandle: "@priya.studios",
        interactionType: "dm",
        content: "Saw your carousel hook tips — does BrandPilot connect directly to IG Business?",
        receivedAt: iso(-240 * 60000),
        status: "replied",
        replies: [
          {
            id: "rep_seed_1",
            sender: "me",
            senderLabel: "Alex Creator",
            text: "Yes! Connect your Instagram Business profile from the Apps screen via official Meta OAuth.",
            sentAt: iso(-210 * 60000),
          },
        ],
      },
    ],
    autoDmRules: [
      {
        id: "rule_guide_1",
        name: "B2B Playbook Keyword Auto-DM",
        platform: "all",
        keyword: "GUIDE",
        matchType: "contains",
        dmTemplate:
          "Hey {{name}}! Thanks for commenting — here is the full B2B Growth Playbook link as promised: {{link}}",
        shortLinkCode: "bp_guide",
        isActive: true,
        triggeredCount: 19,
        conversionsCount: 7,
        createdAt: iso(-96 * 3600000),
      },
      {
        id: "rule_kit_2",
        name: "Creator Workflow Kit Trigger",
        platform: "x",
        keyword: "KIT",
        matchType: "contains",
        dmTemplate:
          "Sent over! Grab the 4-hour content batching workflow kit right here, {{name}}: {{link}}",
        shortLinkCode: "bp_kit",
        isActive: true,
        triggeredCount: 12,
        conversionsCount: 4,
        createdAt: iso(-72 * 3600000),
      },
    ],
    autoDmLogs: [
      {
        id: "dm_log_seed_1",
        ruleId: "rule_guide_1",
        ruleName: "B2B Playbook Keyword Auto-DM",
        threadId: "msg_seed_log",
        platform: "linkedin",
        recipientHandle: "@daniel_k_ops",
        keywordMatched: "GUIDE",
        dmSent:
          "Hey Daniel! Thanks for commenting — here is the full B2B Growth Playbook link as promised: /r/bp_guide",
        timestamp: iso(-6 * 3600000),
      },
    ],
  };
}

class GrowthEngine {
  public events = new EventEmitter();
  private store: WorkspaceStoreData;

  constructor() {
    this.events.setMaxListeners(100);
    this.store = this.loadStore();
  }

  private loadStore(): WorkspaceStoreData {
    try {
      if (fs.existsSync(STORE_PATH)) {
        const raw = fs.readFileSync(STORE_PATH, "utf-8");
        const parsed = JSON.parse(raw) as Partial<WorkspaceStoreData>;
        const defaults = createDefaultStore();
        return {
          voiceProfiles: Array.isArray(parsed.voiceProfiles) ? parsed.voiceProfiles : defaults.voiceProfiles,
          vaultItems: Array.isArray(parsed.vaultItems) ? parsed.vaultItems : defaults.vaultItems,
          teamMembers: Array.isArray(parsed.teamMembers) ? parsed.teamMembers : defaults.teamMembers,
          activeRole: parsed.activeRole || defaults.activeRole,
          approvalPortals: Array.isArray(parsed.approvalPortals) ? parsed.approvalPortals : defaults.approvalPortals,
          trackedLinks: Array.isArray(parsed.trackedLinks) ? parsed.trackedLinks : defaults.trackedLinks,
          clickEvents: Array.isArray(parsed.clickEvents) ? parsed.clickEvents : defaults.clickEvents,
          inboxThreads: Array.isArray(parsed.inboxThreads) ? parsed.inboxThreads : defaults.inboxThreads,
          autoDmRules: Array.isArray(parsed.autoDmRules) ? parsed.autoDmRules : defaults.autoDmRules,
          autoDmLogs: Array.isArray(parsed.autoDmLogs) ? parsed.autoDmLogs : defaults.autoDmLogs,
        };
      }
    } catch (err) {
      console.warn("[GrowthEngine] Could not load persisted store, creating fresh defaults:", err);
    }
    const fresh = createDefaultStore();
    this.saveStore(fresh);
    return fresh;
  }

  private saveStore(data: WorkspaceStoreData = this.store) {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), "utf-8");
    } catch (err) {
      console.warn("[GrowthEngine] Failed to persist workspace store:", err);
    }
  }

  private broadcast(eventType: string, payload?: unknown) {
    this.events.emit("update", {
      type: eventType,
      timestamp: new Date().toISOString(),
      payload,
    });
  }

  // ==============================
  // 1. BRAND VOICE DNA
  // ==============================
  public getVoiceProfiles() {
    return this.store.voiceProfiles;
  }

  public getActiveVoiceProfile(): BrandVoiceProfile | null {
    return this.store.voiceProfiles.find((v) => v.isActive) || null;
  }

  public getActiveVoiceDirective(): string | undefined {
    const active = this.getActiveVoiceProfile();
    if (!active) return undefined;
    return `ACTIVE BRAND VOICE DNA ("${active.name}"):\n- Tone: ${active.toneTraits.join(", ")}\n- Cadence: ${active.cadencePattern}\n- Signature vocabulary cues: ${active.vocabularyCues.join(", ")}\n- Avoid words: ${active.avoidList.join(", ")}\n- Directive: ${active.directivePrompt}`;
  }

  public saveVoiceProfile(
    profile: Omit<BrandVoiceProfile, "id" | "createdAt" | "isActive">,
    activateImmediately = true
  ): BrandVoiceProfile {
    if (activateImmediately) {
      this.store.voiceProfiles = this.store.voiceProfiles.map((p) => ({ ...p, isActive: false }));
    }
    const created: BrandVoiceProfile = {
      ...profile,
      id: `voice_${crypto.randomBytes(5).toString("hex")}`,
      isActive: activateImmediately,
      createdAt: new Date().toISOString(),
    };
    this.store.voiceProfiles.unshift(created);
    this.saveStore();
    this.broadcast("voice_updated", created);
    return created;
  }

  public activateVoiceProfile(id: string | null): BrandVoiceProfile[] {
    this.store.voiceProfiles = this.store.voiceProfiles.map((p) => ({
      ...p,
      isActive: id !== null && p.id === id,
    }));
    this.saveStore();
    this.broadcast("voice_updated", { activeId: id });
    return this.store.voiceProfiles;
  }

  public deleteVoiceProfile(id: string): BrandVoiceProfile[] {
    this.store.voiceProfiles = this.store.voiceProfiles.filter((p) => p.id !== id);
    this.saveStore();
    this.broadcast("voice_updated", { deletedId: id });
    return this.store.voiceProfiles;
  }

  // ==============================
  // 2. ASSET & SWIPE VAULT
  // ==============================
  public getVaultItems() {
    return this.store.vaultItems;
  }

  public addVaultItem(item: Omit<VaultItem, "id" | "createdAt" | "usageCount">): VaultItem {
    const created: VaultItem = {
      ...item,
      id: `vault_${crypto.randomBytes(5).toString("hex")}`,
      usageCount: 0,
      createdAt: new Date().toISOString(),
    };
    this.store.vaultItems.unshift(created);
    this.saveStore();
    this.broadcast("vault_updated", created);
    return created;
  }

  public incrementVaultUsage(id: string): VaultItem | null {
    const item = this.store.vaultItems.find((i) => i.id === id);
    if (!item) return null;
    item.usageCount += 1;
    this.saveStore();
    this.broadcast("vault_updated", item);
    return item;
  }

  public deleteVaultItem(id: string): VaultItem[] {
    this.store.vaultItems = this.store.vaultItems.filter((i) => i.id !== id);
    this.saveStore();
    this.broadcast("vault_updated", { deletedId: id });
    return this.store.vaultItems;
  }

  // ==============================
  // 3. TEAM ROLES & CLIENT APPROVALS
  // ==============================
  public getTeamState() {
    return {
      members: this.store.teamMembers,
      activeRole: this.store.activeRole,
      permissions: ROLE_PERMISSIONS[this.store.activeRole],
      roleMatrix: ROLE_PERMISSIONS,
    };
  }

  public setActiveRole(role: WorkspaceRole) {
    this.store.activeRole = role;
    this.saveStore();
    this.broadcast("team_updated", { activeRole: role });
    return this.getTeamState();
  }

  public inviteTeamMember(name: string, email: string, role: WorkspaceRole): WorkspaceMember {
    const member: WorkspaceMember = {
      id: `member_${crypto.randomBytes(4).toString("hex")}`,
      name: name.trim().slice(0, 80),
      email: email.trim().toLowerCase().slice(0, 120),
      role,
      status: "invited",
      invitedAt: new Date().toISOString(),
    };
    this.store.teamMembers.push(member);
    this.saveStore();
    this.broadcast("team_updated", member);
    return member;
  }

  public updateMemberRole(memberId: string, role: WorkspaceRole): WorkspaceMember | null {
    const member = this.store.teamMembers.find((m) => m.id === memberId);
    if (!member) return null;
    member.role = role;
    this.saveStore();
    this.broadcast("team_updated", member);
    return member;
  }

  public removeTeamMember(memberId: string): WorkspaceMember[] {
    this.store.teamMembers = this.store.teamMembers.filter((m) => m.id !== memberId || m.id === "member_owner");
    this.saveStore();
    this.broadcast("team_updated", { removedId: memberId });
    return this.store.teamMembers;
  }

  public getApprovalPortals(): ApprovalPortal[] {
    return this.store.approvalPortals;
  }

  public createApprovalPortal(input: {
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
  }): ApprovalPortal {
    const now = new Date().toISOString();
    const portal: ApprovalPortal = {
      id: `portal_${crypto.randomBytes(5).toString("hex")}`,
      token: crypto.randomBytes(12).toString("hex"),
      title: input.title.trim().slice(0, 140),
      clientName: input.clientName.trim().slice(0, 100),
      allowComments: Boolean(input.allowComments),
      allowApprove: Boolean(input.allowApprove),
      posts: input.posts.map((p) => ({
        ...p,
        reviewStatus: "pending",
      })),
      comments: [],
      createdAt: now,
      updatedAt: now,
    };
    this.store.approvalPortals.unshift(portal);
    this.saveStore();
    this.broadcast("approval_updated", portal);
    return portal;
  }

  public getPortalByToken(token: string): ApprovalPortal | null {
    return this.store.approvalPortals.find((p) => p.token === token) || null;
  }

  public submitPortalAction(
    token: string,
    payload: {
      postId: string;
      action: "approve" | "request_changes" | "comment";
      authorName: string;
      authorRole?: "client" | "team";
      comment?: string;
    }
  ): ApprovalPortal | null {
    const portal = this.store.approvalPortals.find((p) => p.token === token);
    if (!portal) return null;

    const targetPost = portal.posts.find((p) => p.id === payload.postId);
    if (!targetPost) return null;

    if (payload.action === "approve" && portal.allowApprove) {
      targetPost.reviewStatus = "approved";
    } else if (payload.action === "request_changes" && portal.allowApprove) {
      targetPost.reviewStatus = "changes_requested";
    }

    if (payload.comment && payload.comment.trim() && portal.allowComments) {
      portal.comments.push({
        id: `cmt_${crypto.randomBytes(4).toString("hex")}`,
        postId: payload.postId,
        authorName: (payload.authorName || portal.clientName || "Client Reviewer").trim().slice(0, 80),
        authorRole: payload.authorRole === "team" ? "team" : "client",
        text: payload.comment.trim().slice(0, 800),
        createdAt: new Date().toISOString(),
      });
    }

    portal.updatedAt = new Date().toISOString();
    this.saveStore();
    this.broadcast("approval_updated", { token, portal });
    return portal;
  }

  public deleteApprovalPortal(id: string): ApprovalPortal[] {
    this.store.approvalPortals = this.store.approvalPortals.filter((p) => p.id !== id);
    this.saveStore();
    this.broadcast("approval_updated", { deletedId: id });
    return this.store.approvalPortals;
  }

  // ==============================
  // 4. TRACKED UTM LINKS & REAL-TIME ANALYTICS / HEATMAP
  // ==============================
  public getTrackedLinks(): TrackedLink[] {
    return this.store.trackedLinks;
  }

  public createTrackedLink(input: {
    title: string;
    destinationUrl: string;
    platform: SocialPlatform | "all";
    postId?: string;
    utmSource: string;
    utmMedium: string;
    utmCampaign: string;
    utmContent?: string;
  }): TrackedLink {
    const parsedDest = new URL(input.destinationUrl);
    if (input.utmSource) parsedDest.searchParams.set("utm_source", input.utmSource.trim());
    if (input.utmMedium) parsedDest.searchParams.set("utm_medium", input.utmMedium.trim());
    if (input.utmCampaign) parsedDest.searchParams.set("utm_campaign", input.utmCampaign.trim());
    if (input.utmContent) parsedDest.searchParams.set("utm_content", input.utmContent.trim());

    const code = `bp_${crypto.randomBytes(3).toString("hex")}`;
    const link: TrackedLink = {
      id: `lnk_${crypto.randomBytes(4).toString("hex")}`,
      code,
      title: input.title.trim().slice(0, 120),
      destinationUrl: input.destinationUrl,
      fullUtmUrl: parsedDest.toString(),
      platform: input.platform,
      postId: input.postId,
      utmSource: input.utmSource.trim(),
      utmMedium: input.utmMedium.trim(),
      utmCampaign: input.utmCampaign.trim(),
      utmContent: input.utmContent?.trim(),
      clicks: 0,
      conversions: 0,
      createdAt: new Date().toISOString(),
    };
    this.store.trackedLinks.unshift(link);
    this.saveStore();
    this.broadcast("analytics_updated", { link });
    return link;
  }

  public deleteTrackedLink(id: string): TrackedLink[] {
    this.store.trackedLinks = this.store.trackedLinks.filter((l) => l.id !== id);
    this.saveStore();
    this.broadcast("analytics_updated", { deletedLinkId: id });
    return this.store.trackedLinks;
  }

  public resolveAndTrackClick(
    code: string,
    meta: { userAgent?: string; referer?: string }
  ): TrackedLink | null {
    const link = this.store.trackedLinks.find((l) => l.code === code);
    if (!link) return null;

    const now = new Date();
    const isMobile = /mobile|iphone|android|ipad/i.test(meta.userAgent || "");

    link.clicks += 1;
    link.lastClickedAt = now.toISOString();

    const event: ClickEvent = {
      id: `clk_${crypto.randomBytes(5).toString("hex")}`,
      code: link.code,
      platform: link.platform === "all" ? "direct" : link.platform,
      timestamp: now.toISOString(),
      dayOfWeek: now.getDay(),
      hour: now.getHours(),
      device: isMobile ? "Mobile" : "Desktop",
      referer: meta.referer || "direct",
    };
    this.store.clickEvents.unshift(event);
    if (this.store.clickEvents.length > 500) {
      this.store.clickEvents.pop();
    }

    this.saveStore();
    this.broadcast("link_clicked", { link, event });
    return link;
  }

  public recordConversion(code: string): TrackedLink | null {
    const link = this.store.trackedLinks.find((l) => l.code === code);
    if (!link) return null;
    link.conversions += 1;
    this.saveStore();
    this.broadcast("analytics_updated", { convertedLink: link });
    return link;
  }

  public getBestTimesAnalytics(platformsFilter?: SocialPlatform[]) {
    const windows = [
      { key: "08:00", hour: 8, label: "8:00 AM", period: "Morning Commute" },
      { key: "10:30", hour: 10, label: "10:30 AM", period: "Mid-Morning Focus" },
      { key: "12:30", hour: 12, label: "12:30 PM", period: "Midday Surge" },
      { key: "15:30", hour: 15, label: "3:30 PM", period: "Afternoon Break" },
      { key: "18:30", hour: 18, label: "6:30 PM", period: "Evening Prime" },
      { key: "21:00", hour: 21, label: "9:00 PM", period: "Night Owl Recap" },
    ];
    const dayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    const relevantEvents = this.store.clickEvents.filter((evt) => {
      if (!platformsFilter || platformsFilter.length === 0) return true;
      return evt.platform !== "direct" && platformsFilter.includes(evt.platform);
    });

    const matrix = dayLabels.map((dayName, dayIndex) => {
      const cells = windows.map((w) => {
        const clicksInBucket = relevantEvents.filter(
          (e) => e.dayOfWeek === dayIndex && Math.abs(e.hour - w.hour) <= 1
        ).length;

        // Combine real click signal with platform weekday baseline
        const weekdayBoost = dayIndex >= 1 && dayIndex <= 5 ? 18 : 8;
        const windowBoost =
          w.hour === 8 || w.hour === 12 || w.hour === 18 ? 22 : w.hour === 10 ? 15 : 10;
        const rawScore = Math.min(99, weekdayBoost + windowBoost + clicksInBucket * 6);
        return {
          dayIndex,
          dayName,
          time: w.key,
          timeLabel: w.label,
          period: w.period,
          clicks: clicksInBucket,
          score: rawScore,
        };
      });
      return { dayIndex, dayName, cells };
    });

    // Compute top 4 recommended upcoming slots relative to tomorrow/next matching days
    const now = new Date();
    const tomorrowDay = (now.getDay() + 1) % 7;
    const flatCells = matrix.flatMap((d) => d.cells);
    const rankedByWindow = windows
      .map((w) => {
        const tomorrowCell = flatCells.find((c) => c.dayIndex === tomorrowDay && c.time === w.key);
        const totalWindowClicks = flatCells
          .filter((c) => c.time === w.key)
          .reduce((sum, c) => sum + c.clicks, 0);
        const score = Math.min(99, (tomorrowCell?.score || 55) + Math.min(18, totalWindowClicks));
        return {
          title: w.period,
          time: w.key,
          timeLabel: `Tomorrow · ${w.label}`,
          dateOffset: 1,
          score,
          observedClicks: totalWindowClicks,
          targetNote:
            totalWindowClicks > 0
              ? `Backed by ${totalWindowClicks} tracked audience clicks`
              : "Historical audience activity window",
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);

    return {
      matrix,
      recommendedSlots: rankedByWindow,
      totalSignals: relevantEvents.length,
    };
  }

  public getAnalyticsOverview() {
    const totalClicks = this.store.trackedLinks.reduce((sum, l) => sum + l.clicks, 0);
    const totalConversions = this.store.trackedLinks.reduce((sum, l) => sum + l.conversions, 0);
    const conversionRate = totalClicks > 0 ? Number(((totalConversions / totalClicks) * 100).toFixed(1)) : 0;
    const totalAutoDms = this.store.autoDmRules.reduce((sum, r) => sum + r.triggeredCount, 0);

    const byPlatformMap: Record<string, { platform: string; clicks: number; conversions: number }> = {
      linkedin: { platform: "LinkedIn", clicks: 0, conversions: 0 },
      x: { platform: "X (Twitter)", clicks: 0, conversions: 0 },
      instagram: { platform: "Instagram", clicks: 0, conversions: 0 },
      youtube: { platform: "YouTube", clicks: 0, conversions: 0 },
      pinterest: { platform: "Pinterest", clicks: 0, conversions: 0 },
      reddit: { platform: "Reddit", clicks: 0, conversions: 0 },
    };

    for (const link of this.store.trackedLinks) {
      if (link.platform !== "all" && byPlatformMap[link.platform]) {
        byPlatformMap[link.platform].clicks += link.clicks;
        byPlatformMap[link.platform].conversions += link.conversions;
      } else if (link.platform === "all" && (link.clicks > 0 || link.conversions > 0)) {
        if (!byPlatformMap.multi) {
          byPlatformMap.multi = { platform: "Multi-Channel", clicks: 0, conversions: 0 };
        }
        byPlatformMap.multi.clicks += link.clicks;
        byPlatformMap.multi.conversions += link.conversions;
      }
    }

    const linkByCode = new Map(this.store.trackedLinks.map((l) => [l.code, l]));
    const dailySeries = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day, i) => {
      const targetDay = (i + 1) % 7;
      const dayEvents = this.store.clickEvents.filter((c) => c.dayOfWeek === targetDay);
      const clicks = dayEvents.length;
      const estimatedConv = dayEvents.reduce((sum, evt) => {
        const linked = linkByCode.get(evt.code);
        if (!linked || linked.clicks <= 0) return sum;
        return sum + linked.conversions / linked.clicks;
      }, 0);
      return {
        day,
        clicks,
        conversions: Math.round(estimatedConv),
      };
    });

    return {
      summary: {
        totalClicks,
        totalConversions,
        conversionRate,
        totalAutoDms,
        activeLinks: this.store.trackedLinks.length,
      },
      platformBreakdown: Object.values(byPlatformMap),
      dailySeries,
      recentClicks: this.store.clickEvents.slice(0, 15),
    };
  }

  // ==============================
  // 5. UNIFIED INBOX & REAL-TIME AUTO-DM TRIGGERS
  // ==============================
  public getInboxState() {
    return {
      threads: this.store.inboxThreads,
      rules: this.store.autoDmRules,
      logs: this.store.autoDmLogs.slice(0, 30),
    };
  }

  public addInboxReply(
    threadId: string,
    text: string,
    sender: "me" | "auto_dm" = "me",
    senderLabel = "Alex Creator",
    deliveryMeta?: {
      deliveryMode?: "live_api" | "sandbox";
      externalReplyId?: string;
      deliveryError?: string;
    }
  ): InboxThread | null {
    const thread = this.store.inboxThreads.find((t) => t.id === threadId);
    if (!thread) return null;

    thread.replies.push({
      id: `rep_${crypto.randomBytes(4).toString("hex")}`,
      sender,
      senderLabel,
      text: text.trim().slice(0, 1500),
      sentAt: new Date().toISOString(),
      deliveryMode: deliveryMeta?.deliveryMode || "sandbox",
      externalReplyId: deliveryMeta?.externalReplyId,
      deliveryError: deliveryMeta?.deliveryError,
    });
    thread.status = sender === "auto_dm" ? "auto_replied" : "replied";
    this.saveStore();
    this.broadcast("inbox_updated", { thread });
    return thread;
  }

  public updateInboxThreadStatus(threadId: string, status: InboxThread["status"]): InboxThread | null {
    const thread = this.store.inboxThreads.find((t) => t.id === threadId);
    if (!thread) return null;
    thread.status = status;
    this.saveStore();
    this.broadcast("inbox_updated", { thread });
    return thread;
  }

  public updateReplyDeliveryStatus(
    threadId: string,
    replyId: string,
    dmLogId: string | null,
    meta: { deliveryMode: "live_api" | "sandbox"; externalReplyId?: string; deliveryError?: string }
  ) {
    const thread = this.store.inboxThreads.find((t) => t.id === threadId);
    if (thread) {
      const reply = thread.replies.find((r) => r.id === replyId);
      if (reply) {
        reply.deliveryMode = meta.deliveryMode;
        reply.externalReplyId = meta.externalReplyId;
        reply.deliveryError = meta.deliveryError;
      }
    }
    if (dmLogId) {
      const log = this.store.autoDmLogs.find((l) => l.id === dmLogId);
      if (log) {
        log.deliveryMode = meta.deliveryMode;
        log.deliveryError = meta.deliveryError;
      }
    }
    this.saveStore();
    this.broadcast("inbox_updated", { thread });
    this.broadcast("automations_updated", { dmLogId });
  }

  public processInboundInteraction(input: {
    platform: Exclude<SocialPlatform, "pinterest">;
    senderName: string;
    senderHandle: string;
    interactionType: "comment" | "dm" | "mention";
    content: string;
    postTitle?: string;
    source?: "webhook" | "manual_test" | "seed";
    externalThreadId?: string;
    externalActorId?: string;
  }): { thread: InboxThread; triggeredRule: AutoDmRule | null; dmLog: AutoDmLog | null; replyId: string | null } {
    const thread: InboxThread = {
      id: `msg_${crypto.randomBytes(5).toString("hex")}`,
      platform: input.platform,
      senderName: input.senderName.trim().slice(0, 80),
      senderHandle: input.senderHandle.trim().slice(0, 80),
      interactionType: input.interactionType,
      postTitle: input.postTitle?.trim().slice(0, 140),
      content: input.content.trim().slice(0, 1200),
      receivedAt: new Date().toISOString(),
      status: "unread",
      source: input.source || "manual_test",
      externalThreadId: input.externalThreadId,
      externalActorId: input.externalActorId,
      replies: [],
    };

    this.store.inboxThreads.unshift(thread);

    // Evaluate Auto-DM Keyword Rules in real time
    const normalizedText = thread.content.toLowerCase();
    const matchedRule = this.store.autoDmRules.find((rule) => {
      if (!rule.isActive) return false;
      if (rule.platform !== "all" && rule.platform !== thread.platform) return false;
      const kw = rule.keyword.trim().toLowerCase();
      if (!kw) return false;
      if (rule.matchType === "exact") {
        return normalizedText.split(/\s+/).includes(kw) || normalizedText.trim() === kw;
      }
      return normalizedText.includes(kw);
    });

    let dmLog: AutoDmLog | null = null;
    let replyId: string | null = null;
    if (matchedRule) {
      const linkPath = matchedRule.shortLinkCode ? `/r/${matchedRule.shortLinkCode}` : "https://brandpilot.ai/docs";
      const firstName = thread.senderName.split(" ")[0] || thread.senderName;
      const dmText = matchedRule.dmTemplate
        .replace(/\{\{name\}\}/gi, firstName)
        .replace(/\{\{link\}\}/gi, linkPath);

      replyId = `rep_${crypto.randomBytes(4).toString("hex")}`;
      thread.status = "auto_replied";
      thread.triggeredRuleName = matchedRule.name;
      thread.replies.push({
        id: replyId,
        sender: "auto_dm",
        senderLabel: `Auto-DM (${matchedRule.keyword})`,
        text: dmText,
        sentAt: new Date().toISOString(),
        deliveryMode: "sandbox",
      });

      matchedRule.triggeredCount += 1;
      dmLog = {
        id: `dmlog_${crypto.randomBytes(4).toString("hex")}`,
        ruleId: matchedRule.id,
        ruleName: matchedRule.name,
        threadId: thread.id,
        platform: thread.platform,
        recipientHandle: thread.senderHandle,
        keywordMatched: matchedRule.keyword,
        dmSent: dmText,
        deliveryMode: "sandbox",
        timestamp: new Date().toISOString(),
      };
      this.store.autoDmLogs.unshift(dmLog);
    }

    this.saveStore();
    this.broadcast("inbox_updated", { thread, triggeredRule: matchedRule || null });
    if (matchedRule) {
      this.broadcast("automations_updated", { rule: matchedRule, dmLog });
    }

    return { thread, triggeredRule: matchedRule || null, dmLog, replyId };
  }

  public createAutoDmRule(input: {
    name: string;
    platform: "all" | Exclude<SocialPlatform, "pinterest">;
    keyword: string;
    matchType: "contains" | "exact";
    dmTemplate: string;
    shortLinkCode?: string;
  }): AutoDmRule {
    const rule: AutoDmRule = {
      id: `rule_${crypto.randomBytes(4).toString("hex")}`,
      name: input.name.trim().slice(0, 100),
      platform: input.platform,
      keyword: input.keyword.trim().toUpperCase().slice(0, 40),
      matchType: input.matchType,
      dmTemplate: input.dmTemplate.trim().slice(0, 1000),
      shortLinkCode: input.shortLinkCode || undefined,
      isActive: true,
      triggeredCount: 0,
      conversionsCount: 0,
      createdAt: new Date().toISOString(),
    };
    this.store.autoDmRules.unshift(rule);
    this.saveStore();
    this.broadcast("automations_updated", { rule });
    return rule;
  }

  public toggleAutoDmRule(id: string): AutoDmRule | null {
    const rule = this.store.autoDmRules.find((r) => r.id === id);
    if (!rule) return null;
    rule.isActive = !rule.isActive;
    this.saveStore();
    this.broadcast("automations_updated", { rule });
    return rule;
  }

  public deleteAutoDmRule(id: string): AutoDmRule[] {
    this.store.autoDmRules = this.store.autoDmRules.filter((r) => r.id !== id);
    this.saveStore();
    this.broadcast("automations_updated", { deletedRuleId: id });
    return this.store.autoDmRules;
  }
}

export const growthEngine = new GrowthEngine();
