import { initializeApp, getApps } from 'firebase/app';
import {
  getFirestore,
  collection,
  addDoc,
  query,
  where,
  getDocs,
  Timestamp,
  doc,
  updateDoc,
  onSnapshot,
  setDoc,
  deleteDoc,
  getDocFromServer,
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export interface UserSettings {
  timezone: string;
  timeSlots: { time: string; hours: number; days: boolean[] }[];
}

export interface Post {
  id?: string;
  title: string;
  content: string;
  platform: 'linkedin' | 'youtube' | 'instagram' | 'x' | 'pinterest' | 'reddit';
  status: 'draft' | 'approved' | 'scheduled' | 'publishing' | 'published' | 'failed';
  scheduledDate?: Date | null;
  authorUID: string;
  createdAt: Date;
  publishedAt?: Date | null;
  publishedUrl?: string;
  platformPostId?: string;
  errorMessage?: string;
  firstComment?: string;
  autoFirstComment?: boolean;
  profileName?: string;
  profileHeadline?: string;
  profileAvatar?: string;
  profileHandle?: string;
  tags?: string[];
  mediaType?: 'text' | 'image' | 'carousel' | 'poll';
  isEvergreen?: boolean;
  evergreenDays?: number;
  viralityScore?: number;
}

const LOCAL_STORAGE_POSTS_KEY = 'brandpilot_local_posts';
const LOCAL_STORAGE_SETTINGS_KEY = 'brandpilot_user_settings';
const LOCAL_STORAGE_DEMO_CONTENT_KEY = 'brandpilot_demo_content_enabled';

const notifyLocalChange = () => {
  window.dispatchEvent(new Event('brandpilot_posts_updated'));
};

const DEFAULT_BRANDPILOT_POSTS: Post[] = [
  {
    id: 'bp_ai_li_1',
    title: 'The 3-Tier Rule of High-Converting B2B Hooks',
    content: `Most B2B companies write content like a corporate press release. Nobody reads press releases on LinkedIn.\n\nHere is the 3-tier framework our team uses to generate 1.2M monthly impressions without paying a dime for ads:\n\n1. The Pain-Point Hook (First 2 lines)\nCall out an expensive mistake your target audience makes every single week.\n\n2. The Unconventional Proof (Middle body)\nShow real numbers, screenshots, or contrary data that challenges conventional wisdom.\n\n3. The Frictionless Action (Closing)\nNever say "What do you think?". Ask a specific binary or polarizing question.\n\nWhich of these 3 steps is currently missing from your team's publishing pipeline?`,
    platform: 'linkedin',
    status: 'draft',
    authorUID: 'brandpilot_system',
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
    tags: ['LinkedInAssist', 'B2BGrowth', 'ThoughtLeadership'],
    viralityScore: 94,
    mediaType: 'text',
    profileName: 'Alex Vance',
    profileHeadline: 'Head of Growth • Building BrandPilot AI',
    profileHandle: '@alexvance-growth',
  },
  {
    id: 'bp_ai_x_2',
    title: '10 AI Workflows that saved 20+ hours this sprint',
    content: `I spent 6 months testing 45+ AI tools for distribution.\n\nOnly 4 actually moved the needle on revenue and reach:\n\n1. Claude 3.7 + Gemini for hook variations\n2. BrandPilot for unified multi-channel scheduling\n3. Whisper for voice-to-structured-case-study\n4. Analytics loop for 60-day evergreen recycling\n\nBookmark this for your Monday content sprint 🔖`,
    platform: 'x',
    status: 'approved',
    authorUID: 'brandpilot_system',
    createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000),
    tags: ['xAssist', 'AIWorkflows', 'Productivity'],
    viralityScore: 96,
    mediaType: 'text',
    profileName: 'Alex Vance ⚡',
    profileHandle: '@alexvance_dev',
  },
  {
    id: 'bp_ai_ig_3',
    title: 'Stop Posting Without a Carousel Hook Slide',
    content: `The first slide of your carousel is 80% of your reach. If slide 1 doesn't create instant curiosity, slides 2-10 will never be seen.\n\nSwipe through for 5 plug-and-play hook templates you can steal for your next post 👉\n\n💡 Pro tip: Keep slide 1 under 8 words and use 70%+ contrast.\n\nSave this post for your next content batching day 📌`,
    platform: 'instagram',
    status: 'draft',
    authorUID: 'brandpilot_system',
    createdAt: new Date(Date.now() - 12 * 60 * 60 * 1000),
    tags: ['InstagramAssist', 'CarouselMaker', 'Engagement'],
    viralityScore: 89,
    mediaType: 'carousel',
    profileName: 'BrandPilot Studio',
    profileHandle: '@brandpilot.growth',
  },
  {
    id: 'bp_ai_yt_4',
    title: 'Why 95% of Creators Quit Before Month 6',
    content: `The hardest part of building an audience isn't coming up with ideas. It's building a sustainable distribution pipeline that doesn't burn you out.\n\nNew breakdown dropping tomorrow at 10 AM EST: The exact operating system we use to turn 1 video into 12 platform assets.\n\nDrop a 🔔 in the comments if you want the Notion template link early!`,
    platform: 'youtube',
    status: 'draft',
    authorUID: 'brandpilot_system',
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
    tags: ['YouTubeAssist', 'CommunityPost', 'Distribution'],
    viralityScore: 91,
    mediaType: 'text',
    profileName: 'BrandPilot Academy',
    profileHandle: '@BrandPilotCreator',
  },
  {
    id: 'bp_ai_pin_5',
    title: 'Ultimate 30-Day Content Batching Workflow Checklist',
    content: `How top solopreneurs create 30 days of high-converting social media content in just 4 hours.\n\nSave this pin to your Marketing and Productivity boards for your next quarterly planning session!\n\nIncludes prompt templates for LinkedIn, Twitter, and Instagram carousels.`,
    platform: 'pinterest',
    status: 'draft',
    authorUID: 'brandpilot_system',
    createdAt: new Date(Date.now() - 36 * 60 * 60 * 1000),
    tags: ['PinterestAssist', 'ContentBatching', 'SEO'],
    viralityScore: 88,
    mediaType: 'image',
    profileName: 'BrandPilot Visuals',
    profileHandle: '@brandpilot_pins',
  },
  {
    id: 'bp_ai_rd_6',
    title: 'Case Study: How we reached $40k MRR using zero-budget organic content',
    content: `No paid ads, no influencer sponsorships. Just 3 foundational pillars:\n\n1. Deep Reddit AMA discussions where we gave away our entire playbook for free.\n2. Repurposing top community questions into LinkedIn teardowns.\n3. Consistent automated queueing so we never had a dark week.\n\nHappy to answer any tactical questions in the comments about tech stack or metrics.`,
    platform: 'reddit',
    status: 'draft',
    authorUID: 'brandpilot_system',
    createdAt: new Date(Date.now() - 48 * 60 * 60 * 1000),
    tags: ['RedditAssist', 'GrowthCaseStudy', 'OrganicReach'],
    viralityScore: 93,
    mediaType: 'text',
    profileName: 'u/BrandPilotFounder',
    profileHandle: 'u/BrandPilotFounder',
  },
];

