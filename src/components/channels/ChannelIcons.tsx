import type { FC } from "react";

interface IconProps {
  className?: string;
  size?: number;
}

export const FacebookIcon: FC<IconProps> = ({ className = "w-5 h-5", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} fill="none">
    <rect width="24" height="24" rx="5" fill="#1877F2" />
    <path
      d="M16.5 12.06h-2.73v7.94h-3.28v-7.94H8.75V9.28h1.74V7.47c0-2.39 1.43-3.72 3.58-3.72 1.03 0 2.11.18 2.11.18v2.33h-1.19c-1.18 0-1.55.73-1.55 1.49v1.53h2.62l-.42 2.78z"
      fill="#FFFFFF"
    />
  </svg>
);

export const LinkedInIcon: FC<IconProps> = ({ className = "w-5 h-5", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} fill="none">
    <rect width="24" height="24" rx="5" fill="#0A66C2" />
    <path
      d="M7.4 9.1h2.7v8.5H7.4V9.1zM8.75 4.8c.87 0 1.57.7 1.57 1.57 0 .87-.7 1.57-1.57 1.57-.87 0-1.57-.7-1.57-1.57 0-.87.7-1.57 1.57-1.57zM11.9 9.1h2.58v1.17h.04c.36-.68 1.24-1.4 2.55-1.4 2.73 0 3.23 1.8 3.23 4.14v4.59h-2.7v-4.07c0-.97-.02-2.22-1.35-2.22-1.35 0-1.56 1.06-1.56 2.15v4.14H11.9V9.1z"
      fill="#FFFFFF"
    />
  </svg>
);

export const TikTokIcon: FC<IconProps> = ({ className = "w-5 h-5", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} fill="none">
    <rect width="24" height="24" rx="5" fill="#000000" />
    <path
      d="M16.6 8.2c-.85-.56-1.43-1.46-1.57-2.5h-2.31v10.37c0 1.57-1.28 2.85-2.86 2.85-1.57 0-2.85-1.28-2.85-2.85 0-1.57 1.28-2.85 2.85-2.85.3 0 .59.05.86.14V10.9a5.17 5.17 0 0 0-.86-.07c-2.85 0-5.16 2.31-5.16 5.17 0 2.85 2.31 5.16 5.16 5.16 2.85 0 5.17-2.31 5.17-5.16V10.6c1.1.79 2.45 1.26 3.91 1.26V9.54c-.87 0-1.7-.45-2.49-1.34z"
      fill="#25F4EE"
    />
    <path
      d="M17.1 7.7c-.85-.56-1.43-1.46-1.57-2.5h-1.31v10.37c0 1.57-1.28 2.85-2.86 2.85-1.57 0-2.85-1.28-2.85-2.85 0-1.57 1.28-2.85 2.85-2.85.3 0 .59.05.86.14V10.4a5.17 5.17 0 0 0-.86-.07c-2.85 0-5.16 2.31-5.16 5.17 0 2.85 2.31 5.16 5.16 5.16 2.85 0 5.17-2.31 5.17-5.16V10.1c1.1.79 2.45 1.26 3.91 1.26V8.94c-.66 0-1.29-.44-1.99-1.24z"
      fill="#FE2C55"
    />
    <path
      d="M16.8 7.9c-.85-.56-1.43-1.46-1.57-2.5h-1.81v10.37c0 1.57-1.28 2.85-2.86 2.85-1.57 0-2.85-1.28-2.85-2.85 0-1.57 1.28-2.85 2.85-2.85.3 0 .59.05.86.14V10.65a5.17 5.17 0 0 0-.86-.07c-2.85 0-5.16 2.31-5.16 5.17 0 2.85 2.31 5.16 5.16 5.16 2.85 0 5.17-2.31 5.17-5.16V10.35c1.1.79 2.45 1.26 3.91 1.26V9.24c-.75 0-1.48-.44-2.19-1.34z"
      fill="#FFFFFF"
    />
  </svg>
);

