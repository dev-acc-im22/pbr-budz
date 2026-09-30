import { PlatformPublisher } from "./types";
import { linkedinPublisher } from "./linkedinPublisher";
import { xPublisher } from "./xPublisher";
import { instagramPublisher } from "./instagramPublisher";
import { youtubePublisher } from "./youtubePublisher";
import { pinterestPublisher } from "./pinterestPublisher";
import { redditPublisher } from "./redditPublisher";

const publisherRegistry: Record<string, PlatformPublisher> = {
  linkedin: linkedinPublisher,
  x: xPublisher,
  twitter: xPublisher,
  instagram: instagramPublisher,
  youtube: youtubePublisher,
  pinterest: pinterestPublisher,
  reddit: redditPublisher,
};

export const getPublisher = (platform: string): PlatformPublisher => {
  const normalized = platform.toLowerCase().trim();
  const publisher = publisherRegistry[normalized];
  if (publisher) {
    return publisher;
  }

  // Fallback to linkedin publisher if unknown
  return linkedinPublisher;
};

export { 
  linkedinPublisher,
  xPublisher,
  instagramPublisher,
  youtubePublisher,
  pinterestPublisher,
  redditPublisher
};
export * from "./types";

