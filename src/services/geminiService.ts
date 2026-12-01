const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const RETRYABLE_HTTP_STATUSES = new Set([408, 429, 500, 502, 503, 504]);

async function fetchGeminiProxy<T>(
  action: string,
  payload: Record<string, unknown>,
  maxAttempts = 3,
  timeoutMs = 35000
): Promise<T> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch("/api/gemini/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, payload }),
        signal: controller.signal,
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok && data?.success && data.data !== undefined && data.data !== null) {
        return data.data as T;
      }

      const message =
        typeof data?.error === "string" && data.error.trim()
          ? data.error.trim()
          : `Gemini request failed for ${action} (HTTP ${response.status})`;

      const err = new Error(message) as Error & { status?: number };
      err.status = response.status;

      const isUnconfiguredKey =
        response.status === 503 && message.toLowerCase().includes("not configured");

      if (!RETRYABLE_HTTP_STATUSES.has(response.status) || isUnconfiguredKey) {
        throw err;
      }

      lastError = err;
    } catch (err: unknown) {
      const errorObj = err instanceof Error ? err : new Error(String(err));
      const status = (errorObj as Error & { status?: number }).status;

      if (typeof status === "number" && !RETRYABLE_HTTP_STATUSES.has(status)) {
        throw errorObj;
      }
      if (
        errorObj.name === "AbortError" &&
        !errorObj.message.includes("timed out")
      ) {
        lastError = new Error(`Gemini request timed out for ${action}`);
      } else {
        lastError = errorObj;
      }
    } finally {
      clearTimeout(timer);
    }

    if (attempt + 1 < maxAttempts) {
      const delayMs = 400 * Math.pow(2, attempt) + Math.floor(Math.random() * 200);
      await sleep(delayMs);
    }
  }

  throw lastError || new Error(`Gemini request failed for ${action}`);
}

export async function callServerGemini<T>(
  action: string,
  payload: Record<string, unknown>,
  fallbackValue: T
): Promise<T> {
  try {
    return await fetchGeminiProxy<T>(action, payload);
  } catch (err) {
    console.warn(`[geminiService] Proxy call for ${action} note:`, err);
    return fallbackValue;
  }
}

export async function callServerGeminiStrict<T>(
  action: string,
  payload: Record<string, unknown>
): Promise<T> {
  return fetchGeminiProxy<T>(action, payload);
}

