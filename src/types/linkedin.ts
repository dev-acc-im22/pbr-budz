export interface LinkedInProfile {
  id: string;
  name: string;
  headline: string;
  handle: string; // e.g. "alex-vance" or "https://linkedin.com/in/alex-vance"
  avatarUrl: string;
  isCompanyPage: boolean;
  companyName?: string;
  followerCount?: string;
  location?: string;
  aboutBio?: string;
  personaVoice?: string;
  tone?: string;
  isConnected: boolean;
  lastSynced?: string;
}

export interface LinkedInPostItem {
  id: string;
  profileId: string;
  profileName: string;
  profileHeadline: string;
  profileAvatar: string;
  isCompanyPage?: boolean;
  title: string;
  content: string;
  firstComment?: string;
  autoFirstComment?: boolean;
  scheduledDate?: Date | null;
  status: 'draft' | 'approved' | 'scheduled' | 'published';
  tags?: string[];
  createdAt: Date;
  mediaType?: 'text' | 'image' | 'carousel' | 'poll';
  likesCount?: number;
  commentsCount?: number;
}
