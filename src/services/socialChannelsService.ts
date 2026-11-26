import {
  auth,
  saveConnectedChannelToFirestore,
  disconnectChannelInFirestore,
  subscribeToUserChannels,
  ConnectedChannelRecord,
} from './firebaseService';

export type SocialPlatformId = 'linkedin' | 'instagram' | 'x' | 'youtube' | 'pinterest' | 'reddit';
export type ChannelAuthMethod = 'oauth' | 'api_token' | 'account_login';

export interface PeakTimeSlot {
  label: string;
  time: string;
  hours: number;
  minutes: number;
  note: string;
}

export interface ConnectedChannel {
  id: SocialPlatformId;
  name: string;
  brandColor: string;
  brandBg: string;
  charLimit: number;
  handle: string;
  displayName: string;
  avatarUrl: string;
  profileUrl?: string;
  accountEmail?: string;
  authMethod?: ChannelAuthMethod;
  isConnected: boolean;
  isVerified?: boolean;
  isLiveApiConnected?: boolean;
  verifiedAt?: string;
  ownerUID?: string;
  followerCount: string;
  assistUrl: string;
  formats: string[];
  bestTimesDescription: string;
  peakSlots: PeakTimeSlot[];
}

const CHANNELS_STORAGE_PREFIX = 'brandpilot_connected_channels_v2';

const getStorageKey = (): string => {
  const firebaseUid = auth.currentUser?.uid;
  if (firebaseUid) return `${CHANNELS_STORAGE_PREFIX}::${firebaseUid}`;
  try {
    const savedUser = localStorage.getItem('brandpilot_user');
    if (savedUser) {
      const parsed = JSON.parse(savedUser) as { email?: string };
      if (parsed?.email) {
        return `${CHANNELS_STORAGE_PREFIX}::${parsed.email.toLowerCase()}`;
      }
    }
  } catch {
    // fallback to default key
  }
  return CHANNELS_STORAGE_PREFIX;
};