const DEMO_POST_IDS = new Set(DEFAULT_BRANDPILOT_POSTS.map((p) => p.id as string));

export const isDemoContentEnabled = (): boolean => {
  try {
    const stored = localStorage.getItem(LOCAL_STORAGE_DEMO_CONTENT_KEY);
    if (stored === 'true') return true;
    if (stored === 'false') return false;
    // Legacy check: if posts exist without demo items, treat as false; otherwise true
    const rawPosts = localStorage.getItem(LOCAL_STORAGE_POSTS_KEY);
    if (!rawPosts) return true;
    const parsed = JSON.parse(rawPosts);
    if (Array.isArray(parsed)) {
      return parsed.some((p: Record<string, unknown>) => typeof p.id === 'string' && DEMO_POST_IDS.has(p.id));
    }
  } catch {
    return true;
  }
  return true;
};

const getLocalPosts = (): Post[] => {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_POSTS_KEY);
    if (!raw) {
      if (isDemoContentEnabled()) {
        localStorage.setItem(LOCAL_STORAGE_POSTS_KEY, JSON.stringify(DEFAULT_BRANDPILOT_POSTS));
        return DEFAULT_BRANDPILOT_POSTS;
      }
      localStorage.setItem(LOCAL_STORAGE_POSTS_KEY, JSON.stringify([]));
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.map((p: Record<string, unknown>) => ({
      ...p,
      createdAt: p.createdAt ? new Date(p.createdAt as string) : new Date(),
      scheduledDate: p.scheduledDate ? new Date(p.scheduledDate as string) : null,
    })) as Post[];
  } catch (e) {
    console.error('Failed to parse local posts:', e);
    return [];
  }
};

const saveLocalPosts = (posts: Post[]) => {
  localStorage.setItem(LOCAL_STORAGE_POSTS_KEY, JSON.stringify(posts));
  notifyLocalChange();
};