export const RedditIcon: FC<IconProps> = ({ className = "w-5 h-5", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} fill="none">
    <circle cx="12" cy="12" r="10.5" fill="#FF4500" />
    <path
      d="M17.8 11.2c-.3-.2-.7-.3-1.1-.2-.8-.7-1.9-1.2-3.1-1.3l.5-2.5 1.7.4c.1.5.5.9 1 .9.6 0 1-.5 1-1s-.5-1-1-1c-.5 0-.9.3-1 .8l-2-.4c-.2 0-.3.1-.4.3l-.6 2.8c-1.3.1-2.4.6-3.2 1.3-.4-.1-.8 0-1.1.2-.6.5-.7 1.4-.2 2 .1.1.2.2.3.3-.1.4-.1.8-.1 1.2 0 2.3 2.2 4.1 4.9 4.1s4.9-1.8 4.9-4.1c0-.4 0-.8-.1-1.2.2-.2.4-.5.5-.8.3-.7.1-1.5-.5-1.9zm-8.1 2.3c-.6 0-1-.4-1-1s.4-1 1-1 1 .4 1 1-.5 1-1 1zm4.6 2.8c-.7.7-2 .7-2.7 0-.1-.1-.1-.3 0-.4.1-.1.3-.1.4 0 .5.5 1.4.5 1.9 0 .1-.1.3-.1.4 0 .1.1.1.3 0 .4zm-.2-1.8c-.6 0-1-.4-1-1s.4-1 1-1 1 .4 1 1-.4 1-1 1z"
      fill="#FFFFFF"
    />
  </svg>
);

export const SlackIcon: FC<IconProps> = ({ className = "w-5 h-5", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} fill="none">
    <rect width="24" height="24" rx="5" fill="#1E1E24" />
    <g transform="translate(4, 4) scale(0.66)">
      <path d="M6 15a2.5 2.5 0 0 1-2.5-2.5A2.5 2.5 0 0 1 6 10h2.5v2.5A2.5 2.5 0 0 1 6 15z" fill="#E01E5A" />
      <path d="M7 6a2.5 2.5 0 0 1 2.5-2.5A2.5 2.5 0 0 1 12 6v6.5H9.5A2.5 2.5 0 0 1 7 6z" fill="#E01E5A" />
      <path d="M9 6a2.5 2.5 0 0 1 2.5-2.5A2.5 2.5 0 0 1 14 6v2.5H11.5A2.5 2.5 0 0 1 9 6z" fill="#36C5F0" />
      <path d="M18 7a2.5 2.5 0 0 1 2.5 2.5A2.5 2.5 0 0 1 18 12h-6.5V9.5A2.5 2.5 0 0 1 18 7z" fill="#36C5F0" />
      <path d="M18 15a2.5 2.5 0 0 1 2.5 2.5A2.5 2.5 0 0 1 18 20h-2.5v-2.5A2.5 2.5 0 0 1 18 15z" fill="#2EB67D" />
      <path d="M17 18a2.5 2.5 0 0 1-2.5 2.5A2.5 2.5 0 0 1 12 18v-6.5h2.5A2.5 2.5 0 0 1 17 18z" fill="#2EB67D" />
      <path d="M15 18a2.5 2.5 0 0 1-2.5 2.5A2.5 2.5 0 0 1 10 18v-2.5h2.5A2.5 2.5 0 0 1 15 18z" fill="#ECB22E" />
      <path d="M6 17a2.5 2.5 0 0 1-2.5-2.5A2.5 2.5 0 0 1 6 12h6.5v2.5A2.5 2.5 0 0 1 6 17z" fill="#ECB22E" />
    </g>
  </svg>
);

export const MastodonIcon: FC<IconProps> = ({ className = "w-5 h-5", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} fill="none">
    <rect width="24" height="24" rx="5" fill="#6364FF" />
    <path
      d="M18.8 11.2c-.2-2.1-1.6-3.7-3.4-4-2.1-.3-4.7-.3-6.8 0-2 .3-3.3 2-3.4 4.1-.2 1.6-.2 3.8.3 5.4.5 1.6 1.9 2.5 3.7 2.6 1.4.1 2.8-.2 4.1-.7l-.1-1.3c-1.1.4-2.2.6-3.4.5-1.2 0-2.2-.4-2.5-1.5h6.6c1.6 0 3.3-.4 4.2-1.8.7-1 .8-2.2.7-3.3zm-6.8 1.9v-3.7c0-.8.4-1.3 1.2-1.3.8 0 1.2.5 1.2 1.3v3.7h-2.4zm-3.4 0v-3.7c0-.8.4-1.3 1.2-1.3.8 0 1.2.5 1.2 1.3v3.7H8.6z"
      fill="#FFFFFF"
    />
  </svg>
);