async function svgDataUrlToPngDataUrl(
  dataUrl: string,
  width: number,
  height: number
): Promise<string> {
  if (!dataUrl.startsWith("data:image/svg+xml")) {
    return dataUrl;
  }
  if (typeof window === "undefined" || typeof document === "undefined") {
    return dataUrl;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/png"));
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

export const generateYouTubeIdeas = async (topic: string) => {
  const fallback = [
    { title: `I Tested the '2-Hour Workday' for 30 Days (${topic})`, views: "1.4M", avg: "160K", hook: "Curiosity + High-Stakes Experiment" },
    { title: `Why 95% of Creators Fail at ${topic} (And How to Fix It)`, views: "920K", avg: "120K", hook: "Contrarian + Pain Point Solution" },
    { title: `The Only Guide to ${topic} You'll Ever Need in 2026`, views: "780K", avg: "110K", hook: "Definitive Authority + Time Frame" },
    { title: `How 1 Small Shift in ${topic} Scaled Our Revenue 5x`, views: "650K", avg: "95K", hook: "Case Study + Asymmetric Leverage" }
  ];

  try {
    const ideas = await callServerGemini<Array<{ title: string; views: string; avg: string; hook: string }>>(
      "generateYouTubeIdeas",
      { topic },
      fallback
    );
    if (Array.isArray(ideas) && ideas.length > 0) return ideas;
  } catch (error) {
    console.warn("generateYouTubeIdeas fallback applied:", error);
  }
  return fallback;
};

export const generateThumbnailsAndTitles = async (topic: string) => {
  return callServerGeminiStrict<{
    titles: string[];
    thumbnails: Array<{ concept: string; desc: string }>;
  }>("generateThumbnailsAndTitles", { topic });
};

export const repurposeContent = async (
  sourceType: "youtube" | "article" | "pdf" | "format",
  content: string,
  options?: { tone?: string; postLength?: string; targetPlatform?: string }
): Promise<string> => {
  const fallback = `Key takeaways from this ${sourceType} source:\n\n1. Focus on one high-impact bottleneck.\n2. Break complex workflows into repeatable steps.\n3. Share concrete metrics from real execution.\n\nReference: ${content.substring(0, 120)}${content.length > 120 ? "..." : ""}\n\nWhat would you add to this framework?`;

  const result = await callServerGemini<{ text?: string } | string>(
    "repurposeContent",
    {
      sourceType,
      content,
      tone: options?.tone || "Professional",
      postLength: options?.postLength || "Standard (1300 chars)",
      targetPlatform: options?.targetPlatform || "LinkedIn",
    },
    { text: fallback }
  );

  if (typeof result === "string") return result;
  return result?.text || fallback;
};

export const generatePinterestPinFromUrl = async (url: string, aspectRatio: string) => {
  const rawUrl = await callServerGeminiStrict<string>("generatePinterestPinFromUrl", {
    url,
    aspectRatio,
  });
  const dims =
    aspectRatio === "1:1"
      ? { width: 1000, height: 1000 }
      : aspectRatio === "9:16"
      ? { width: 1080, height: 1920 }
      : { width: 1000, height: 1333 };
  return svgDataUrlToPngDataUrl(rawUrl, dims.width, dims.height);
};

export const generatePinSEO = async (topic: string) => {
  return callServerGeminiStrict<{
    titles: string[];
    descriptions: string[];
  }>("generatePinSEO", { topic });
};

export const analyzeBoardStrategy = async (niche: string) => {
  return callServerGeminiStrict<{
    boards: Array<{ name: string; description: string }>;
    contentPillars: string[];
  }>("analyzeBoardStrategy", { niche });
};

export const generateIdeaPinStoryboard = async (topic: string, pages: string) => {
  return callServerGeminiStrict<{
    title: string;
    slides: Array<{
      pageNumber: number;
      visual: string;
      textOverlay: string;
      script: string;
    }>;
  }>("generateIdeaPinStoryboard", { topic, pages });
};

export const generateSmartSchedule = async (niche: string) => {
  return callServerGeminiStrict<{
    bestTimes: Array<{ day: string; time: string }>;
    queue: Array<{ title: string; time: string }>;
  }>("generateSmartSchedule", { niche });
};

export const generateYouTubeScript = async (title: string, hook: string) => {
  return callServerGeminiStrict<string>("generateYouTubeScript", { title, hook });
};

export const modifyYouTubeScript = async (script: string, instruction: string) => {
  return callServerGeminiStrict<string>("modifyYouTubeScript", { script, instruction });
};

export const analyzeCompetitor = async (url: string) => {
  return callServerGeminiStrict<{
    name: string;
    subs: string;
    recentOutlier: string;
    outlierViews: string;
    avgViews: string;
    multiplier: string;
    publishedAt: string;
    duration: string;
    status: string;
    tags: string[];
  } | null>("analyzeCompetitor", { url });
};

export const generateTitlesAndTags = async (topic: string) => {
  return callServerGeminiStrict<{
    titles: string[];
    tags: string[];
  }>("generateTitlesAndTags", { topic });
};

export const generateThumbnailImage = async (concept: string, desc: string) => {
  const rawUrl = await callServerGeminiStrict<string | null>("generateThumbnailImage", {
    concept,
    desc,
  });
  if (!rawUrl) return null;
  return svgDataUrlToPngDataUrl(rawUrl, 1280, 720);
};

export const generateSimilarIdeas = async (outlierVideoTitle: string) => {
  return callServerGeminiStrict<string[]>("generateSimilarIdeas", { outlierVideoTitle });
};

export const analyzeBooks = async (topic: string) => {
  return callServerGeminiStrict<
    Array<{ title: string; author: string; insight: string }>
  >("analyzeBooks", { topic });
};

export const generateSponsorshipPitch = async (
  channelName: string,
  niche: string,
  subCount: string,
  brandName: string,
  product: string
) => {
  return callServerGeminiStrict<{ subject: string; body: string }>(
    "generateSponsorshipPitch",
    { channelName, niche, subCount, brandName, product }
  );
};

export const generateCommunityPosts = async (niche: string, recentVideoTopic: string) => {
  return callServerGeminiStrict<
    Array<{ type: string; content: string; options?: string[] }>
  >("generateCommunityPosts", { niche, recentVideoTopic });
};

export const generateVideoChapters = async (scriptOrOutline: string) => {
  return callServerGeminiStrict<string>("generateVideoChapters", { scriptOrOutline });
};

export const generateShortsScript = async (topic: string, tone: string) => {
  return callServerGeminiStrict<{
    hook: string;
    body: string;
    callToAction: string;
  }>("generateShortsScript", { topic, tone });
};

export const generatePostFromTranscript = async (
  transcript: string,
  persona: string,
  formatting: string,
  targetPlatform = "LinkedIn"
): Promise<string> => {
  const fallback = `${transcript.split(/(?<=[.!?])\s+/)[0] || "Key insight:"}\n\n${transcript}\n\nWhat is your perspective on this?`;

  const result = await callServerGemini<{ text?: string } | string>(
    "generatePostFromTranscript",
    { transcript, persona, formatting, targetPlatform },
    { text: fallback }
  );

  if (typeof result === "string") return result;
  return result?.text || fallback;
};

export const transcribeAudioFile = async (
  base64Data: string,
  mimeType: string,
  fileName: string
): Promise<string> => {
  const result = await callServerGemini<{ transcript?: string }>(
    "transcribeAudio",
    { base64Data, mimeType, fileName },
    { transcript: "" }
  );
  return result?.transcript || "";
};

export const generatePostContent = async (title: string, platform: string) => {
  return callServerGeminiStrict<string>("generatePostContent", { title, platform });
};

export const generateXTweets = async (topic: string) => {
  const fallback = [
    {
      text: `Just realized 99% of people are doing ${topic} wrong. Here's the 1% framework that actually works: 👇`,
      type: "Thread Hook",
    },
    {
      text: `Unpopular opinion: ${topic} is overrated. Focus on consistency instead.`,
      type: "Controversial",
    },
  ];
  return callServerGemini<Array<{ text: string; type: string }>>(
    "generateXTweets",
    { topic },
    fallback
  );
};

export const rewriteXTweet = async (tweet: string, style: string) => {
  return callServerGeminiStrict<string>("rewriteXTweet", { tweet, style });
};

export const simulateAlgorithm = async (tweet: string) => {
  return callServerGeminiStrict<{
    score: number;
    reach: string;
    engagement: string;
    feedback: string;
  } | null>("simulateXAlgorithm", { tweet });
};

export const generateXThread = async (topic: string) => {
  return callServerGeminiStrict<Array<{ tweet: string; type: string }>>(
    "generateXThread",
    { topic }
  );
};

export const optimizeXProfile = async (currentBio: string, niche: string) => {
  return callServerGeminiStrict<{
    optimizedBio: string;
    bannerIdea: string;
    pinnedTweetIdea: string;
  }>("optimizeXProfile", { currentBio, niche });
};

export const generateXReplies = async (viralTweet: string) => {
  return callServerGeminiStrict<Array<{ strategy: string; reply: string }>>(
    "generateXReplies",
    { viralTweet }
  );
};

export const repurposeToXThread = async (sourceContent: string) => {
  return callServerGeminiStrict<Array<{ tweet: string; type: string }>>(
    "repurposeToXThread",
    { sourceContent }
  );
};

export const generateSlideImage = async (
  slideText: string,
  visualSuggestion: string,
  globalTheme: string,
  slideIndex: number,
  totalSlides: number,
  annotation?: string,
  handle?: string,
  persona?: string
) => {
  const rawUrl = await callServerGeminiStrict<string>("generateSlideImage", {
    slideText,
    visualSuggestion,
    globalTheme,
    slideIndex,
    totalSlides,
    annotation,
    handle,
    persona,
  });
  return svgDataUrlToPngDataUrl(rawUrl, 800, 800);
};

export const generateLinkedInPosts = async (topic: string, persona?: string) => {
  const fallback = [
    {
      type: "Actionable Framework",
      text: `Most teams approach ${topic} completely backwards.\n\nHere are 3 tactical shifts that yield 10x output:\n\n1. Automate repetitive administrative workflows before adding headcount.\n2. Standardize feedback loops: review key operational metrics weekly.\n3. Empower decentralized decision-making with clear guardrails.\n\nWhich of these 3 areas is your team currently prioritizing? Let's discuss below.`
    },
    {
      type: "Storytelling",
      text: `Six months ago, our team was buried in repetitive tasks.\n\nWe decided to audit how much time was actually spent on high-leverage work versus busywork around ${topic}.\n\nThe result was eye-opening: over 40% of our week was lost to administrative drag.\n\nBy systematically integrating smart systems and AI assistance:\n• Cycle time dropped by 65%\n• Team focus and morale reached all-time highs\n• Creative output tripled\n\nThe future belongs to teams that leverage leverage, not just longer hours.`
    },
    {
      type: "Thought Leadership",
      text: `Hard truth about ${topic}:\n\nTechnology doesn't replace great strategy—it amplifies whatever fundamentals you already have in place.\n\nIf your underlying processes are chaotic, automating them only creates automated chaos.\n\nBefore adopting new tools:\n✓ Clarify your core workflow\n✓ Define measurable outcomes\n✓ Train your team on prompt engineering and critical thinking\n\nAgree or disagree? Drop your thoughts below.`
    }
  ];

  try {
    const posts = await callServerGemini<Array<{ text: string; type: string }>>(
      "generateLinkedInPosts",
      { topic, persona },
      fallback
    );
    if (Array.isArray(posts) && posts.length > 0) {
      return posts;
    }
  } catch (error) {
    console.warn("Proxy generateLinkedInPosts failed, using fallback:", error);
  }
  return fallback;
};

export const rewriteLinkedInPost = async (post: string, style: string, persona?: string) => {
  const fallback = style.toLowerCase().includes("story")
    ? `A key lesson from this journey:\n\n${post}\n\nConsistency and smart leverage always beat brute force.`
    : `Tactical breakdown:\n\n${post}\n\n• Next step: Test this in your workflow today.`;

  try {
    const rewritten = await callServerGemini<string>(
      "rewriteLinkedInPost",
      { post, style, persona },
      fallback
    );
    if (rewritten && rewritten.trim()) return rewritten.trim();
  } catch (error) {
    console.warn("rewriteLinkedInPost fallback applied:", error);
  }
  return fallback;
};

export const simulateLinkedInAlgorithm = async (post: string) => {
  const fallback = {
    score: 84,
    reach: "28k",
    engagement: "3.8%",
    feedback: "High structural clarity and professional cadence; ends with a strong prompt to spark comments."
  };

  try {
    const result = await callServerGemini<{ score: number; reach: string; engagement: string; feedback: string }>(
      "simulateLinkedInAlgorithm",
      { post },
      fallback
    );
    if (result && typeof result.score === "number") return result;
  } catch (error) {
    console.warn("simulateLinkedInAlgorithm fallback applied:", error);
  }
  return fallback;
};

export const generatePostFromExperience = async (experience: string) => {
  return callServerGeminiStrict<string>("generatePostFromExperience", { experience });
};

export const generatePostFromStory = async (story: string) => {
  return callServerGeminiStrict<string>("generatePostFromStory", { story });
};

export const generateCarouselContent = async (topic: string, persona?: string) => {
  const fallback = {
    globalTheme: "Modern, minimalist, corporate blue and white.",
    slides: [
      { title: "Introduction", content: `Why ${topic} matters in 2026.`, visualSuggestion: "Bold text on a clean background." },
      { title: "Key Insight", content: `The biggest shift in ${topic} is...`, visualSuggestion: "A simple diagram or chart." },
      { title: "Actionable Tip", content: "Start by doing this one thing...", visualSuggestion: "A checklist graphic." }
    ]
  };
  return callServerGemini<{
    globalTheme: string;
    slides: Array<{ title: string; content: string; visualSuggestion: string }>;
  }>("generateCarouselContent", { topic, persona }, fallback);
};

export const generatePollContent = async (topic: string, persona?: string) => {
  const fallback = {
    question: `What is your biggest challenge with ${topic}?`,
    options: ["Time management", "Consistency", "Strategy", "Content quality"],
    postContent: `Curious to see where everyone stands on ${topic}. Cast your vote below!`
  };
  return callServerGemini<{
    question: string;
    options: string[];
    postContent?: string;
  }>("generatePollContent", { topic, persona }, fallback);
};

export const generatePersonaFromLinkedIn = async (handleOrUrl: string) => {
  return callServerGeminiStrict<string>("generatePersonaFromLinkedIn", { handleOrUrl });
};

// --- Instagram Assist Functions ---

export const generateInstaCaptions = async (topic: string) => {
  const fallback = [
    { text: `Behind the scenes of ${topic}! ✨\n\nDrop a 🤍 if you agree.\n\n#${topic.replace(/\s+/g, "")} #behindthescenes`, type: "Short & Sweet" },
    { text: `Let's talk about ${topic}. 👇\n\nI used to struggle with this, but then I realized...\n\nSave this for later! 📌\n\n#${topic.replace(/\s+/g, "")} #tips`, type: "Educational" },
  ];
  return callServerGemini<Array<{ text: string; type: string }>>(
    "generateInstaCaptions",
    { topic },
    fallback
  );
};

export const rewriteInstaCaption = async (caption: string, style: string) => {
  return callServerGeminiStrict<string>("rewriteInstaCaption", { caption, style });
};

export const simulateInstaAlgorithm = async (caption: string) => {
  return callServerGeminiStrict<{
    score: number;
    reach: string;
    engagement: string;
    feedback: string;
  } | null>("simulateInstaAlgorithm", { caption });
};

// --- Threads Assist Functions ---

export const generateThreads = async (topic: string) => {
  return callServerGeminiStrict<Array<{ text: string; type: string }>>(
    "generateThreads",
    { topic }
  );
};

export const optimizeThreadHook = async (hook: string) => {
  return callServerGeminiStrict<string>("optimizeThreadHook", { hook });
};

export const simulateThreadsAlgorithm = async (thread: string) => {
  return callServerGeminiStrict<{
    score: number;
    reach: string;
    engagement: string;
    feedback: string;
  } | null>("simulateThreadsAlgorithm", { thread });
};

export const generateReelsScript = async (topic: string) => {
  return callServerGeminiStrict<Array<{ visual: string; audio: string }>>(
    "generateReelsScript",
    { topic }
  );
};

export const generateInstaCarousel = async (topic: string) => {
  return callServerGeminiStrict<
    Array<{ slideNumber: number; text: string; visualIdea: string }>
  >("generateInstaCarousel", { topic });
};

export const generateInstaSEO = async (topic: string) => {
  return callServerGeminiStrict<{
    keywords: string[];
    hashtags: string[];
    altTextIdea: string;
  }>("generateInstaSEO", { topic });
};

export const generateStorySequence = async (topic: string) => {
  return callServerGeminiStrict<
    Array<{ slide: number; type: string; content: string; visual: string }>
  >("generateStorySequence", { topic });
};

export const generateContentPillars = async (niche: string) => {
  return callServerGeminiStrict<
    Array<{ pillar: string; description: string; ideas: string[] }>
  >("generateContentPillars", { niche });
};

export const generateDMAutomation = async (offer: string) => {
  return callServerGeminiStrict<{ postCTA: string; dmScript: string }>(
    "generateDMAutomation",
    { offer }
  );
};

export const suggestAudioVibe = async (topic: string) => {
  return callServerGeminiStrict<{ vibe: string; suggestion: string }>(
    "suggestAudioVibe",
    { topic }
  );
};

export const analyzeCompetitorPost = async (postText: string) => {
  return callServerGeminiStrict<{
    analysis: string;
    recreationIdeas: string[];
  }>("analyzeCompetitorPost", { postText });
};

export interface EvergreenRemixResult {
  summary: string;
  hooks: Array<{
    id: string;
    style: string;
    hookText: string;
    rationale: string;
    estimatedVirality: number;
  }>;
  remixedPost: {
    title: string;
    content: string;
    platform: string;
    suggestedHashtags: string[];
    recommendedTimeToPost: string;
  };
}

export const remixEvergreenPost = async (params: {
  originalTitle: string;
  originalContent: string;
  originalPlatform?: string;
  targetPlatform?: string;
  recycleDays?: number;
  strategy?: string;
}): Promise<EvergreenRemixResult> => {
  const fallback: EvergreenRemixResult = {
    summary: `Evergreen insight from "${params.originalTitle}": Repackaged after ${params.recycleDays || 60} days for maximum reach on ${params.targetPlatform || "linkedin"}.`,
    hooks: [
      {
        id: "contrarian",
        style: "Contrarian / Hot Take",
        hookText: `Most creators believe ${params.originalTitle.substring(0, 45)}... but the real data reveals something counterintuitive:`,
        rationale: "Disrupts scrolling by challenging standard industry advice.",
        estimatedVirality: 92,
      },
      {
        id: "narrative",
        style: "Story / High-Stakes Narrative",
        hookText: `When I first shared this framework ${params.recycleDays || 60} days ago, it transformed how our audience engages:`,
        rationale: "Personal retrospective builds immediate authority and trust.",
        estimatedVirality: 94,
      },
      {
        id: "metric",
        style: "Data & Framework",
        hookText: `The 3-pillar system behind our top-performing content (and why step 2 delivers 80% of the results):`,
        rationale: "Specific numerical frameworks trigger bookmarking and saving.",
        estimatedVirality: 97,
      },
      {
        id: "question",
        style: "Open Question & Debate",
        hookText: `Quick question for creators and founders: What is the #1 hurdle holding back your multi-platform reach right now?`,
        rationale: "Direct question invites replies and sparks discussion algorithm signals.",
        estimatedVirality: 88,
      },
    ],
    remixedPost: {
      title: `Remix: ${params.originalTitle}`,
      content: `The 3-pillar system behind our top-performing content (and why step 2 delivers 80% of the results):\n\n${params.originalContent}\n\n---\n🔁 Auto-Recycled from our highest-converting archive with updated 2026 playbook data.`,
      platform: params.targetPlatform || "linkedin",
      suggestedHashtags: ["#CreatorEconomy", "#ContentStrategy", "#Growth", "#BrandPilot"],
      recommendedTimeToPost: "09:00 AM (Peak Engagement Window)",
    },
  };

  try {
    const result = await callServerGemini<EvergreenRemixResult>(
      "remixEvergreenPost",
      params,
      fallback
    );
    if (result && result.hooks?.length > 0 && result.remixedPost?.content) {
      return result;
    }
  } catch (err) {
    console.warn("[geminiService] remixEvergreenPost error, using fallback:", err);
  }

  return fallback;
};

export const generateFirstComment = async (postContent: string): Promise<string> => {
  return callServerGeminiStrict<string>("generateFirstComment", { postContent });
};

export interface RepurposeTargetRequest {
  platform: string;
  postTypeId: string;
  postTypeLabel: string;
}

export interface RepurposedPlatformDraft {
  platform: string;
  postTypeId: string;
  postTypeLabel: string;
  title: string;
  content: string;
  tweets?: string[];
  formatNote: string;
}

export const repurposeForPlatforms = async (params: {
  sourceTitle: string;
  sourceContent: string;
  sourcePlatform: string;
  targets: RepurposeTargetRequest[];
}): Promise<RepurposedPlatformDraft[]> => {
  const { sourceTitle, sourceContent, targets } = params;
  const sentences = sourceContent
    .replace(/\n+/g, " ")
    .split(/(?<!\b\d+)(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 8);

  const fallback: RepurposedPlatformDraft[] = targets.map((t) => {
    const firstHook = sentences[0] || sourceTitle;
    const points = sentences.slice(0, 4);

    if (t.platform === "x" && t.postTypeId === "thread_tweet") {
      const chunks = sentences.slice(0, 4);
      const total = Math.max(3, chunks.length + 2);
      const tweets = [
        `1/${total} ${sourceTitle}\n\n${(chunks[0] || sourceContent).slice(0, 190)} 🧵👇`,
        ...chunks.slice(1).map((c, idx) => `${idx + 2}/${total} ${c.slice(0, 260)}`),
        `${total}/${total} Bookmark this breakdown & reply with your takeaway below.`,
      ].map((tw, idx, arr) => tw.replace(/^\d+\/\d+/, `${idx + 1}/${arr.length}`));
      return {
        platform: t.platform,
        postTypeId: t.postTypeId,
        postTypeLabel: t.postTypeLabel,
        title: `${sourceTitle} (X Thread)`,
        content: tweets.join("\n\n"),
        tweets,
        formatNote: `${tweets.length}-part X thread · Each tweet ≤ 280 chars`,
      };
    }

    if (t.platform === "x") {
      const prefix = t.postTypeId === "hot_take" ? `Hot take: ${firstHook}` : `${firstHook}`;
      const single = prefix.length > 275 ? prefix.slice(0, 272).trim() + "…" : prefix;
      return {
        platform: t.platform,
        postTypeId: t.postTypeId,
        postTypeLabel: t.postTypeLabel,
        title: `${sourceTitle} (X Post)`,
        content: single,
        tweets: [single],
        formatNote: `${t.postTypeLabel} · ${single.length}/280 chars`,
      };
    }

    if (t.platform === "instagram" && t.postTypeId === "carousel_slides") {
      const slides = [
        `SLIDE 1 (Cover): ${sourceTitle.toUpperCase()}`,
        ...points.map((p, i) => `SLIDE ${i + 2}: ${p}`),
        `FINAL SLIDE (CTA): Save this & share with your team!`,
      ].join("\n\n");
      return {
        platform: t.platform,
        postTypeId: t.postTypeId,
        postTypeLabel: t.postTypeLabel,
        title: `${sourceTitle} (IG Carousel)`,
        content: slides,
        formatNote: "Instagram swipeable carousel slide deck",
      };
    }

    if (t.platform === "instagram" && t.postTypeId === "reel_script") {
      const script = `[HOOK 0-3s]\n"${firstHook}"\n\n[BODY 3-30s]\n${points.slice(0, 3).map((p, i) => `Point ${i + 1}: ${p}`).join("\n")}\n\n[CTA 30-40s]\n"Save & comment 'GUIDE' for the full checklist!"`;
      return {
        platform: t.platform,
        postTypeId: t.postTypeId,
        postTypeLabel: t.postTypeLabel,
        title: `${sourceTitle} (Reel Script)`,
        content: script,
        formatNote: "Spoken 35s Instagram Reel script",
      };
    }

    if (t.platform === "instagram") {
      return {
        platform: t.platform,
        postTypeId: t.postTypeId,
        postTypeLabel: t.postTypeLabel,
        title: `${sourceTitle} (IG Caption)`,
        content: `${firstHook}\n\n${points.slice(1).map((p) => `✨ ${p}`).join("\n")}\n\nSave this for later 👇\n\n#CreatorGrowth #ContentStrategy #MarketingTips`,
        formatNote: "Instagram caption + niche hashtags",
      };
    }

    if (t.platform === "pinterest") {
      const rawPin = t.postTypeId === "graphic_pin"
        ? `${sourceTitle} Checklist: ${points.slice(0, 3).map((p, i) => `${i + 1}. ${p}`).join(" ")}`
        : `${sourceTitle} — ${firstHook} Save this SEO Pin for your workflow.`;
      const pin = rawPin.length > 490 ? rawPin.slice(0, 487).trim() + "…" : rawPin;
      return {
        platform: t.platform,
        postTypeId: t.postTypeId,
        postTypeLabel: t.postTypeLabel,
        title: sourceTitle,
        content: pin,
        formatNote: `${t.postTypeLabel} (${pin.length}/500 chars)`,
      };
    }

    if (t.platform === "reddit") {
      const content = t.postTypeId === "case_study"
        ? `**Context**\n${firstHook}\n\n**What We Tested**\n${points.map((p, i) => `${i + 1}. ${p}`).join("\n")}\n\nHappy to share exact numbers or answer questions below.`
        : `TL;DR: ${firstHook}\n\n${points.map((p) => `- ${p}`).join("\n")}\n\nHow are others approaching this?`;
      return {
        platform: t.platform,
        postTypeId: t.postTypeId,
        postTypeLabel: t.postTypeLabel,
        title: t.postTypeId === "case_study" ? `[Case Study] ${sourceTitle}` : sourceTitle,
        content,
        formatNote: `${t.postTypeLabel} Markdown format`,
      };
    }

    if (t.platform === "youtube") {
      return {
        platform: t.platform,
        postTypeId: "community_post",
        postTypeLabel: t.postTypeLabel || "Community Post",
        title: sourceTitle,
        content: `${sourceTitle}\n\n${firstHook}\n\n${points.slice(0, 3).map((p) => `• ${p}`).join("\n")}\n\nDrop a comment—which takeaway stood out most?`,
        formatNote: "YouTube Community Tab post + engagement prompt",
      };
    }

    return {
      platform: t.platform,
      postTypeId: t.postTypeId,
      postTypeLabel: t.postTypeLabel,
      title: sourceTitle,
      content: sourceContent,
      formatNote: `${t.postTypeLabel} adaptation`,
    };
  });

  try {
    const result = await callServerGemini<RepurposedPlatformDraft[]>(
      "repurposeForPlatforms",
      params,
      fallback
    );
    if (Array.isArray(result) && result.length > 0) {
      return result;
    }
  } catch (err) {
    console.warn("[geminiService] repurposeForPlatforms error, using fallback:", err);
  }

  return fallback;
};