export const getUserSettings = async (): Promise<UserSettings | null> => {
  const user = auth.currentUser;
  if (!user) {
    const local = localStorage.getItem(LOCAL_STORAGE_SETTINGS_KEY);
    if (local) {
      try {
        return JSON.parse(local);
      } catch (e) {
        return null;
      }
    }
    return null;
  }

  try {
    const docSnap = await getDocs(query(collection(db, 'users'), where('__name__', '==', user.uid)));
    if (!docSnap.empty) {
      return docSnap.docs[0].data() as UserSettings;
    }
  } catch (err) {
    console.warn('Firestore getUserSettings fallback to local:', err);
  }

  const local = localStorage.getItem(LOCAL_STORAGE_SETTINGS_KEY);
  return local ? JSON.parse(local) : null;
};

export const saveUserSettings = async (settings: UserSettings) => {
  localStorage.setItem(LOCAL_STORAGE_SETTINGS_KEY, JSON.stringify(settings));
  const user = auth.currentUser;
  if (user) {
    try {
      const userRef = doc(db, 'users', user.uid);
      await setDoc(userRef, settings, { merge: true });
    } catch (err) {
      console.warn('Firestore saveUserSettings failed:', err);
    }
  }
};

export const savePost = async (post: Omit<Post, 'id' | 'authorUID' | 'createdAt'> & { id?: string; scheduledDate?: Date | null }) => {
  const user = auth.currentUser;
  const newPostId = post.id || 'post_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
  const newPost: Post = {
    ...post,
    id: newPostId,
    authorUID: user ? user.uid : 'local_user',
    createdAt: new Date(),
    scheduledDate: post.scheduledDate || null,
  };

  // Always save to local store
  const localPosts = getLocalPosts();
  const existingIdx = localPosts.findIndex((p) => p.id === newPostId);
  if (existingIdx >= 0) {
    localPosts[existingIdx] = newPost;
  } else {
    localPosts.unshift(newPost);
  }
  saveLocalPosts(localPosts);

  if (user) {
    try {
      const postData: Record<string, unknown> = {
        title: post.title,
        content: post.content,
        platform: post.platform,
        status: post.status,
        authorUID: user.uid,
        createdAt: Timestamp.now(),
        scheduledDate: post.scheduledDate ? Timestamp.fromDate(post.scheduledDate) : null,
      };
      if (post.firstComment !== undefined) postData.firstComment = post.firstComment;
      if (post.autoFirstComment !== undefined) postData.autoFirstComment = post.autoFirstComment;
      if (post.profileName) postData.profileName = post.profileName;
      if (post.profileHeadline) postData.profileHeadline = post.profileHeadline;
      if (post.profileAvatar) postData.profileAvatar = post.profileAvatar;
      if (post.profileHandle) postData.profileHandle = post.profileHandle;
      if (post.tags) postData.tags = post.tags;
      if (post.mediaType) postData.mediaType = post.mediaType;

      const docRef = await addDoc(collection(db, 'posts'), postData);
      newPost.id = docRef.id;
    } catch (err) {
      console.warn('Firestore savePost fallback:', err);
    }
  }

  return { id: newPost.id };
};

export const getApprovedPosts = async (): Promise<Post[]> => {
  const user = auth.currentUser;
  if (!user) {
    return getLocalPosts().filter((p) => p.status === 'approved');
  }

  try {
    const q = query(
      collection(db, 'posts'),
      where('authorUID', '==', user.uid),
      where('status', '==', 'approved')
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data(),
      createdAt: docSnap.data().createdAt?.toDate ? docSnap.data().createdAt.toDate() : new Date(),
      scheduledDate: docSnap.data().scheduledDate?.toDate ? docSnap.data().scheduledDate.toDate() : null,
    })) as Post[];
  } catch (e) {
    return getLocalPosts().filter((p) => p.status === 'approved');
  }
};

export const updatePostSchedule = async (postId: string, scheduledDate: Date) => {
  const localPosts = getLocalPosts();
  const idx = localPosts.findIndex((p) => p.id === postId);
  if (idx >= 0) {
    localPosts[idx].status = 'scheduled';
    localPosts[idx].scheduledDate = scheduledDate;
    saveLocalPosts(localPosts);
  }

  const user = auth.currentUser;
  if (user) {
    try {
      const postRef = doc(db, 'posts', postId);
      await updateDoc(postRef, {
        status: 'scheduled',
        scheduledDate: Timestamp.fromDate(scheduledDate),
      });
    } catch (err) {
      console.warn('Firestore updatePostSchedule error:', err);
    }
  }
};

