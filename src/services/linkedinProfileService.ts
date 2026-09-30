import { LinkedInProfile } from '@/types/linkedin';

const PROFILES_STORAGE_KEY = 'brandpilot_linkedin_profiles';
const ACTIVE_PROFILE_KEY = 'brandpilot_linkedin_active_profile';

export const defaultProfiles: LinkedInProfile[] = [
  {
    id: 'profile_personal_1',
    name: 'Alex Vance',
    headline: 'Founder & Head of Growth @ BrandPilot | Ex-Stripe | Scaling B2B SaaS to $10M ARR',
    handle: 'https://linkedin.com/in/alexvance-growth',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=250&auto=format&fit=crop&q=80',
    isCompanyPage: false,
    followerCount: '24,850 followers',
    location: 'San Francisco Bay Area',
    aboutBio: 'Helping founders and B2B marketers build organic audience pipelines on LinkedIn. Obsessed with high-converting hooks, distribution loops, and building in public.',
    personaVoice: 'Direct, actionable, data-driven founder perspective. Uses concise short sentences, bulleted takeaways, and relatable founder lessons.',
    tone: 'Thought Leader',
    isConnected: true,
    lastSynced: 'Just now',
  },
  {
    id: 'profile_company_1',
    name: 'BrandPilot AI',
    companyName: 'BrandPilot Inc.',
    headline: 'The AI-Powered Content Operating System for Modern Creators & Marketing Teams',
    handle: 'https://linkedin.com/company/brandpilot-ai',
    avatarUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=250&auto=format&fit=crop&q=80',
    isCompanyPage: true,
    followerCount: '12,400 followers',
    location: 'San Francisco, CA',
    aboutBio: 'Official updates, industry playbooks, product releases, and AI content marketing strategies from the BrandPilot team.',
    personaVoice: 'Authoritative, innovative, friendly company voice showcasing case studies, product breakthroughs, and creator success stories.',
    tone: 'Direct & Data-Driven',
    isConnected: true,
    lastSynced: 'Today at 9:00 AM',
  }
];

export const getConnectedProfiles = (): LinkedInProfile[] => {
  try {
    const saved = localStorage.getItem(PROFILES_STORAGE_KEY);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (e) {
    console.error('Failed to load profiles:', e);
  }
  localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(defaultProfiles));
  return defaultProfiles;
};

export const saveProfiles = (profiles: LinkedInProfile[]) => {
  localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(profiles));
  window.dispatchEvent(new Event('brandpilot_profiles_updated'));
};

export const getActiveProfile = (): LinkedInProfile => {
  const profiles = getConnectedProfiles();
  const activeId = localStorage.getItem(ACTIVE_PROFILE_KEY);
  if (activeId) {
    const found = profiles.find(p => p.id === activeId);
    if (found) return found;
  }
  return profiles[0] || defaultProfiles[0];
};

export const setActiveProfile = (profileId: string) => {
  localStorage.setItem(ACTIVE_PROFILE_KEY, profileId);
  window.dispatchEvent(new Event('brandpilot_profiles_updated'));
};

export const addOrUpdateProfile = (profile: LinkedInProfile) => {
  const profiles = getConnectedProfiles();
  const index = profiles.findIndex(p => p.id === profile.id);
  if (index >= 0) {
    profiles[index] = profile;
  } else {
    profiles.push(profile);
  }
  saveProfiles(profiles);
  setActiveProfile(profile.id);
};

export const deleteProfile = (profileId: string) => {
  const profiles = getConnectedProfiles().filter(p => p.id !== profileId);
  saveProfiles(profiles);
  if (profiles.length > 0) {
    setActiveProfile(profiles[0].id);
  }
};