export const defaultChannels: ConnectedChannel[] = [
  {
    id: 'linkedin',
    name: 'LinkedIn',
    brandColor: '#0a66c2',
    brandBg: 'bg-[#0a66c2]',
    charLimit: 3000,
    handle: 'Not connected',
    displayName: 'LinkedIn Account',
    avatarUrl: '',
    isConnected: false,
    isVerified: false,
    isLiveApiConnected: false,
    followerCount: 'Connect to verify',
    assistUrl: '/linkedin-assist',
    formats: ['Thought Leadership', 'Carousels', 'Polls', 'Case Studies'],
    bestTimesDescription: 'Tue - Thu, morning & lunch',
    peakSlots: [
      { label: 'Morning Commute', time: '08:15 AM', hours: 8, minutes: 15, note: 'Highest CTR among executives' },
      { label: 'Lunch Catch-up', time: '12:15 PM', hours: 12, minutes: 15, note: 'Midday professional feed peak' },
      { label: 'EOD Knowledge', time: '05:15 PM', hours: 17, minutes: 15, note: 'Evening save-to-pocket reads' },
    ],
  },
  {
    id: 'instagram',
    name: 'Instagram',
    brandColor: '#e1306c',
    brandBg: 'bg-gradient-to-tr from-[#f09433] via-[#e6683c] to-[#dc2743]',
    charLimit: 2200,
    handle: 'Not connected',
    displayName: 'Instagram Account',
    avatarUrl: '',
    isConnected: false,
    isVerified: false,
    isLiveApiConnected: false,
    followerCount: 'Connect to verify',
    assistUrl: '/instagram-assist',
    formats: ['Reels Scripts', 'Carousels', 'Engaging Captions', 'Story Loops'],
    bestTimesDescription: 'Mon, Wed, Fri around 12 PM & 7 PM',
    peakSlots: [
      { label: 'Morning Scroll', time: '09:00 AM', hours: 9, minutes: 0, note: 'High discovery and story view time' },
      { label: 'Midday Surge', time: '12:30 PM', hours: 12, minutes: 30, note: 'Peak feed and Reels consumption' },
      { label: 'Evening Prime', time: '07:45 PM', hours: 19, minutes: 45, note: 'Highest overall comment engagement' },
    ],
  },
  {
    id: 'x',
    name: 'X (Twitter)',
    brandColor: '#0f1419',
    brandBg: 'bg-slate-900',
    charLimit: 280,
    handle: 'Not connected',
    displayName: 'X Account',
    avatarUrl: '',
    isConnected: false,
    isVerified: false,
    isLiveApiConnected: false,
    followerCount: 'Connect to verify',
    assistUrl: '/x-assist',
    formats: ['Viral Threads', 'Punchy Hooks', 'Data Breakdowns', 'Replies'],
    bestTimesDescription: 'Mon - Fri between 8 AM - 1 PM',
    peakSlots: [
      { label: 'Morning Pulse', time: '08:30 AM', hours: 8, minutes: 30, note: 'Tech & business news check-in' },
      { label: 'Afternoon Velocity', time: '01:15 PM', hours: 13, minutes: 15, note: 'Maximum retweet & quote velocity' },
      { label: 'Night Owl Thread', time: '09:00 PM', hours: 21, minutes: 0, note: 'Long-form thread reading window' },
    ],
  },
  {
    id: 'youtube',
    name: 'YouTube',
    brandColor: '#ef4444',
    brandBg: 'bg-[#ef4444]',
    charLimit: 5000,
    handle: 'Not connected',
    displayName: 'YouTube Channel',
    avatarUrl: '',
    isConnected: false,
    isVerified: false,
    isLiveApiConnected: false,
    followerCount: 'Connect to verify',
    assistUrl: '/youtube-assist',
    formats: ['Community Posts', 'SEO Video Descriptions', 'Catchy Titles'],
    bestTimesDescription: 'Thu - Sun afternoons',
    peakSlots: [
      { label: 'Pre-indexing Slot', time: '02:30 PM', hours: 14, minutes: 30, note: 'Gives algorithm time to process tags' },
      { label: 'Prime Watch Time', time: '06:00 PM', hours: 18, minutes: 0, note: 'Highest desktop & TV app viewership' },
    ],
  },
  {
    id: 'pinterest',
    name: 'Pinterest',
    brandColor: '#e60023',
    brandBg: 'bg-[#e60023]',
    charLimit: 500,
    handle: 'Not connected',
    displayName: 'Pinterest Account',
    avatarUrl: '',
    isConnected: false,
    isVerified: false,
    isLiveApiConnected: false,
    followerCount: 'Connect to verify',
    assistUrl: '/pinterest-assist',
    formats: ['Rich Pins', 'Board Descriptions', 'Design Ideas', 'Infographics'],
    bestTimesDescription: 'Fri - Sun evenings',
    peakSlots: [
      { label: 'Afternoon Curation', time: '03:00 PM', hours: 15, minutes: 0, note: 'Search intent discovery peak' },
      { label: 'Evening Moodboard', time: '08:30 PM', hours: 20, minutes: 30, note: 'Highest save and repin rates' },
    ],
  },
  {
    id: 'reddit',
    name: 'Reddit',
    brandColor: '#ff4500',
    brandBg: 'bg-[#ff4500]',
    charLimit: 10000,
    handle: 'Not connected',
    displayName: 'Reddit Account',
    avatarUrl: '',
    isConnected: false,
    isVerified: false,
    isLiveApiConnected: false,
    followerCount: 'Connect to verify',
    assistUrl: '/reddit-assist',
    formats: ['Case Studies', 'AMAs', 'Value Guides', 'Discussion Starters'],
    bestTimesDescription: 'Mon - Thu early mornings',
    peakSlots: [
      { label: 'Morning Karma Surge', time: '07:45 AM', hours: 7, minutes: 45, note: 'Catch US East Coast wake-up wave' },
      { label: 'Mid-afternoon Discussion', time: '04:30 PM', hours: 16, minutes: 30, note: 'Subreddit discussion hours' },
    ],
  },
];

export const getConnectedChannels = (): ConnectedChannel[] => {
  const storageKey = getStorageKey();
  try {
    const stored = localStorage.getItem(storageKey);
    if (stored) {
      const parsed = JSON.parse(stored) as Partial<ConnectedChannel>[];
      return defaultChannels.map((defaultCh) => {
        const found = parsed.find((p) => p.id === defaultCh.id);
        return found ? { ...defaultCh, ...found } : { ...defaultCh };
      });
    }
  } catch (err) {
    console.error('Failed to parse channels from localStorage:', err);
  }
  return defaultChannels.map((ch) => ({ ...ch }));
};

export const saveConnectedChannels = (channels: ConnectedChannel[]) => {
  const storageKey = getStorageKey();
  localStorage.setItem(storageKey, JSON.stringify(channels));
  window.dispatchEvent(new Event('brandpilot_channels_updated'));
};