export const updatePostStatus = async (
  postId: string,
  status: 'draft' | 'approved' | 'scheduled' | 'publishing' | 'published' | 'failed',
  additionalFields?: Partial<Post>
) => {
  const localPosts = getLocalPosts();
  const idx = localPosts.findIndex((p) => p.id === postId);
  if (idx >= 0) {
    localPosts[idx].status = status;
    if (additionalFields) {
      Object.assign(localPosts[idx], additionalFields);
    }
    saveLocalPosts(localPosts);
  }

  const user = auth.currentUser;
  if (user) {
    try {
      const postRef = doc(db, 'posts', postId);
      const updateData: Record<string, unknown> = { status };
      if (additionalFields) {
        if (additionalFields.publishedAt) {
          updateData.publishedAt = Timestamp.fromDate(new Date(additionalFields.publishedAt));
        }
        if (additionalFields.publishedUrl) updateData.publishedUrl = additionalFields.publishedUrl;
        if (additionalFields.platformPostId) updateData.platformPostId = additionalFields.platformPostId;
        if (additionalFields.errorMessage !== undefined) updateData.errorMessage = additionalFields.errorMessage;
      }
      await updateDoc(postRef, updateData);
    } catch (err) {
      console.warn('Firestore updatePostStatus error:', err);
    }
  }
};

export const deletePost = async (postId: string) => {
  const localPosts = getLocalPosts().filter((p) => p.id !== postId);
  saveLocalPosts(localPosts);

  const user = auth.currentUser;
  if (user) {
    try {
      const postRef = doc(db, 'posts', postId);
      await deleteDoc(postRef);
    } catch (err) {
      console.warn('Firestore deletePost error:', err);
    }
  }
};

export const subscribeToPosts = (
  status: 'draft' | 'approved' | 'scheduled' | 'published',
  callback: (posts: Post[]) => void
) => {
  let firestorePosts: Post[] | null = null;

  const emitCombined = () => {
    const localMatching = getLocalPosts().filter((p) => p.status === status);
    if (firestorePosts === null) {
      callback(localMatching);
      return;
    }
    const demoExtras = isDemoContentEnabled()
      ? localMatching.filter((p) => p.id && DEMO_POST_IDS.has(p.id))
      : [];
    const seen = new Set(firestorePosts.map((p) => p.id));
    const merged = [...firestorePosts, ...demoExtras.filter((d) => !seen.has(d.id))];
    callback(merged);
  };

  // Initial call
  emitCombined();

  const handleCustomEvent = () => {
    emitCombined();
  };

  window.addEventListener('brandpilot_posts_updated', handleCustomEvent);
  window.addEventListener('storage', handleCustomEvent);

  const user = auth.currentUser;
  let unsubscribeFirestore: (() => void) | null = null;

  if (user) {
    try {
      const q = query(
        collection(db, 'posts'),
        where('authorUID', '==', user.uid),
        where('status', '==', status)
      );

      unsubscribeFirestore = onSnapshot(
        q,
        (querySnapshot) => {
          firestorePosts = querySnapshot.docs.map((docSnap) => ({
            id: docSnap.id,
            ...docSnap.data(),
            createdAt: docSnap.data().createdAt?.toDate ? docSnap.data().createdAt.toDate() : new Date(),
            scheduledDate: docSnap.data().scheduledDate?.toDate ? docSnap.data().scheduledDate.toDate() : null,
          })) as Post[];
          emitCombined();
        },
        (error) => {
          console.warn('Firestore posts snapshot error:', error.message);
        }
      );
    } catch (err) {
      console.warn('Firestore onSnapshot error, using local listener:', err);
    }
  }

  return () => {
    window.removeEventListener('brandpilot_posts_updated', handleCustomEvent);
    window.removeEventListener('storage', handleCustomEvent);
    if (unsubscribeFirestore) {
      unsubscribeFirestore();
    }
  };
};

export const subscribeToAllPosts = (callback: (posts: Post[]) => void) => {
  let firestorePosts: Post[] | null = null;

  const emitCombined = () => {
    const localPosts = getLocalPosts();
    if (firestorePosts === null) {
      callback(localPosts);
      return;
    }
    const demoExtras = isDemoContentEnabled()
      ? localPosts.filter((p) => p.id && DEMO_POST_IDS.has(p.id))
      : [];
    const seen = new Set(firestorePosts.map((p) => p.id));
    callback([...firestorePosts, ...demoExtras.filter((d) => !seen.has(d.id))]);
  };

  emitCombined();

  const handleCustomEvent = () => {
    emitCombined();
  };

  window.addEventListener('brandpilot_posts_updated', handleCustomEvent);
  window.addEventListener('storage', handleCustomEvent);

  const user = auth.currentUser;
  let unsubscribeFirestore: (() => void) | null = null;

  if (user) {
    try {
      const q = query(
        collection(db, 'posts'),
        where('authorUID', '==', user.uid)
      );

      unsubscribeFirestore = onSnapshot(
        q,
        (querySnapshot) => {
          firestorePosts = querySnapshot.docs.map((docSnap) => ({
            id: docSnap.id,
            ...docSnap.data(),
            createdAt: docSnap.data().createdAt?.toDate ? docSnap.data().createdAt.toDate() : new Date(),
            scheduledDate: docSnap.data().scheduledDate?.toDate ? docSnap.data().scheduledDate.toDate() : null,
            publishedAt: docSnap.data().publishedAt?.toDate ? docSnap.data().publishedAt.toDate() : null,
          })) as Post[];
          emitCombined();
        },
        (error) => {
          console.warn('Firestore all-posts snapshot error:', error.message);
        }
      );
    } catch (err) {
      console.warn('Firestore onSnapshot all posts error:', err);
    }
  }

  return () => {
    window.removeEventListener('brandpilot_posts_updated', handleCustomEvent);
    window.removeEventListener('storage', handleCustomEvent);
    if (unsubscribeFirestore) {
      unsubscribeFirestore();
    }
  };
};