export const SkoolIcon: FC<IconProps> = ({ className = "w-5 h-5", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} fill="none">
    <rect width="24" height="24" rx="5" fill="#111827" />
    <text x="4.5" y="16.5" fill="#FFFFFF" fontFamily="sans-serif" fontWeight="900" fontSize="11" letterSpacing="-0.5">
      sk
    </text>
    <circle cx="18" cy="8" r="2.2" fill="#3B82F6" />
  </svg>
);

export const VkIcon: FC<IconProps> = ({ className = "w-5 h-5", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} fill="none">
    <rect width="24" height="24" rx="5" fill="#0077FF" />
    <path
      d="M17.4 13.8c.8.8 1.8 1.8 2.1 2.5.3.6.1 1-.5 1h-2.3c-.6 0-1-.3-1.4-.7-.4-.4-.8-.9-1.2-1.4-.3-.3-.6-.5-.9-.5-.4 0-.6.3-.6.9v1.2c0 .3-.1.5-.6.5-2.2 0-4.3-1.3-5.8-3.5-1.8-2.6-2.5-5.1-2.5-5.5 0-.2.1-.4.4-.4h2.4c.3 0 .5.1.6.4.6 1.8 1.6 3.4 2.4 4.4.2.3.4.4.6.4.1 0 .2-.1.3-.3.2-.6.2-1.6.2-2.3V9.2c0-.5-.2-.7-.7-.8-.2 0-.2-.1-.1-.3.3-.4.8-.6 1.4-.6h1.2c.4 0 .5.2.5.7v3.2c0 .3.1.5.3.5.1 0 .2-.1.4-.3.9-1.1 1.7-2.8 2.1-4.2.1-.3.3-.5.6-.5h2.4c.4 0 .5.2.4.5-.3 1.3-1.5 3.3-2.4 4.5-.3.4-.3.6 0 1z"
      fill="#FFFFFF"
    />
  </svg>
);

export const NostrIcon: FC<IconProps> = ({ className = "w-5 h-5", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} fill="none">
    <rect width="24" height="24" rx="5" fill="#8E33FF" />
    <path
      d="M17.5 7.2c-.4-.5-1.1-.7-1.8-.7-.9 0-1.7.4-2.2 1.1l-1.5 2.1c-.3.4-.8.6-1.3.6h-.8c-.7 0-1.3.4-1.6 1.1l-1.6 3.7c-.2.5-.1 1.1.2 1.5.4.4.9.6 1.5.6h5.8c.8 0 1.5-.4 1.9-1.1l1.8-3.6c.3-.6.2-1.3-.2-1.8l-1.3-1.5 1.5-1.2c.3-.3.4-.7.4-1.1 0-.3-.1-.6-.3-.8z"
      fill="#FFFFFF"
    />
  </svg>
);

export const MediumIcon: FC<IconProps> = ({ className = "w-5 h-5", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} fill="none">
    <rect width="24" height="24" rx="5" fill="#000000" />
    <circle cx="8" cy="12" r="4.2" fill="#FFFFFF" />
    <ellipse cx="14.8" cy="12" rx="2.1" ry="4" fill="#FFFFFF" />
    <ellipse cx="18.8" cy="12" rx=".85" ry="3.6" fill="#FFFFFF" />
  </svg>
);

export const InstagramIcon: FC<IconProps> = ({ className = "w-5 h-5", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} fill="none">
    <defs>
      <linearGradient id="ig-grad" x1="0%" y1="100%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#f09433" />
        <stop offset="25%" stopColor="#e6683c" />
        <stop offset="50%" stopColor="#dc2743" />
        <stop offset="75%" stopColor="#cc2366" />
        <stop offset="100%" stopColor="#bc1888" />
      </linearGradient>
    </defs>
    <rect width="24" height="24" rx="5" fill="url(#ig-grad)" />
    <rect x="5.5" y="5.5" width="13" height="13" rx="3.5" stroke="#FFFFFF" strokeWidth="1.8" />
    <circle cx="12" cy="12" r="3.2" stroke="#FFFFFF" strokeWidth="1.8" />
    <circle cx="15.8" cy="8.2" r="0.9" fill="#FFFFFF" />
  </svg>
);

