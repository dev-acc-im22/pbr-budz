export interface PublishPayload {
  id: string;
  title: string;
  content: string;
  platform: 'linkedin' | 'youtube' | 'instagram' | 'x' | 'pinterest' | 'reddit' | string;
  status?: 'draft' | 'approved' | 'scheduled' | 'publishing' | 'published' | 'failed';
  scheduledDate?: string | Date | null;
  authorUID?: string;
  firstComment?: string;
  autoFirstComment?: boolean;
  firstCommentDelay?: string;
  tweets?: string[];
  profileName?: string;
  profileHandle?: string;
  profileHeadline?: string;
  mediaUrls?: string[];
  mediaType?: 'text' | 'image' | 'carousel' | 'poll';
}

export interface PublishResult {
  success: boolean;
  platform: string;
  platformPostId?: string;
  publishedUrl?: string;
  error?: string;
  isSimulated?: boolean;
  commentResult?: {
    success: boolean;
    commentId?: string;
    error?: string;
  };
  timestamp: string;
  details?: Record<string, unknown>;
}

export interface PlatformCredentials {
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: string;
  authorUrn?: string; // e.g. urn:li:person:abcdef or urn:li:organization:123456
  isSandboxMode?: boolean;
}

export interface PlatformPublisher {
  platformName: string;
  publish(payload: PublishPayload, credentials?: PlatformCredentials): Promise<PublishResult>;
  verifyCredentials(credentials?: PlatformCredentials): Promise<{
    valid: boolean;
    message: string;
    accountDetails?: {
      id?: string;
      name?: string;
      email?: string;
      avatarUrl?: string;
      urn?: string;
    };
  }>;
}

export interface PublishingLogEntry {
  id: string;
  postId: string;
  postTitle: string;
  platform: string;
  status: 'success' | 'failed' | 'simulated';
  publishedUrl?: string;
  platformPostId?: string;
  errorMessage?: string;
  timestamp: string;
  hasFirstComment?: boolean;
  firstCommentStatus?: 'posted' | 'scheduled' | 'failed' | 'none';
}