// ==========================================
// Per-User Connected Social Channels (Firestore)
// ==========================================

export interface ConnectedChannelRecord {
  platform: 'linkedin' | 'instagram' | 'x' | 'youtube' | 'pinterest' | 'reddit';
  handle: string;
  displayName: string;
  accountEmail?: string;
  profileUrl?: string;
  avatarUrl?: string;
  authMethod: 'oauth' | 'api_token' | 'account_login';
  isConnected: boolean;
  isVerified: boolean;
  isLiveApiConnected: boolean;
  ownerUID: string;
  verifiedAt?: string;
  updatedAt?: Date;
}

export const saveConnectedChannelToFirestore = async (
  channel: Omit<ConnectedChannelRecord, 'ownerUID' | 'updatedAt'>
): Promise<boolean> => {
  const user = auth.currentUser;
  if (!user) return false;

  const docPath = `users/${user.uid}/channels/${channel.platform}`;
  try {
    const payload: Record<string, unknown> = {
      platform: channel.platform,
      handle: channel.handle.trim().slice(0, 120),
      displayName: channel.displayName.trim().slice(0, 120),
      authMethod: channel.authMethod,
      isConnected: Boolean(channel.isConnected),
      isVerified: Boolean(channel.isVerified),
      isLiveApiConnected: Boolean(channel.isLiveApiConnected),
      ownerUID: user.uid,
      updatedAt: Timestamp.now(),
    };
    if (channel.accountEmail) payload.accountEmail = channel.accountEmail.trim().slice(0, 160);
    if (channel.profileUrl) payload.profileUrl = channel.profileUrl.trim().slice(0, 300);
    if (channel.avatarUrl) payload.avatarUrl = channel.avatarUrl.trim().slice(0, 400);
    if (channel.verifiedAt) payload.verifiedAt = channel.verifiedAt.slice(0, 64);

    await setDoc(doc(db, 'users', user.uid, 'channels', channel.platform), payload, { merge: true });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
};

export const disconnectChannelInFirestore = async (
  platform: 'linkedin' | 'instagram' | 'x' | 'youtube' | 'pinterest' | 'reddit'
): Promise<void> => {
  const user = auth.currentUser;
  if (!user) return;
  const docPath = `users/${user.uid}/channels/${platform}`;
  try {
    await deleteDoc(doc(db, 'users', user.uid, 'channels', platform));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
};

export const subscribeToUserChannels = (
  callback: (channels: ConnectedChannelRecord[]) => void
): (() => void) => {
  const user = auth.currentUser;
  if (!user) return () => {};

  const collectionPath = `users/${user.uid}/channels`;
  return onSnapshot(
    collection(db, 'users', user.uid, 'channels'),
    (snapshot) => {
      const items = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          ...data,
          updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : new Date(),
        } as ConnectedChannelRecord;
      });
      callback(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, collectionPath);
    }
  );
};

// ==========================================
// Publishing Engine Client API Integrations
// ==========================================

export interface PublishExecutionResult {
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
}

export const publishPostNow = async (post: Post): Promise<PublishExecutionResult> => {
  if (post.id) {
    await updatePostStatus(post.id, 'publishing');
  }

  try {
    const response = await fetch('/api/publish/now', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(post),
    });

    const result: PublishExecutionResult = await response.json();

    if (post.id) {
      if (result.success) {
        await updatePostStatus(post.id, 'published', {
          publishedAt: new Date(result.timestamp || Date.now()),
          publishedUrl: result.publishedUrl,
          platformPostId: result.platformPostId,
          errorMessage: undefined,
        });
      } else {
        await updatePostStatus(post.id, 'failed', {
          errorMessage: result.error || 'Publishing failed',
        });
      }
    }

    return result;
  } catch (error: unknown) {
    const err = error as Error;
    if (post.id) {
      await updatePostStatus(post.id, 'failed', {
        errorMessage: err.message || 'Network request to publishing service failed',
      });
    }
    return {
      success: false,
      platform: post.platform,
      error: err.message || 'Failed to dispatch post',
      timestamp: new Date().toISOString(),
    };
  }
};