export const BlueskyIcon: FC<IconProps> = ({ className = "w-5 h-5", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} fill="none">
    <rect width="24" height="24" rx="5" fill="#0285FF" />
    <path
      d="M12 11.2c1.2-2.3 3.5-4.7 6-5.2 2.2-.4 3.1 1 2.3 3.1-.9 2.4-3.1 3.5-5.2 3.4 2.7.5 5.2 2.1 4.3 4.8-.8 2.3-3.4 1.8-5-0.1-1.3-1.6-2.1-3.6-2.4-4.8-.3 1.2-1.1 3.2-2.4 4.8-1.6 1.9-4.2 2.4-5 0.1-.9-2.7 1.6-4.3 4.3-4.8-2.1.1-4.3-1-5.2-3.4-.8-2.1.1-3.5 2.3-3.1 2.5.5 4.8 2.9 6 5.2z"
      fill="#FFFFFF"
    />
  </svg>
);

export const YouTubeIcon: FC<IconProps> = ({ className = "w-5 h-5", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} fill="none">
    <rect width="24" height="24" rx="5" fill="#FF0000" />
    <path d="M10 8.5v7l6-3.5-6-3.5z" fill="#FFFFFF" />
  </svg>
);

export const TelegramIcon: FC<IconProps> = ({ className = "w-5 h-5", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} fill="none">
    <circle cx="12" cy="12" r="10.5" fill="#24A1DE" />
    <path
      d="M6.8 11.8l9.7-4.1c.5-.2 1 .1.9.7l-1.6 8.5c-.1.6-.6.8-1 .5l-2.7-2.1-1.3 1.3c-.2.2-.4.3-.7.3l.2-2.8 5-4.6c.2-.2 0-.3-.3-.1l-6.3 4-2.6-.9c-.6-.2-.6-.6.1-.8z"
      fill="#FFFFFF"
    />
  </svg>
);

export const PinterestIcon: FC<IconProps> = ({ className = "w-5 h-5", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} fill="none">
    <circle cx="12" cy="12" r="10.5" fill="#BD081C" />
    <path
      d="M12 4.5c-4.1 0-7.5 3-7.5 7.2 0 2.7 1.5 4.8 3.8 5.6-.1-.6-.2-1.5 0-2.2l1-4.2s-.3-.5-.3-1.3c0-1.2.7-2.1 1.6-2.1.8 0 1.1.6 1.1 1.2 0 .8-.5 1.9-.7 2.9-.2.9.4 1.6 1.3 1.6 1.6 0 2.8-1.7 2.8-4.1 0-2.1-1.5-3.7-3.7-3.7-2.6 0-4.1 1.9-4.1 3.9 0 .8.3 1.6.7 2 .1.1.1.2 0 .3l-.3 1.1c0 .2-.2.2-.3.1-1.1-.5-1.8-2-1.8-3.3 0-2.7 1.9-5.1 5.6-5.1 2.9 0 5.2 2.1 5.2 4.8 0 2.9-1.8 5.2-4.4 5.2-.9 0-1.7-.4-1.9-1l-.5 2c-.2.7-.7 1.6-1 2.2.9.3 1.8.4 2.8.4 4.1 0 7.5-3.4 7.5-7.5 0-4.2-3.4-7.2-7.5-7.2z"
      fill="#FFFFFF"
    />
  </svg>
);

export const WhopIcon: FC<IconProps> = ({ className = "w-5 h-5", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} fill="none">
    <rect width="24" height="24" rx="5" fill="#FF6243" />
    <path
      d="M6.2 14.5l3.2-6.5h2.8l-2.4 6.5h-3.6zm5.8 0l3.2-6.5h2.8l-2.4 6.5H12z"
      fill="#FFFFFF"
    />
  </svg>
);

export const KickIcon: FC<IconProps> = ({ className = "w-5 h-5", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} fill="none">
    <rect width="24" height="24" rx="5" fill="#000000" />
    <path
      d="M7 6h3v4.2l3.4-4.2h3.8l-4.5 5.5 4.8 6.5h-3.9L10 13.5V18H7V6z"
      fill="#53FC18"
    />
  </svg>
);

export const LemmyIcon: FC<IconProps> = ({ className = "w-5 h-5", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} fill="none">
    <rect width="24" height="24" rx="5" fill="#2E3440" />
    <circle cx="12" cy="12" r="7.5" fill="#ECEFF4" />
    <circle cx="9.5" cy="11.5" r="1.3" fill="#2E3440" />
    <circle cx="14.5" cy="11.5" r="1.3" fill="#2E3440" />
    <path d="M10 14.5c.6.8 1.4 1.2 2 1.2s1.4-.4 2-1.2" stroke="#2E3440" strokeWidth="1.2" strokeLinecap="round" />
    <circle cx="7" cy="8.5" r="1.2" fill="#D8DEE9" />
    <circle cx="17" cy="8.5" r="1.2" fill="#D8DEE9" />
  </svg>
);