export const authenticateChannel = async (
  platformId: SocialPlatformId,
  details: {
    handle: string;
    displayName: string;
    accountEmail?: string;
    profileUrl?: string;
    avatarUrl?: string;
    authMethod: ChannelAuthMethod;
    isLiveApiConnected: boolean;
    followerCount?: string;
  }
): Promise<ConnectedChannel[]> => {
  const nowIso = new Date().toISOString();
  const current = getConnectedChannels();
  const ownerUID = auth.currentUser?.uid || 'local_user';

  const updated = current.map((ch) =>
    ch.id === platformId
      ? {
          ...ch,
          handle: details.handle,
          displayName: details.displayName,
          accountEmail: details.accountEmail || ch.accountEmail,
          profileUrl: details.profileUrl || ch.profileUrl,
          avatarUrl: details.avatarUrl || ch.avatarUrl,
          authMethod: details.authMethod,
          isConnected: true,
          isVerified: true,
          isLiveApiConnected: details.isLiveApiConnected,
          verifiedAt: nowIso,
          ownerUID,
          followerCount:
            details.followerCount ||
            (details.isLiveApiConnected ? 'Live API Verified' : 'Account Verified'),
        }
      : ch
  );

  saveConnectedChannels(updated);

  if (auth.currentUser) {
    try {
      await saveConnectedChannelToFirestore({
        platform: platformId,
        handle: details.handle,
        displayName: details.displayName,
        accountEmail: details.accountEmail,
        profileUrl: details.profileUrl,
        avatarUrl: details.avatarUrl,
        authMethod: details.authMethod,
        isConnected: true,
        isVerified: true,
        isLiveApiConnected: details.isLiveApiConnected,
        verifiedAt: nowIso,
      });
    } catch (err) {
      console.warn('Firestore channel save failed:', err);
    }
  }

  return updated;
};

export const disconnectChannel = async (platformId: SocialPlatformId): Promise<ConnectedChannel[]> => {
  const defaultMeta = defaultChannels.find((c) => c.id === platformId)!;
  const current = getConnectedChannels();
  const updated = current.map((ch) => (ch.id === platformId ? { ...defaultMeta } : ch));
  saveConnectedChannels(updated);

  if (auth.currentUser) {
    try {
      await disconnectChannelInFirestore(platformId);
    } catch (err) {
      console.warn('Firestore channel delete failed:', err);
    }
  }

  return updated;
};

export const toggleChannelConnection = (platformId: SocialPlatformId): ConnectedChannel[] => {
  const current = getConnectedChannels();
  const target = current.find((c) => c.id === platformId);
  if (target?.isConnected) {
    const defaultMeta = defaultChannels.find((c) => c.id === platformId)!;
    const updated = current.map((ch) => (ch.id === platformId ? { ...defaultMeta } : ch));
    saveConnectedChannels(updated);
    return updated;
  }
  const updated = current.map((ch) =>
    ch.id === platformId ? { ...ch, isConnected: true } : ch
  );
  saveConnectedChannels(updated);
  return updated;
};

export const updateChannelDetails = (
  platformId: SocialPlatformId,
  updates: Partial<Pick<ConnectedChannel, 'handle' | 'displayName' | 'isConnected' | 'followerCount'>>
): ConnectedChannel[] => {
  const current = getConnectedChannels();
  const updated = current.map((ch) =>
    ch.id === platformId ? { ...ch, ...updates } : ch
  );
  saveConnectedChannels(updated);
  return updated;
};

export const subscribeToConnectedChannels = (
  callback: (channels: ConnectedChannel[]) => void
): (() => void) => {
  const emitLocal = () => {
    callback(getConnectedChannels());
  };

  emitLocal();

  window.addEventListener('brandpilot_channels_updated', emitLocal);
  window.addEventListener('storage', emitLocal);

  let unsubFirestore: (() => void) | null = null;
  if (auth.currentUser) {
    try {
      unsubFirestore = subscribeToUserChannels((records: ConnectedChannelRecord[]) => {
        const current = getConnectedChannels();
        const merged = current.map((ch) => {
          const remote = records.find((r) => r.platform === ch.id);
          if (!remote) return ch;
          return {
            ...ch,
            handle: remote.handle,
            displayName: remote.displayName,
            accountEmail: remote.accountEmail,
            profileUrl: remote.profileUrl,
            avatarUrl: remote.avatarUrl || '',
            authMethod: remote.authMethod,
            isConnected: remote.isConnected,
            isVerified: remote.isVerified,
            isLiveApiConnected: remote.isLiveApiConnected,
            verifiedAt: remote.verifiedAt,
            ownerUID: remote.ownerUID,
            followerCount: remote.isLiveApiConnected ? 'Live API Verified' : 'Account Verified',
          };
        });
        saveConnectedChannels(merged);
      });
    } catch (err) {
      console.warn('Firestore channel subscription skipped:', err);
    }
  }

  return () => {
    window.removeEventListener('brandpilot_channels_updated', emitLocal);
    window.removeEventListener('storage', emitLocal);
    if (unsubFirestore) unsubFirestore();
  };
};