export const syncScheduledPostsToServer = async (posts?: Post[]) => {
  try {
    const list = posts || getLocalPosts().filter((p) => p.status === 'scheduled');
    const response = await fetch('/api/publish/sync-posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ posts: list }),
    });
    return await response.json();
  } catch (error) {
    console.warn('Failed to sync scheduled posts with server scheduler:', error);
    return { success: false };
  }
};

export const triggerSchedulerRun = async () => {
  const response = await fetch('/api/publish/run-scheduled', { method: 'POST' });
  return await response.json();
};

export const getPublishingStatus = async () => {
  const response = await fetch('/api/publish/status');
  return await response.json();
};

export const getLinkedInCredentials = async () => {
  const response = await fetch('/api/publish/credentials?platform=linkedin');
  return await response.json();
};

export const getPlatformCredentials = async (platform: string) => {
  const response = await fetch(`/api/publish/credentials?platform=${encodeURIComponent(platform)}`);
  return await response.json();
};

export const savePlatformCredentials = async (
  platform: string,
  data: {
    accessToken?: string;
    authorUrn?: string;
    isSandboxMode?: boolean;
  }
) => {
  const response = await fetch('/api/publish/credentials', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ platform, ...data }),
  });
  return await response.json();
};

export const testPlatformConnection = async (
  platform: string,
  data?: {
    accessToken?: string;
    authorUrn?: string;
    isSandboxMode?: boolean;
  }
) => {
  const response = await fetch('/api/publish/test-connection', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ platform, ...data }),
  });
  return await response.json();
};

export const authenticatePlatformAccount = async (payload: {
  platform: string;
  handle: string;
  displayName: string;
  accountEmail?: string;
  profileUrl?: string;
  authMethod?: 'oauth' | 'api_token' | 'account_login';
  accessToken?: string;
  authorUrn?: string;
}) => {
  const response = await fetch('/api/publish/authenticate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return await response.json();
};

export const disconnectPlatformAccount = async (platform: string) => {
  const response = await fetch('/api/publish/disconnect', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ platform }),
  });
  return await response.json();
};

export const fetchPlatformOAuthUrl = async (platform: string) => {
  const response = await fetch(`/api/oauth/${encodeURIComponent(platform)}/url`);
  return await response.json();
};

export const getQueueSlots = async () => {
  try {
    const res = await fetch('/api/publish/queue-slots');
    return await res.json();
  } catch {
    return { slots: [] };
  }
};

export const saveQueueSlots = async (slots: unknown[]) => {
  const res = await fetch('/api/publish/queue-slots', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ slots }),
  });
  return await res.json();
};

export const getNextAvailableSlot = async (): Promise<{ nextSlotTime: string; formatted: string }> => {
  try {
    const res = await fetch('/api/publish/next-slot');
    return await res.json();
  } catch {
    const fallback = new Date(Date.now() + 3600000);
    return {
      nextSlotTime: fallback.toISOString(),
      formatted: 'In 1 hour',
    };
  }
};

export const saveLinkedInCredentials = async (data: {
  accessToken?: string;
  authorUrn?: string;
  isSandboxMode?: boolean;
}) => {
  return savePlatformCredentials('linkedin', data);
};

export const testLinkedInConnection = async (data: {
  accessToken?: string;
  authorUrn?: string;
  isSandboxMode?: boolean;
}) => {
  return testPlatformConnection('linkedin', data);
};

// ==========================================
// EVERGREEN CONTENT RECYCLING & AUTO-QUEUE
// ==========================================

export interface EvergreenItem {
  id: string;
  title: string;
  content: string;
  platform: 'linkedin' | 'youtube' | 'instagram' | 'x' | 'pinterest' | 'reddit';
  targetPlatforms: ('linkedin' | 'youtube' | 'instagram' | 'x' | 'pinterest' | 'reddit')[];
  recycleDays: 30 | 60 | 90 | number;
  status: 'active' | 'paused' | 'recycled';
  viralityScore: number;
  views: number;
  likes: number;
  reposts: number;
  comments: number;
  originalPublishedDate: string; // ISO string
  lastRecycledDate?: string | null;
  nextScheduledDate: string; // ISO string
  autoPilot: boolean;
  preferredStrategy: 'ai_hook_remix' | 'contrarian' | 'story' | 'step_by_step' | 'direct_repost';
  tags: string[];
}

const LOCAL_STORAGE_EVERGREEN_KEY = 'brandpilot_evergreen_queue';