export const ListmonkIcon: FC<IconProps> = ({ className = "w-5 h-5", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} fill="none">
    <circle cx="12" cy="12" r="10.5" fill="#0066CC" />
    <circle cx="12" cy="12" r="5.5" stroke="#FFFFFF" strokeWidth="2" />
    <circle cx="12" cy="12" r="2.2" fill="#FFFFFF" />
  </svg>
);

export const HashnodeIcon: FC<IconProps> = ({ className = "w-5 h-5", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} fill="none">
    <rect width="24" height="24" rx="5" fill="#2962FF" />
    <path
      d="M12 6.5l5.5 5.5-5.5 5.5-5.5-5.5L12 6.5z"
      fill="#FFFFFF"
    />
    <circle cx="12" cy="12" r="2" fill="#2962FF" />
  </svg>
);

export const ThreadsIcon: FC<IconProps> = ({ className = "w-5 h-5", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} fill="none">
    <rect width="24" height="24" rx="5" fill="#000000" />
    <path
      d="M12.4 6c-3.7 0-6.1 2.3-6.1 5.9 0 3.8 2.6 6.1 6.1 6.1 2.5 0 4.4-1.2 5.1-3l-1.6-.8c-.5 1.3-1.8 2.1-3.5 2.1-2.4 0-4.1-1.6-4.3-4.1h9.6c.1-.4.1-.7.1-1.1 0-3.3-2.1-5.1-5.4-5.1zm-4.3 5c.2-2.1 1.7-3.4 4.2-3.4 2.2 0 3.6 1.2 3.8 3.4H8.1z"
      fill="#FFFFFF"
    />
  </svg>
);

export const XIcon: FC<IconProps> = ({ className = "w-5 h-5", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} fill="none">
    <rect width="24" height="24" rx="5" fill="#000000" />
    <path
      d="M16.9 6.2h2.2l-4.8 5.5 5.7 7.5h-4.4l-3.5-4.5-4 4.5H5.9l5.1-5.9L5.5 6.2H10l3.2 4.2 3.7-4.2zm-.8 11.7h1.2L9.2 7.4H7.9l8.2 10.5z"
      fill="#FFFFFF"
    />
  </svg>
);

export const GoogleBusinessIcon: FC<IconProps> = ({ className = "w-5 h-5", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} fill="none">
    <rect width="24" height="24" rx="5" fill="#4285F4" />
    <path
      d="M6 9.5l6-3.5 6 3.5v2h-1v6H7v-6H6v-2zm3 8h2v-4H9v4zm4 0h2v-4h-2v4z"
      fill="#FFFFFF"
    />
    <path d="M5.5 9.5h13l-1.5-2.2H7L5.5 9.5z" fill="#E8F0FE" />
  </svg>
);

export const DiscordIcon: FC<IconProps> = ({ className = "w-5 h-5", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} fill="none">
    <rect width="24" height="24" rx="5" fill="#5865F2" />
    <path
      d="M16.8 7.5c-1.1-.5-2.3-.9-3.5-1.1 0 0-.2.4-.3.8 1.3.4 2.5 1 3.6 1.8-1.5-.7-3.1-1.1-4.7-1.1s-3.2.4-4.7 1.1c1.1-.8 2.3-1.4 3.6-1.8-.1-.4-.3-.8-.3-.8-1.2.2-2.4.6-3.5 1.1-2.2 3.3-2.8 6.5-2.5 9.7 1.5 1.1 2.9 1.7 4.3 1.8.3-.5.7-.9 1-1.4-1-.4-1.5-.9-1.9-1.5.1.1.2.1.3.2 1.4.7 3 1.1 4.6 1.1s3.2-.4 4.6-1.1c.1-.1.2-.1.3-.2-.4.6-.9 1.1-1.9 1.5.3.5.7.9 1 1.4 1.4-.1 2.9-.7 4.3-1.8.4-3.6-.4-6.8-2.6-9.7zM9.5 14.2c-.8 0-1.4-.7-1.4-1.6s.6-1.6 1.4-1.6c.8 0 1.4.7 1.4 1.6 0 .9-.6 1.6-1.4 1.6zm5 0c-.8 0-1.4-.7-1.4-1.6s.6-1.6 1.4-1.6c.8 0 1.4.7 1.4 1.6 0 .9-.6 1.6-1.4 1.6z"
      fill="#FFFFFF"
    />
  </svg>
);

