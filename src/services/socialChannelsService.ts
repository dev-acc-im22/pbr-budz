export type SocialPlatformId = 'linkedin' | 'instagram' | 'x' | 'youtube' | 'pinterest' | 'reddit';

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
  isConnected: boolean;
  followerCount: string;
  assistUrl: string;
  formats: string[];
  bestTimesDescription: string;
  peakSlots: PeakTimeSlot[];
}

const CHANNELS_STORAGE_KEY = 'brandpilot_connected_channels';

export const defaultChannels: ConnectedChannel[] = [
  {
    id: 'linkedin',
    name: 'LinkedIn',
    brandColor: '#0a66c2',
    brandBg: 'bg-[#0a66c2]',
    charLimit: 3000,
    handle: '@alexvance-growth',
    displayName: 'Alex Vance',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
    isConnected: true,
    followerCount: '24.8K followers',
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
    handle: '@brandpilot.growth',
    displayName: 'BrandPilot Studio',
    avatarUrl: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?w=200&auto=format&fit=crop&q=80',
    isConnected: true,
    followerCount: '18.3K followers',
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
    handle: '@alexvance_dev',
    displayName: 'Alex Vance ⚡',
    avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80',
    isConnected: true,
    followerCount: '14.2K followers',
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
    handle: '@BrandPilotCreator',
    displayName: 'BrandPilot Academy',
    avatarUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=200&auto=format&fit=crop&q=80',
    isConnected: true,
    followerCount: '8.9K subscribers',
    assistUrl: '/youtube-assist',
    formats: ['Shorts Scripts', 'SEO Video Descriptions', 'Catchy Titles', 'Community Posts'],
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
    handle: '@brandpilot_ideas',
    displayName: 'BrandPilot Mood & Design',
    avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&auto=format&fit=crop&q=80',
    isConnected: false,
    followerCount: '5.2K monthly views',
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
    handle: 'u/BrandPilotFounder',
    displayName: 'u/BrandPilotFounder',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
    isConnected: false,
    followerCount: '3.4K karma',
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
  try {
    const stored = localStorage.getItem(CHANNELS_STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as ConnectedChannel[];
      // Merge with defaults to ensure all 6 platforms are present
      return defaultChannels.map((defaultCh) => {
        const found = parsed.find((p) => p.id === defaultCh.id);
        return found ? { ...defaultCh, ...found } : defaultCh;
      });
    }
  } catch (err) {
    console.error('Failed to parse channels from localStorage:', err);
  }
  localStorage.setItem(CHANNELS_STORAGE_KEY, JSON.stringify(defaultChannels));
  return defaultChannels;
};

export const saveConnectedChannels = (channels: ConnectedChannel[]) => {
  localStorage.setItem(CHANNELS_STORAGE_KEY, JSON.stringify(channels));
  window.dispatchEvent(new Event('brandpilot_channels_updated'));
};

export const toggleChannelConnection = (platformId: SocialPlatformId): ConnectedChannel[] => {
  const current = getConnectedChannels();
  const updated = current.map((ch) =>
    ch.id === platformId ? { ...ch, isConnected: !ch.isConnected } : ch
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