const DEFAULT_EVERGREEN_ITEMS: EvergreenItem[] = [
  {
    id: 'eg_linkedin_viral_1',
    title: 'The 4-Hour Content OS for Founders',
    content: `Most B2B companies treat LinkedIn like a corporate PR bulletin board.\n\nThe top 1% treat it like a media engine.\n\nHere is the exact 4-step framework we used to scale inbound organic pipeline by 340% without hiring a full agency:\n\n1. Capture Voice Memos (15 min/week)\n2. AI Hook Multiplier (Transform 1 insight into 4 angles)\n3. Visual Carousel Breakdown (Save-oriented assets)\n4. Automated Queue Recycling every 45-60 days.\n\nWhich of these 4 pillars is your team currently underutilizing?`,
    platform: 'linkedin',
    targetPlatforms: ['linkedin', 'x', 'instagram'],
    recycleDays: 45,
    status: 'active',
    viralityScore: 95,
    views: 84200,
    likes: 1840,
    reposts: 290,
    comments: 420,
    originalPublishedDate: new Date(Date.now() - 48 * 24 * 60 * 60 * 1000).toISOString(),
    lastRecycledDate: null,
    nextScheduledDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
    autoPilot: true,
    preferredStrategy: 'ai_hook_remix',
    tags: ['B2B', 'Growth', 'ContentStrategy'],
  },
  {
    id: 'eg_x_viral_2',
    title: 'Stop Building SaaS Features Nobody Wants',
    content: `Stop spending 6 months coding in a dark room before talking to a single customer.\n\nInstead, run this 7-day pre-sale loop:\n\nDay 1: Write a high-friction problem statement on X\nDay 2: Create a 3-slide visual solution\nDay 3: Launch a pre-order link with Stripe\nDay 4-7: Talk to the first 10 buyers\n\nValidation > Speculation. Always.`,
    platform: 'x',
    targetPlatforms: ['x', 'linkedin'],
    recycleDays: 30,
    status: 'active',
    viralityScore: 98,
    views: 198000,
    likes: 4210,
    reposts: 920,
    comments: 310,
    originalPublishedDate: new Date(Date.now() - 33 * 24 * 60 * 60 * 1000).toISOString(),
    lastRecycledDate: null,
    nextScheduledDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString(),
    autoPilot: false,
    preferredStrategy: 'contrarian',
    tags: ['Founders', 'SaaS', 'Validation'],
  },
  {
    id: 'eg_ig_viral_3',
    title: '3 Content Formats That Drive 80% of Saves',
    content: `If your Instagram reach feels flat, you are probably posting entertainment instead of utility.\n\n3 formats that algorithms reward with massive saves:\n\n1. The 1-page Cheat Sheet (High pixel density)\n2. The 'Before vs After' teardown\n3. The Curated Tool Stack (Save for later)\n\nDrop a ❤️ if you want the Notion template for these 3 formats.`,
    platform: 'instagram',
    targetPlatforms: ['instagram', 'pinterest'],
    recycleDays: 60,
    status: 'active',
    viralityScore: 89,
    views: 62500,
    likes: 3120,
    reposts: 140,
    comments: 260,
    originalPublishedDate: new Date(Date.now() - 64 * 24 * 60 * 60 * 1000).toISOString(),
    lastRecycledDate: null,
    nextScheduledDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    autoPilot: true,
    preferredStrategy: 'step_by_step',
    tags: ['InstagramTips', 'Growth', 'Carousels'],
  },
  {
    id: 'eg_yt_viral_4',
    title: 'Why 95% of AI Content Gets Zero Reach',
    content: `The reason 95% of creators fail with AI is that they use AI for thinking instead of leverage.\n\nYour audience doesn't want ChatGPT-generated corporate fluff. They want your real scar tissue and battle-tested insights, formatted at 10x speed.\n\nIn this breakdown, I show the exact prompt framework that protects human authenticity:`,
    platform: 'youtube',
    targetPlatforms: ['youtube', 'linkedin', 'x'],
    recycleDays: 90,
    status: 'active',
    viralityScore: 92,
    views: 114000,
    likes: 4300,
    reposts: 480,
    comments: 540,
    originalPublishedDate: new Date(Date.now() - 92 * 24 * 60 * 60 * 1000).toISOString(),
    lastRecycledDate: null,
    nextScheduledDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
    autoPilot: false,
    preferredStrategy: 'story',
    tags: ['AIStrategy', 'CreatorEconomy', 'YouTube'],
  },
];

const DEMO_EVERGREEN_IDS = new Set(DEFAULT_EVERGREEN_ITEMS.map((item) => item.id));