export const DribbbleIcon: FC<IconProps> = ({ className = "w-5 h-5", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} fill="none">
    <circle cx="12" cy="12" r="10.5" fill="#EA4C89" />
    <path
      d="M12 4.5c4.1 0 7.5 3.4 7.5 7.5s-3.4 7.5-7.5 7.5-7.5-3.4-7.5-7.5 3.4-7.5 7.5-7.5zm5.7 6.1c-.8-.2-2.6-.5-4.8-.3 1 2.6 1.4 5.2 1.5 5.7 2.1-1.3 3.3-3.2 3.3-5.4zm-5.7-4.6c-2.3 0-4.3 1.1-5.5 2.8 2.2 1.1 4.5 2.3 6.4 3.7.8-2.3 1.3-4.5 1.5-5.2-.7-.8-1.5-1.3-2.4-1.3zm-6.2 4.4c-.2.5-.3 1.1-.3 1.7 0 2.2 1 4.2 2.5 5.5-.1-.7-.3-2.2.3-4.2-2.5-1.1-2.5-3-2.5-3zm4.5 8.7c1.3.7 2.7.9 4.1.6-.1-.7-.6-3-1.6-5.5-2.2.6-4.5.8-5 .8.7 1.8 1.7 3.2 2.5 4.1z"
      fill="#FFFFFF"
    />
  </svg>
);

export const TwitchIcon: FC<IconProps> = ({ className = "w-5 h-5", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} fill="none">
    <rect width="24" height="24" rx="5" fill="#9146FF" />
    <path
      d="M5.5 5.5h13v8.5l-3.5 3.5h-3l-2 2h-2v-2h-2.5V5.5zm11.5 7.5V7H7.5v8.5h2.5v1.5l1.5-1.5h3.5l1.5-2.5zM11 8.5h1.5v3H11v-3zm3.5 0H16v3h-1.5v-3z"
      fill="#FFFFFF"
    />
  </svg>
);

export const WarpcastIcon: FC<IconProps> = ({ className = "w-5 h-5", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} fill="none">
    <rect width="24" height="24" rx="5" fill="#472A91" />
    <path
      d="M6 7.5h12v2.5h-2.3v6.5h-2.4V10H10.7v6.5H8.3V10H6V7.5z"
      fill="#FFFFFF"
    />
  </svg>
);

export const MeWeIcon: FC<IconProps> = ({ className = "w-5 h-5", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} fill="none">
    <rect width="24" height="24" rx="5" fill="#18181B" />
    <path
      d="M5.5 15.5l2.7-6.5 2.5 4.5 2.5-4.5 2.8 6.5h-2l-1.5-3.8-1.8 3.3h-1.4l-1.8-3.3-1.5 3.8H5.5z"
      fill="#00B050"
    />
  </svg>
);

export const WordPressIcon: FC<IconProps> = ({ className = "w-5 h-5", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} fill="none">
    <circle cx="12" cy="12" r="10.5" fill="#21759B" />
    <path
      d="M12 4.5c-4.1 0-7.5 3.4-7.5 7.5 0 3.2 2 5.9 4.8 7l-3.3-9c-.1-.3 0-.5.3-.5h2.1c.3 0 .5.2.6.4l2.6 7.7 1.8-5.7-1.3-3.9c-.1-.3 0-.5.3-.5h2c.3 0 .5.2.6.4l1.8 5.6 1.7-5.6c.1-.3.3-.4.6-.4h2c.3 0 .4.2.3.5l-3.4 9.1c2.8-1.1 4.7-3.8 4.7-7 0-4.1-3.4-7.6-7.6-7.6z"
      fill="#FFFFFF"
    />
  </svg>
);

export const DevToIcon: FC<IconProps> = ({ className = "w-5 h-5", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} fill="none">
    <rect width="24" height="24" rx="5" fill="#0A0A0A" />
    <rect x="3" y="5" width="18" height="14" rx="3" stroke="#FFFFFF" strokeWidth="1.2" />
    <text x="5" y="15" fill="#FFFFFF" fontFamily="monospace, sans-serif" fontWeight="900" fontSize="8.5" letterSpacing="0.5">
      DEV
    </text>
  </svg>
);
