import type { ComponentType } from "react";
import {
  FacebookIcon,
  LinkedInIcon,
  TikTokIcon,
  RedditIcon,
  SlackIcon,
  MastodonIcon,
  SkoolIcon,
  VkIcon,
  NostrIcon,
  MediumIcon,
  InstagramIcon,
  BlueskyIcon,
  YouTubeIcon,
  TelegramIcon,
  PinterestIcon,
  WhopIcon,
  KickIcon,
  LemmyIcon,
  ListmonkIcon,
  HashnodeIcon,
  ThreadsIcon,
  XIcon,
  GoogleBusinessIcon,
  DiscordIcon,
  DribbbleIcon,
  TwitchIcon,
  WarpcastIcon,
  MeWeIcon,
  WordPressIcon,
  DevToIcon,
} from "./ChannelIcons";

export interface ChannelItem {
  id: string;
  name: string;
  icon: ComponentType<{ className?: string; size?: number }>;
  route?: string;
  description: string;
  category: "social" | "video" | "community" | "publishing";
  status?: "active" | "scheduling-ready";
}

// 3 columns of 10 items exactly matching the reference layout
export const CHANNELS_COLUMN_1: ChannelItem[] = [
  { id: "facebook", name: "Facebook", icon: FacebookIcon, description: "Pages, Groups, and Reels automated publishing", category: "social" },
  { id: "linkedin", name: "Linkedin", icon: LinkedInIcon, route: "/linkedin-assist", description: "B2B posts, carousels, and thought leadership", category: "social", status: "active" },
  { id: "tiktok", name: "TikTok", icon: TikTokIcon, description: "Short-form video captions, hashtags, and viral sounds", category: "video" },
  { id: "reddit", name: "Reddit", icon: RedditIcon, route: "/reddit-assist", description: "Subreddit discussions, AMA formats, and markdown", category: "community", status: "active" },
  { id: "slack", name: "Slack", icon: SlackIcon, description: "Team broadcasts, workspace updates, and announcements", category: "community" },
  { id: "mastodon", name: "Mastodon", icon: MastodonIcon, description: "Fediverse microblogging and federated posts", category: "social" },
  { id: "skool", name: "Skool", icon: SkoolIcon, description: "Community courses, gamified posts, and discussions", category: "community" },
  { id: "vk", name: "Vk", icon: VkIcon, description: "Eastern European social feeds and public pages", category: "social" },
  { id: "nostr", name: "Nostr", icon: NostrIcon, description: "Decentralized cryptographic notes and relays", category: "social" },
  { id: "medium", name: "Medium", icon: MediumIcon, description: "Long-form essays, publications, and canonical cross-posts", category: "publishing" },
];

export const CHANNELS_COLUMN_2: ChannelItem[] = [
  { id: "instagram", name: "Instagram", icon: InstagramIcon, route: "/instagram-assist", description: "Carousels, Reels, hooks, and caption generation", category: "social", status: "active" },
  { id: "bluesky", name: "Bluesky", icon: BlueskyIcon, description: "AT Protocol decentralized feed posts and threads", category: "social" },
  { id: "youtube", name: "YouTube", icon: YouTubeIcon, route: "/youtube-assist", description: "Shorts, descriptions, chapter timestamps, and titles", category: "video", status: "active" },
  { id: "telegram", name: "Telegram", icon: TelegramIcon, description: "Channels, broadcast messages, and subscriber alerts", category: "community" },
  { id: "pinterest", name: "Pinterest", icon: PinterestIcon, route: "/pinterest-assist", description: "Rich pins, board curation, and visual SEO copy", category: "social", status: "active" },
  { id: "whop", name: "Whop", icon: WhopIcon, description: "Creator store updates, digital products, and perks", category: "community" },
  { id: "kick", name: "Kick", icon: KickIcon, description: "Livestream scheduling, creator clips, and updates", category: "video" },
  { id: "lemmy", name: "Lemmy", icon: LemmyIcon, description: "Federated link aggregation and community voting", category: "community" },
  { id: "listmonk", name: "Listmonk", icon: ListmonkIcon, description: "Self-hosted newsletter blasts and subscriber feeds", category: "publishing" },
  { id: "hashnode", name: "Hashnode", icon: HashnodeIcon, description: "Developer blogs, custom domains, and tech stories", category: "publishing" },
];

export const CHANNELS_COLUMN_3: ChannelItem[] = [
  { id: "threads", name: "Threads", icon: ThreadsIcon, description: "Instagram Threads conversations and quick updates", category: "social" },
  { id: "x", name: "X", icon: XIcon, route: "/x-assist", description: "Viral threads, algorithmic hooks, and engagement tweets", category: "social", status: "active" },
  { id: "gmb", name: "Google My Business", icon: GoogleBusinessIcon, description: "Local business updates, offers, and Google Maps posts", category: "social" },
  { id: "discord", name: "Discord", icon: DiscordIcon, description: "Community webhooks, announcement channels, and roles", category: "community" },
  { id: "dribbble", name: "Dribbble", icon: DribbbleIcon, description: "Design portfolio shots, case studies, and visuals", category: "publishing" },
  { id: "twitch", name: "Twitch", icon: TwitchIcon, description: "Stream broadcast announcements and community alerts", category: "video" },
  { id: "warpcast", name: "Warpcast", icon: WarpcastIcon, description: "Farcaster frames, casts, and Web3 audience posts", category: "social" },
  { id: "mewe", name: "MeWe", icon: MeWeIcon, description: "Privacy-first group feeds and timeline posts", category: "social" },
  { id: "wordpress", name: "WordPress", icon: WordPressIcon, description: "CMS blog articles, excerpt summaries, and SEO metadata", category: "publishing" },
  { id: "devto", name: "Dev.to", icon: DevToIcon, description: "Software developer articles, tags, and cross-posting", category: "publishing" },
];

export const ALL_CHANNELS: ChannelItem[] = [
  ...CHANNELS_COLUMN_1,
  ...CHANNELS_COLUMN_2,
  ...CHANNELS_COLUMN_3,
];