export const setDemoContentEnabled = (enabled: boolean): boolean => {
  localStorage.setItem(LOCAL_STORAGE_DEMO_CONTENT_KEY, String(enabled));

  // Update local posts store without losing user-created posts
  const currentPosts = getLocalPosts().filter((p) => !p.id || !DEMO_POST_IDS.has(p.id));
  const nextPosts = enabled ? [...DEFAULT_BRANDPILOT_POSTS, ...currentPosts] : currentPosts;
  saveLocalPosts(nextPosts);

  // Update evergreen queue store without losing user-created evergreen items
  let currentEvergreen: EvergreenItem[] = [];
  try {
    const rawEg = localStorage.getItem(LOCAL_STORAGE_EVERGREEN_KEY);
    if (rawEg) {
      const parsed = JSON.parse(rawEg);
      if (Array.isArray(parsed)) {
        currentEvergreen = parsed.filter((i: EvergreenItem) => !DEMO_EVERGREEN_IDS.has(i.id));
      }
    }
  } catch {
    currentEvergreen = [];
  }
  const nextEvergreen = enabled
    ? [...DEFAULT_EVERGREEN_ITEMS, ...currentEvergreen]
    : currentEvergreen;
  localStorage.setItem(LOCAL_STORAGE_EVERGREEN_KEY, JSON.stringify(nextEvergreen));
  window.dispatchEvent(new Event('brandpilot_evergreen_updated'));
  window.dispatchEvent(new Event('brandpilot_demo_content_updated'));

  return enabled;
};

export const getEvergreenItems = async (): Promise<EvergreenItem[]> => {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_EVERGREEN_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Failed to parse evergreen queue from localStorage:', err);
  }

  if (!isDemoContentEnabled()) {
    return [];
  }

  // Initialize with rich defaults when demo content is enabled
  try {
    localStorage.setItem(LOCAL_STORAGE_EVERGREEN_KEY, JSON.stringify(DEFAULT_EVERGREEN_ITEMS));
  } catch (err) {
    void err;
  }
  return DEFAULT_EVERGREEN_ITEMS;
};

export const saveEvergreenItem = async (item: EvergreenItem): Promise<void> => {
  const current = await getEvergreenItems();
  const index = current.findIndex((i) => i.id === item.id);
  if (index >= 0) {
    current[index] = item;
  } else {
    current.unshift(item);
  }
  localStorage.setItem(LOCAL_STORAGE_EVERGREEN_KEY, JSON.stringify(current));
  window.dispatchEvent(new Event('brandpilot_evergreen_updated'));
};

export const deleteEvergreenItem = async (id: string): Promise<void> => {
  const current = await getEvergreenItems();
  const updated = current.filter((i) => i.id !== id);
  localStorage.setItem(LOCAL_STORAGE_EVERGREEN_KEY, JSON.stringify(updated));
  window.dispatchEvent(new Event('brandpilot_evergreen_updated'));
};

export const toggleEvergreenItemStatus = async (id: string): Promise<void> => {
  const current = await getEvergreenItems();
  const item = current.find((i) => i.id === id);
  if (item) {
    item.status = item.status === 'active' ? 'paused' : 'active';
    localStorage.setItem(LOCAL_STORAGE_EVERGREEN_KEY, JSON.stringify(current));
    window.dispatchEvent(new Event('brandpilot_evergreen_updated'));
  }
};

export const recycleEvergreenItemNow = async (
  itemId: string,
  remixedPost: {
    title: string;
    content: string;
    platform: 'linkedin' | 'youtube' | 'instagram' | 'x' | 'pinterest' | 'reddit';
    scheduledDate?: Date;
    tags?: string[];
  }
): Promise<Post> => {
  const current = await getEvergreenItems();
  const item = current.find((i) => i.id === itemId);
  
  const targetDate = remixedPost.scheduledDate || new Date(Date.now() + 2 * 60 * 60 * 1000); // 2 hours ahead

  // Schedule the post into the unified calendar & queue
  const scheduled = await savePost({
    title: remixedPost.title,
    content: remixedPost.content,
    platform: remixedPost.platform,
    status: 'scheduled',
    scheduledDate: targetDate,
    tags: remixedPost.tags || item?.tags || ['Evergreen', 'Remix'],
    isEvergreen: true,
    evergreenDays: item?.recycleDays || 60,
    viralityScore: item?.viralityScore || 90,
  });

  // Update item recycle metadata and set next schedule date
  if (item) {
    item.lastRecycledDate = new Date().toISOString();
    const daysAhead = item.recycleDays || 60;
    item.nextScheduledDate = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();
    item.views = Math.round(item.views * 1.15); // simulate growth
    item.likes = Math.round(item.likes * 1.12);
    localStorage.setItem(LOCAL_STORAGE_EVERGREEN_KEY, JSON.stringify(current));
    window.dispatchEvent(new Event('brandpilot_evergreen_updated'));
  }

  return scheduled;
};


