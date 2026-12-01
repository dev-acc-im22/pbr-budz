import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import { AsyncLocalStorage } from "node:async_hooks";

const voiceContextStorage = new AsyncLocalStorage<string>();

// Primary and fallback models per Google AI Studio guidelines
const TEXT_MODELS = [
  "gemini-4-hydrogen",
  "gemini-3.1-flash-lite",
];

const TRANSCRIBE_MODELS = [
  "gemini-3.5-transcribe",
  "gemini-4-hydrogen",
  "gemini-3.1-flash-lite",
];

let cachedClientKey = "";
let cachedClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    console.warn("[GeminiServer] GEMINI_API_KEY is not set in environment.");
    return null;
  }
  if (!cachedClient || cachedClientKey !== apiKey) {
    cachedClientKey = apiKey;
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        timeout: 25000,
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return cachedClient;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function getErrorStatus(err: unknown): number | undefined {
  if (!err || typeof err !== "object") return undefined;
  const e = err as { status?: unknown; statusCode?: unknown; code?: unknown; cause?: { status?: unknown } };
  const raw = e.status ?? e.statusCode ?? e.cause?.status;
  return typeof raw === "number" ? raw : undefined;
}

function isFatalAuthOrKeyError(err: unknown): boolean {
  const msg = ((err as Error)?.message || String(err || "")).toUpperCase();
  const status = getErrorStatus(err);
  if (msg === "NO_API_KEY") return true;
  if (status === 401 || status === 403) return true;
  if (msg.includes("PERMISSION_DENIED") || msg.includes("API_KEY_INVALID") || msg.includes("API KEY NOT VALID")) {
    return true;
  }
  return false;
}

function isModelNotFoundError(err: unknown): boolean {
  const msg = ((err as Error)?.message || String(err || "")).toUpperCase();
  return getErrorStatus(err) === 404 || msg.includes("NOT_FOUND") || msg.includes("IS NOT FOUND");
}

function isThinkingConfigError(err: unknown): boolean {
  const msg = ((err as Error)?.message || String(err || "")).toLowerCase();
  return getErrorStatus(err) === 400 && (msg.includes("thinking") || msg.includes("thinkinglevel"));
}

async function runWithTimeout<T>(
  task: (signal: AbortSignal) => Promise<T>,
  timeoutMs: number,
  label: string
): Promise<T> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      task(controller.signal),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          controller.abort();
          const timeoutErr = new Error(`${label} timed out after ${timeoutMs}ms`) as Error & { status?: number };
          timeoutErr.status = 504;
          reject(timeoutErr);
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function parseModelJson<T = unknown>(rawText: string): T {
  const trimmed = String(rawText || "").trim();
  if (!trimmed) {
    throw new SyntaxError("Empty JSON response from model");
  }
  const unfenced = trimmed
    .replace(/^```(?:json|JSON)?\s*\n?/, "")
    .replace(/\n?```\s*$/, "")
    .trim();

  try {
    return JSON.parse(unfenced) as T;
  } catch {
    const objStart = unfenced.indexOf("{");
    const arrStart = unfenced.indexOf("[");
    let start = -1;
    let end = -1;
    if (arrStart !== -1 && (objStart === -1 || arrStart < objStart)) {
      start = arrStart;
      end = unfenced.lastIndexOf("]");
    } else if (objStart !== -1) {
      start = objStart;
      end = unfenced.lastIndexOf("}");
    }
    if (start !== -1 && end > start) {
      return JSON.parse(unfenced.slice(start, end + 1)) as T;
    }
    throw new SyntaxError(`Invalid JSON returned by model: ${unfenced.slice(0, 120)}`);
  }
}

// Helper to execute generateContent across fallback models with ThinkingLevel.LOW, timeouts, and exponential backoff
export async function generateWithFallback(
  prompt: string,
  schemaConfig?: {
    responseMimeType?: string;
    responseSchema?: unknown;
    tools?: Array<Record<string, unknown>>;
    timeoutMs?: number;
  }
): Promise<string> {
  const ai = getAiClient();
  if (!ai) {
    throw new Error("NO_API_KEY");
  }

  const activeVoice = voiceContextStorage.getStore();
  const finalPrompt = activeVoice
    ? `${activeVoice}\n\nCRITICAL: Adopt the Brand Voice DNA above in tone, cadence, and vocabulary while fulfilling the request below.\n\n---\n${prompt}`
    : prompt;

  const baseTimeoutMs = schemaConfig?.timeoutMs ?? (schemaConfig?.tools ? 18000 : 14000);
  let lastError: unknown = null;

  for (const model of TEXT_MODELS) {
    let allowThinkingConfig = model === "gemini-4-hydrogen";
    const maxAttempts = 2;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const text = await runWithTimeout(
          async (abortSignal) => {
            const config: Record<string, unknown> = { abortSignal };
            if (allowThinkingConfig) {
              config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
            }
            if (schemaConfig?.responseMimeType) {
              config.responseMimeType = schemaConfig.responseMimeType;
            }
            if (schemaConfig?.responseSchema) {
              config.responseSchema = schemaConfig.responseSchema;
            }
            if (schemaConfig?.tools) {
              config.tools = schemaConfig.tools;
            }

            const response = await ai.models.generateContent({
              model,
              contents: finalPrompt,
              config,
            });
            return response?.text?.trim() || "";
          },
          baseTimeoutMs,
          `Gemini ${model}`
        );

        if (text) {
          return text;
        }
        throw new Error(`Empty response text from ${model}`);
      } catch (err: unknown) {
        if (isFatalAuthOrKeyError(err)) {
          throw err;
        }
        lastError = err;
        const errMsg = (err as Error)?.message || String(err);
        console.warn(
          `[GeminiServer] Model ${model} attempt ${attempt + 1}/${maxAttempts} failed: ${errMsg.substring(0, 140)}`
        );

        if (isModelNotFoundError(err)) {
          break; // Immediately move to fallback model
        }
        if (allowThinkingConfig && isThinkingConfigError(err)) {
          allowThinkingConfig = false;
          continue;
        }
        if (attempt + 1 < maxAttempts) {
          const delayMs = 350 * Math.pow(2, attempt) + Math.floor(Math.random() * 200);
          await sleep(delayMs);
        }
      }
    }
  }

  throw lastError || new Error("All Gemini models failed");
}

export async function generateJsonWithFallback<T = unknown>(
  prompt: string,
  schemaConfig?: {
    responseMimeType?: string;
    responseSchema?: unknown;
    tools?: Array<Record<string, unknown>>;
    timeoutMs?: number;
  }
): Promise<T> {
  const effectiveConfig = {
    ...schemaConfig,
    responseMimeType: schemaConfig?.responseMimeType || "application/json",
  };
  let lastError: unknown = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const effectivePrompt =
      attempt === 0
        ? prompt
        : `${prompt}\n\nIMPORTANT: Return ONLY strictly valid raw JSON matching the schema with no markdown code fences or commentary.`;
    const raw = await generateWithFallback(effectivePrompt, effectiveConfig);
    try {
      return parseModelJson<T>(raw);
    } catch (err) {
      lastError = err;
      console.warn(`[GeminiServer] JSON parse attempt ${attempt + 1} failed, retrying...`);
    }
  }
  throw lastError || new Error("Failed to parse structured JSON from Gemini");
}

function escapeXml(str: string): string {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function wrapTextLines(text: string, maxChars: number, maxLines: number): string[] {
  const words = String(text || "").trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const w of words) {
    if (!current) {
      current = w;
    } else if ((current + " " + w).length <= maxChars) {
      current += " " + w;
    } else {
      lines.push(current);
      current = w;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function buildVisualSvgDataUrl(opts: {
  width: number;
  height: number;
  bgStart: string;
  bgEnd: string;
  accent: string;
  textColor?: string;
  badge?: string;
  headline: string;
  subtitle?: string;
  footerLeft?: string;
  footerRight?: string;
}): string {
  const {
    width,
    height,
    bgStart,
    bgEnd,
    accent,
    textColor = "#FFFFFF",
    badge = "",
    headline,
    subtitle = "",
    footerLeft = "",
    footerRight = "",
  } = opts;

  const isPortrait = height > width;
  const isWide = width > height;
  const pad = Math.round(width * 0.08);
  const headlineSize = isWide ? Math.round(height * 0.1) : Math.round(width * 0.068);
  const subtitleSize = Math.round(headlineSize * 0.46);
  const maxCharsHeadline = isWide ? 24 : 20;
  const maxCharsSubtitle = isWide ? 44 : 34;

  const headlineLines = wrapTextLines(headline, maxCharsHeadline, isPortrait ? 5 : 4);
  const subtitleLines = subtitle ? wrapTextLines(subtitle, maxCharsSubtitle, 4) : [];

  const headlineStartY = badge
    ? Math.round(height * (isPortrait ? 0.28 : 0.34))
    : Math.round(height * 0.3);
  const lineStep = Math.round(headlineSize * 1.2);
  const subtitleStartY = headlineStartY + headlineLines.length * lineStep + Math.round(height * 0.045);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${escapeXml(bgStart)}" />
      <stop offset="100%" stop-color="${escapeXml(bgEnd)}" />
    </linearGradient>
    <radialGradient id="glow" cx="85%" cy="18%" r="55%">
      <stop offset="0%" stop-color="${escapeXml(accent)}" stop-opacity="0.34" />
      <stop offset="100%" stop-color="${escapeXml(accent)}" stop-opacity="0" />
    </radialGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#bgGrad)" />
  <rect width="${width}" height="${height}" fill="url(#glow)" />
  <rect x="0" y="0" width="${width}" height="${Math.max(8, Math.round(height * 0.012))}" fill="${escapeXml(accent)}" />
  <circle cx="${Math.round(width * 0.88)}" cy="${Math.round(height * 0.22)}" r="${Math.round(Math.min(width, height) * 0.2)}" fill="${escapeXml(accent)}" fill-opacity="0.1" />
  <circle cx="${Math.round(width * 0.14)}" cy="${Math.round(height * 0.86)}" r="${Math.round(Math.min(width, height) * 0.14)}" fill="${escapeXml(accent)}" fill-opacity="0.08" />
  ${
    badge
      ? `<rect x="${pad}" y="${Math.round(height * 0.14)}" width="${Math.min(width - pad * 2, Math.max(150, badge.length * 14 + 44))}" height="42" rx="21" fill="${escapeXml(accent)}" fill-opacity="0.22" stroke="${escapeXml(accent)}" stroke-width="1.5" />
  <text x="${pad + 22}" y="${Math.round(height * 0.14) + 27}" fill="${escapeXml(textColor)}" font-family="Montserrat, Inter, Arial, sans-serif" font-size="18" font-weight="700" letter-spacing="1.2">${escapeXml(badge.toUpperCase())}</text>`
      : ""
  }
  ${headlineLines
    .map(
      (line, idx) =>
        `<text x="${pad}" y="${headlineStartY + idx * lineStep}" fill="${escapeXml(textColor)}" font-family="Montserrat, Inter, Arial, sans-serif" font-size="${headlineSize}" font-weight="800">${escapeXml(line)}</text>`
    )
    .join("\n  ")}
  ${subtitleLines
    .map(
      (line, idx) =>
        `<text x="${pad}" y="${subtitleStartY + idx * Math.round(subtitleSize * 1.45)}" fill="${escapeXml(textColor)}" fill-opacity="0.86" font-family="Montserrat, Inter, Arial, sans-serif" font-size="${subtitleSize}" font-weight="500">${escapeXml(line)}</text>`
    )
    .join("\n  ")}
  ${
    footerLeft || footerRight
      ? `<line x1="${pad}" y1="${height - pad - 44}" x2="${width - pad}" y2="${height - pad - 44}" stroke="${escapeXml(textColor)}" stroke-opacity="0.18" stroke-width="1.5" />
  <text x="${pad}" y="${height - pad - 12}" fill="${escapeXml(textColor)}" fill-opacity="0.82" font-family="Montserrat, Inter, Arial, sans-serif" font-size="20" font-weight="600">${escapeXml(footerLeft)}</text>
  <text x="${width - pad}" y="${height - pad - 12}" text-anchor="end" fill="${escapeXml(accent)}" font-family="Montserrat, Inter, Arial, sans-serif" font-size="20" font-weight="700">${escapeXml(footerRight)}</text>`
      : ""
  }
</svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

// Fallback generator for LinkedIn Posts if all models are unavailable or API key missing
export function getContextualLinkedInPosts(topic: string, persona?: string) {
  const cleanTopic = topic.trim() || "modern leadership and productivity";
  const authorBadge = persona ? `\n\n(Insight from perspective: ${persona.substring(0, 50)}...)` : "";

  return [
    {
      type: "Actionable Framework",
      text: `Most teams approach ${cleanTopic} completely backwards.\n\nHere are 3 tactical shifts that yield 10x output:\n\n1. Eliminate manual friction: Automate standard operational workflows before adding headcount.\n2. Standardize feedback loops: Review key metrics weekly rather than quarterly.\n3. Empower decentralized decisions: Give your team clear guardrails and autonomy.\n\nWhich of these 3 areas is your team currently prioritizing? Let's discuss in the comments.${authorBadge}`
    },
    {
      type: "Storytelling / Case Study",
      text: `Six months ago, our team was buried in repetitive tasks.\n\nWe decided to audit how much time was actually spent on high-leverage work versus busywork around ${cleanTopic}.\n\nThe result was eye-opening: over 40% of our week was lost to administrative drag.\n\nBy systematically integrating smart systems and AI assistance:\n• Cycle time dropped by 65%\n• Team focus and morale reached all-time highs\n• Creative output tripled\n\nThe future belongs to teams that leverage leverage, not just longer hours.${authorBadge}`
    },
    {
      type: "Contrarian / Thought Leadership",
      text: `Hard truth about ${cleanTopic}:\n\nTechnology doesn't replace great strategy—it amplifies whatever fundamentals you already have in place.\n\nIf your underlying processes are chaotic, automating them only creates automated chaos.\n\nBefore adopting new tools:\n✓ Clarify your core workflow\n✓ Define measurable outcomes\n✓ Train your team on prompt engineering and critical thinking\n\nAgree or disagree? Drop your thoughts below.${authorBadge}`
    }
  ];
}

// Fallback generator for YouTube Ideas
export function getContextualYouTubeIdeas(topic: string) {
  const clean = topic.trim() || "Modern Tech & Growth";
  return [
    {
      title: `I Tested ${clean} for 30 Days (The Honest Truth)`,
      views: "1.4M",
      avg: "210K",
      hook: "Curiosity + High-Stakes Experiment"
    },
    {
      title: `Why 95% of People Get ${clean} Completely Wrong`,
      views: "890K",
      avg: "140K",
      hook: "Contrarian + Mistake Warning"
    },
    {
      title: `The 10-Minute Guide to Mastering ${clean} in 2026`,
      views: "640K",
      avg: "95K",
      hook: "High Utility + Beginner Friendly"
    },
    {
      title: `Stop Doing This With ${clean} (Do This Instead)`,
      views: "1.1M",
      avg: "180K",
      hook: "Pattern Interrupt + Direct Advice"
    }
  ];
}

// Fallback generator for X (Twitter) Tweets
export function getContextualXTweets(topic: string) {
  const clean = topic.trim() || "productivity and AI";
  return [
    {
      text: `The biggest misconception about ${clean}:\n\nPeople think it's about doing more.\n\nIt's actually about doing less of what doesn't matter so you can master what does.`,
      type: "Punchy Hook"
    },
    {
      text: `3 steps to 10x your output with ${clean}:\n\n1. Audit your time this week\n2. Automate top 3 repetitive tasks\n3. Double down on creative leverage\n\nBookmark this for Monday morning.`,
      type: "Listicle"
    },
    {
      text: `If you master ${clean} in 2026, you're not competing with 99% of people.\n\nYou're operating in an entirely different league.`,
      type: "Bold Statement"
    }
  ];
}

// Fallback generator for Instagram Captions
export function getContextualInstaCaptions(topic: string) {
  const clean = topic.trim() || "growth and consistency";
  return [
    {
      text: `The secret to ${clean} isn't doing more hours—it's eliminating friction.\n\nSwipe left to see our 3-step breakdown 📲\n\nSave this post so you don't lose it! ✨\n\n#growthmindset #productivity #smartwork #consistency #leadership`,
      style: "Short & Punchy"
    },
    {
      text: `A year ago, I was constantly overwhelmed by ${clean}.\n\nI thought the answer was working weekends and drinking more coffee. Turns out, the real fix was building repeatable systems.\n\nHere's what changed everything for me:\n1️⃣ Prioritizing high-leverage tasks first thing\n2️⃣ Automating repetitive admin work\n3️⃣ Protecting 2 hours of deep work daily\n\nWhich one are you going to implement this week? Let me know below 👇`,
      style: "Story Mode"
    },
    {
      text: `Me pretending to be productive vs. me actually setting up systems for ${clean} 😅\n\nTag that one coworker who needs to see this! 👇`,
      style: "Relatable & Fun"
    }
  ];
}

// Master dispatch handler
export async function handleGeminiAction(
  action: string,
  payload: Record<string, unknown>,
  voiceDirective?: string
): Promise<unknown> {
  const effectiveVoice = action === "analyzeBrandVoice" ? undefined : voiceDirective;
  return voiceContextStorage.run(effectiveVoice || "", () => executeGeminiAction(action, payload));
}

async function executeGeminiAction(action: string, payload: Record<string, unknown>): Promise<unknown> {
  switch (action) {
    case "generateLinkedInPosts": {
      const topic = String(payload.topic || "");
      const persona = payload.persona ? String(payload.persona) : undefined;
      
      let prompt = `Generate 3 highly engaging, professional LinkedIn posts about "${topic}". Provide the text of the post and the type of format used (e.g., "Storytelling", "Actionable Advice", "Thought Leadership"). Keep them structured with good spacing.`;
      if (persona) {
        prompt += `\n\nCRITICAL INSTRUCTION: Write these posts strictly from the perspective of the following persona:\n"${persona}"\n
        Reflect strong leadership, actionable takeaways, industry expertise, and an authentic professional voice.`;
      }

      try {
        const parsed = await generateJsonWithFallback<Array<{ text: string; type: string }>>(prompt, {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                text: { type: Type.STRING },
                type: { type: Type.STRING },
              },
              required: ["text", "type"],
            },
          },
        });
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch (err) {
        if (isFatalAuthOrKeyError(err)) throw err;
        console.warn("[GeminiServer] generateLinkedInPosts API error, using contextual fallback:", err);
      }
      return getContextualLinkedInPosts(topic, persona);
    }

    case "rewriteLinkedInPost": {
      const post = String(payload.post || "");
      const style = String(payload.style || "actionable");
      const persona = payload.persona ? String(payload.persona) : undefined;
      
      let prompt = `Rewrite the following LinkedIn post to be more focused on ${style}:\n\n"${post}"\n\nReturn ONLY the rewritten text, formatted nicely for LinkedIn with appropriate line breaks and spacing.`;
      if (persona) {
        prompt += `\n\nMatch this persona's voice:\n"${persona}"`;
      }

      try {
        const text = await generateWithFallback(prompt);
        if (text && text.trim()) return text.trim();
      } catch (err) {
        if (isFatalAuthOrKeyError(err)) throw err;
        console.warn("[GeminiServer] rewriteLinkedInPost fallback applied:", err);
      }

      if (style.toLowerCase().includes("story")) {
        return `A quick lesson from my journey with this:\n\n${post}\n\nThe biggest takeaway? Consistency beats intensity every single time.`;
      }
      return `Key framework to remember:\n\n${post}\n\n• Action item: Implement one change this week.\n• Track your metrics after 7 days.`;
    }

    case "simulateLinkedInAlgorithm": {
      const post = String(payload.post || "");
      const prompt = `Simulate the LinkedIn algorithm for this post:\n\n"${post}"\n\nProvide an algorithmic score (0-100), estimated impressions (e.g., "25k"), estimated engagement rate (e.g., "3.5%"), and 1 sentence of feedback on how to improve it for a professional audience.`;
      
      try {
        const parsed = await generateJsonWithFallback<{ score: number; reach: string; engagement: string; feedback: string }>(prompt, {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.NUMBER },
              reach: { type: Type.STRING },
              engagement: { type: Type.STRING },
              feedback: { type: Type.STRING },
            },
            required: ["score", "reach", "engagement", "feedback"],
          },
        });
        if (parsed && typeof parsed.score === "number") return parsed;
      } catch (err) {
        if (isFatalAuthOrKeyError(err)) throw err;
        console.warn("[GeminiServer] simulateLinkedInAlgorithm fallback applied:", err);
      }

      const score = Math.floor(Math.random() * 20) + 75;
      return {
        score,
        reach: `${Math.floor(score * 2.2)}k`,
        engagement: `${(score / 22).toFixed(1)}%`,
        feedback: "High structural clarity with strong engagement potential; add a specific question at the end to drive comment velocity."
      };
    }

    case "generateYouTubeIdeas": {
      const topic = String(payload.topic || "");
      const prompt = `Generate 4 highly clickable, viral-style YouTube video ideas about "${topic}". For each idea, provide a catchy title, estimated outlier views (e.g., "1.2M"), average channel views (e.g., "150K"), and the psychological hook used (e.g., "Curiosity + Challenge").`;
      
      try {
        const parsed = await generateJsonWithFallback<Array<{ title: string; views: string; avg: string; hook: string }>>(prompt, {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                views: { type: Type.STRING },
                avg: { type: Type.STRING },
                hook: { type: Type.STRING },
              },
              required: ["title", "views", "avg", "hook"],
            },
          },
        });
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (err) {
        if (isFatalAuthOrKeyError(err)) throw err;
        console.warn("[GeminiServer] generateYouTubeIdeas fallback applied:", err);
      }
      return getContextualYouTubeIdeas(topic);
    }

    case "generateTitlesAndTags": {
      const topic = String(payload.topic || "");
      const prompt = `Generate 5 highly clickable, SEO-optimized YouTube title variations and 15 relevant SEO tags for a video about "${topic}". Format as JSON with "titles" (array of strings) and "tags" (array of strings).`;
      
      try {
        const parsed = await generateJsonWithFallback<{ titles: string[]; tags: string[] }>(prompt, {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              titles: { type: Type.ARRAY, items: { type: Type.STRING } },
              tags: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ["titles", "tags"],
          },
        });
        if (parsed?.titles && parsed?.tags) return parsed;
      } catch (err) {
        if (isFatalAuthOrKeyError(err)) throw err;
        console.warn("[GeminiServer] generateTitlesAndTags fallback applied:", err);
      }

      return {
        titles: [
          `How to Master ${topic} (Step-by-Step 2026 Guide)`,
          `Why 99% of People Fail at ${topic}`,
          `The Ultimate Blueprint for ${topic} That Actually Works`,
          `I Tested ${topic} So You Don't Have To`,
          `${topic} Mistakes You Need to Stop Making Now`
        ],
        tags: [
          topic.toLowerCase(),
          `${topic.toLowerCase()} tutorial`,
          `${topic.toLowerCase()} guide`,
          "productivity",
          "ai tools",
          "workflow optimization",
          "tech guide 2026",
          "how to boost productivity"
        ]
      };
    }

    case "generateXTweets": {
      const topic = String(payload.topic || "");
      const prompt = `Generate 4 highly engaging, viral-style X (Twitter) posts about "${topic}". Provide the text of the tweet and the type of hook used (e.g., "Thread Hook", "Controversial", "Listicle", "Myth Buster"). Keep them under 280 characters.`;
      
      try {
        const parsed = await generateJsonWithFallback<Array<{ text: string; type: string }>>(prompt, {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                text: { type: Type.STRING },
                type: { type: Type.STRING },
              },
              required: ["text", "type"],
            },
          },
        });
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (err) {
        if (isFatalAuthOrKeyError(err)) throw err;
        console.warn("[GeminiServer] generateXTweets fallback applied:", err);
      }
      return getContextualXTweets(topic);
    }

    case "generateInstaCaptions": {
      const topic = String(payload.topic || "");
      const prompt = `Generate 3 highly engaging Instagram captions about "${topic}". Provide the text of the caption (including emojis and 3-5 relevant hashtags) and the type of format used (e.g., "Short & Sweet", "Educational", "Storytelling"). Keep them formatted nicely for Instagram.`;
      
      try {
        const parsed = await generateJsonWithFallback<Array<{ text: string; type: string }>>(prompt, {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                text: { type: Type.STRING },
                type: { type: Type.STRING },
              },
              required: ["text", "type"],
            },
          },
        });
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (err) {
        if (isFatalAuthOrKeyError(err)) throw err;
        console.warn("[GeminiServer] generateInstaCaptions fallback applied:", err);
      }
      return getContextualInstaCaptions(topic).map((c) => ({
        text: c.text,
        type: c.style,
      }));
    }

    case "generateCarouselContent": {
      const topic = String(payload.topic || "");
      const persona = payload.persona ? String(payload.persona) : undefined;
      let prompt = `Generate a 5-slide LinkedIn carousel outline for the topic: "${topic}". 
      Also provide a 'globalTheme' description that defines a consistent visual style, color palette, and typography for all slides to ensure they look like a seamless, continuous carousel.
      For each slide, provide a title, the main content text (crisp, concise, max 2-3 short sentences), and a suggestion for the visual design.`;
      if (persona) {
        prompt += `\n\nCRITICAL INSTRUCTION: Write the content and suggest the visual theme strictly from the perspective of this persona:\n"${persona}"`;
      }
      
      try {
        const parsed = await generateJsonWithFallback<{
          globalTheme: string;
          slides: Array<{ title: string; content: string; visualSuggestion: string }>;
        }>(prompt, {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              globalTheme: { type: Type.STRING },
              slides: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    content: { type: Type.STRING },
                    visualSuggestion: { type: Type.STRING },
                  },
                  required: ["title", "content", "visualSuggestion"],
                },
              },
            },
            required: ["globalTheme", "slides"],
          },
        });
        if (parsed?.slides) return parsed;
      } catch (err) {
        if (isFatalAuthOrKeyError(err)) throw err;
        console.warn("[GeminiServer] generateCarouselContent fallback applied:", err);
      }

      return {
        globalTheme: "Modern deep navy and emerald gradient, Montserrat typography, clean vector cards.",
        slides: [
          { title: "The Productivity Trap", content: `Why working longer hours on ${topic} no longer works in 2026.`, visualSuggestion: "High contrast statistic card" },
          { title: "Shift 1: Friction Audit", content: "Identify repetitive administrative drag and eliminate manual bottlenecks.", visualSuggestion: "Process flow diagram" },
          { title: "Shift 2: AI Assistance", content: "Use smart models to draft, summarize, and automate standard ops.", visualSuggestion: "Split comparison matrix" },
          { title: "Shift 3: Deep Work Blocks", content: "Protect 90-minute uninterrupted creative sprints every morning.", visualSuggestion: "Calendar time-block illustration" },
          { title: "Your Action Step", content: "Audit one workflow today. Save this carousel for your team.", visualSuggestion: "Bold call-to-action bookmark card" }
        ]
      };
    }

    case "generatePollContent": {
      const topic = String(payload.topic || "");
      const persona = payload.persona ? String(payload.persona) : undefined;
      let prompt = `Create an engaging LinkedIn poll question with 4 options and a post caption for: "${topic}".`;
      if (persona) {
        prompt += `\n\nCRITICAL INSTRUCTION: Ensure the poll question and options reflect this persona:\n"${persona}"`;
      }
      
      try {
        const parsed = await generateJsonWithFallback<{
          question: string;
          options: string[];
          postContent: string;
        }>(prompt, {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              question: { type: Type.STRING },
              options: { type: Type.ARRAY, items: { type: Type.STRING } },
              postContent: { type: Type.STRING },
            },
            required: ["question", "options", "postContent"],
          },
        });
        if (parsed?.question && parsed?.options) return parsed;
      } catch (err) {
        if (isFatalAuthOrKeyError(err)) throw err;
        console.warn("[GeminiServer] generatePollContent fallback applied:", err);
      }

      return {
        question: `What is the biggest barrier to ${topic} in your team?`,
        options: [
          "Legacy systems / tool drag",
          "Lack of clear training",
          "Time constraints",
          "Leadership buy-in"
        ],
        postContent: `Curious to see where most teams stand on ${topic}.\n\nCast your vote below and let me know your thoughts in the comments!`
      };
    }

    case "remixEvergreenPost": {
      const originalTitle = String(payload.originalTitle || "Evergreen Viral Post");
      const originalContent = String(payload.originalContent || "");
      const originalPlatform = String(payload.originalPlatform || "linkedin");
      const targetPlatform = String(payload.targetPlatform || originalPlatform);
      const recycleDays = Number(payload.recycleDays || 60);

      const prompt = `You are a world-class social media viral ghostwriter for BrandPilot.
A creator published this high-performing post ${recycleDays} days ago on ${originalPlatform}:

--- ORIGINAL POST TITLE ---
${originalTitle}

--- ORIGINAL POST CONTENT ---
${originalContent}

Your mission:
Recycle this evergreen content for ${targetPlatform}. Generate 4 distinct, high-converting VIRAL HOOKS that capture the same core value or lesson from different psychological angles (Contrarian, Story/Curiosity, Metric/Step-by-step, Question/Debate).
Then, write a complete, beautifully formatted remixed post for ${targetPlatform} using the best hook angle.

Return strictly valid JSON with this exact schema:
{
  "summary": "1-sentence summary of the core insight preserved",
  "hooks": [
    {
      "id": "contrarian",
      "style": "Contrarian / Hot Take",
      "hookText": "The contrarian 1-2 sentence opening hook",
      "rationale": "Why this hook grabs attention",
      "estimatedVirality": 88
    },
    {
      "id": "narrative",
      "style": "Story / High-Stakes Narrative",
      "hookText": "The personal story / narrative opening hook",
      "rationale": "Why this hook evokes emotion or curiosity",
      "estimatedVirality": 92
    },
    {
      "id": "metric",
      "style": "Data & Framework",
      "hookText": "The metric or framework opening hook",
      "rationale": "Why this hook drives saves and shares",
      "estimatedVirality": 95
    },
    {
      "id": "question",
      "style": "Open Question & Debate",
      "hookText": "The thought-provoking opening question",
      "rationale": "Why this hook sparks replies and comments",
      "estimatedVirality": 86
    }
  ],
  "remixedPost": {
    "title": "Catchy remixed title",
    "content": "Complete remixed post body optimized for ${targetPlatform} with spacing and formatting",
    "platform": "${targetPlatform}",
    "suggestedHashtags": ["#Tag1", "#Tag2", "#Tag3"],
    "recommendedTimeToPost": "09:00 AM (Peak Engagement Window)"
  }
}`;

      try {
        const parsed = await generateJsonWithFallback<{
          summary: string;
          hooks: Array<Record<string, unknown>>;
          remixedPost: { content: string };
        }>(prompt, {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              hooks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    style: { type: Type.STRING },
                    hookText: { type: Type.STRING },
                    rationale: { type: Type.STRING },
                    estimatedVirality: { type: Type.NUMBER },
                  },
                  required: ["id", "style", "hookText", "rationale", "estimatedVirality"],
                },
              },
              remixedPost: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  content: { type: Type.STRING },
                  platform: { type: Type.STRING },
                  suggestedHashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
                  recommendedTimeToPost: { type: Type.STRING },
                },
                required: ["title", "content", "platform", "suggestedHashtags", "recommendedTimeToPost"],
              },
            },
            required: ["summary", "hooks", "remixedPost"],
          },
        });

        if (parsed?.hooks?.length && parsed?.remixedPost?.content) {
          return parsed;
        }
      } catch (err) {
        if (isFatalAuthOrKeyError(err)) throw err;
        console.warn("[GeminiServer] remixEvergreenPost fallback applied:", err);
      }

      // Intelligent Fallback Generator
      const cleanFirstLine = originalContent.split("\n")[0]?.replace(/^#+\s*/, "").trim() || originalTitle;
      return {
        summary: `Evergreen insight from "${originalTitle}": Repackaged after ${recycleDays} days for maximum reach on ${targetPlatform}.`,
        hooks: [
          {
            id: "contrarian",
            style: "Contrarian / Hot Take",
            hookText: `Most creators believe ${cleanFirstLine.substring(0, 50)}... but the data proves the exact opposite:`,
            rationale: "Pattern interrupts users by challenging orthodox thinking in your niche.",
            estimatedVirality: 91,
          },
          {
            id: "narrative",
            style: "Story / High-Stakes Narrative",
            hookText: `When I first tested this approach ${recycleDays} days ago, I was skeptical. Today, it completely runs our pipeline:`,
            rationale: "Story-based openings build immediate empathy and trust.",
            estimatedVirality: 93,
          },
          {
            id: "metric",
            style: "Data & Framework",
            hookText: `The 3-step framework that generated 10x ROI (and why 95% of builders miss step 2):`,
            rationale: "Specific numbered frameworks have the highest bookmark/save rates.",
            estimatedVirality: 96,
          },
          {
            id: "question",
            style: "Open Question & Debate",
            hookText: `What is the #1 mistake you see people making with this right now?`,
            rationale: "Direct questions signal discussion and boost initial algorithmic velocity.",
            estimatedVirality: 87,
          },
        ],
        remixedPost: {
          title: `Remix: ${originalTitle}`,
          content: `The 3-step framework that generated 10x ROI (and why 95% of builders miss step 2):\n\n${originalContent}\n\n---\n🔁 Recycled from our top-performing archive with updated 2026 data.`,
          platform: targetPlatform,
          suggestedHashtags: ["#ContentStrategy", "#Growth", "#CreatorEconomy", "#BrandPilot"],
          recommendedTimeToPost: "09:00 AM (Peak Engagement Window)",
        },
      };
    }

    case "repurposeForPlatforms": {
      const sourceTitle = String(payload.sourceTitle || "Content Post");
      const sourceContent = String(payload.sourceContent || "").trim();
      const sourcePlatform = String(payload.sourcePlatform || "linkedin");
      const targets = Array.isArray(payload.targets)
        ? (payload.targets as Array<{ platform: string; postTypeId: string; postTypeLabel: string }>)
        : [];

      if (!sourceContent || targets.length === 0) {
        return [];
      }

      const buildFallbackRepurpose = (target: { platform: string; postTypeId: string; postTypeLabel: string }) => {
        const cleanLines = sourceContent
          .split(/\n+/)
          .map((l) => l.trim())
          .filter(Boolean);
        const rawSentences = sourceContent
          .replace(/\n+/g, " ")
          .split(/(?<!\b\d+)(?<=[.!?])\s+/)
          .map((s) => s.trim())
          .filter((s) => s.length > 8);

        const clampTweet = (text: string, maxLen = 278): string => {
          const normalized = text.replace(/\s+/g, " ").trim();
          if (normalized.length <= maxLen) return normalized;
          const sliced = normalized.slice(0, maxLen - 1);
          const lastSpace = sliced.lastIndexOf(" ");
          return (lastSpace > 80 ? sliced.slice(0, lastSpace) : sliced).trim() + "…";
        };

        const extractKeyPoints = (): string[] => {
          const numberedOrBullets = cleanLines.filter(
            (l) => /^(\d+[.)]|[-•✓▸])/.test(l) || l.length > 35
          );
          const pool =
            numberedOrBullets.length >= 3
              ? numberedOrBullets
              : rawSentences.length >= 2
              ? rawSentences
              : cleanLines;
          return pool.slice(0, 5);
        };

        const keyPoints = extractKeyPoints();
        const hookSentence = rawSentences[0] || cleanLines[0] || sourceTitle;

        if (target.platform === "x" && target.postTypeId === "thread_tweet") {
          const tweets: string[] = [];
          const bodyCandidates = keyPoints
            .filter((p) => p !== hookSentence && !hookSentence.includes(p))
            .slice(0, 4);
          const total = Math.max(3, bodyCandidates.length + 2);

          tweets.push(
            clampTweet(`1/${total} ${sourceTitle}\n\n${hookSentence} 🧵👇`, 276)
          );

          bodyCandidates.forEach((pt, idx) => {
            const cleanedPt = pt.replace(/^(\d+[.)]\s*|[-•✓▸]\s*)/, "");
            tweets.push(clampTweet(`${idx + 2}/${total} ${cleanedPt}`, 276));
          });

          if (tweets.length < total - 1) {
            const extra = rawSentences.find((s) => !hookSentence.includes(s)) || "Small execution shifts compound fast when your team stays consistent.";
            tweets.push(clampTweet(`${tweets.length + 1}/${total} Key takeaway: ${extra}`, 276));
          }

          tweets.push(
            clampTweet(
              `${tweets.length + 1}/${total} Bookmark this thread if it helped.\n\nWhich step are you applying first? Reply below.`,
              276
            )
          );

          // Ensure numbering matches exact final array length
          const finalTweets = tweets.map((t, i) =>
            clampTweet(t.replace(/^\d+\/\d+\s*/, `${i + 1}/${tweets.length} `), 278)
          );

          return {
            platform: target.platform,
            postTypeId: target.postTypeId,
            postTypeLabel: target.postTypeLabel,
            title: `${sourceTitle} (X Thread)`,
            content: finalTweets.join("\n\n"),
            tweets: finalTweets,
            formatNote: `${finalTweets.length}-part X thread · Each tweet ≤ 280 chars`,
          };
        }

        if (target.platform === "x" && (target.postTypeId === "single_tweet" || target.postTypeId === "hot_take")) {
          const core =
            target.postTypeId === "hot_take"
              ? `Unpopular take on ${sourceTitle.toLowerCase()}:\n\n${rawSentences[0] || hookSentence}\n\nMost teams overcomplicate it. Execution wins.`
              : `${hookSentence}\n\n${rawSentences[1] || sourceTitle}`;
          const single = clampTweet(core, 276);
          return {
            platform: target.platform,
            postTypeId: target.postTypeId,
            postTypeLabel: target.postTypeLabel,
            title: `${sourceTitle} (X Post)`,
            content: single,
            tweets: [single],
            formatNote: `Single X post · ${single.length}/280 chars`,
          };
        }

        if (target.platform === "instagram") {
          if (target.postTypeId === "carousel_slides") {
            const slides = [
              `SLIDE 1 (Cover): ${sourceTitle.toUpperCase()}`,
              ...keyPoints.slice(0, 4).map((p, i) => `SLIDE ${i + 2}: ${p.replace(/^(\d+[.)]\s*|[-•✓▸]\s*)/, "")}`),
              `SLIDE ${Math.min(6, keyPoints.slice(0, 4).length + 2)} (CTA): Save this post & share with your team!`,
            ];
            return {
              platform: target.platform,
              postTypeId: target.postTypeId,
              postTypeLabel: target.postTypeLabel,
              title: `${sourceTitle} (IG Carousel)`,
              content: slides.join("\n\n"),
              formatNote: `${slides.length}-slide Instagram carousel deck`,
            };
          }
          if (target.postTypeId === "reel_script") {
            const script = `[HOOK · 0-3s]\n"Stop scrolling — ${hookSentence}"\n\n[BODY · 3-30s]\n${keyPoints
              .slice(0, 3)
              .map((p, i) => `Point ${i + 1}: ${p}`)
              .join("\n")}\n\n[CTA · 30-40s]\n"Comment 'PLAYBOOK' and I'll send you the full checklist."`;
            return {
              platform: target.platform,
              postTypeId: target.postTypeId,
              postTypeLabel: target.postTypeLabel,
              title: `${sourceTitle} (Reel Script)`,
              content: script,
              formatNote: "Spoken 35s Instagram Reel script",
            };
          }
          const igCaption = `${hookSentence}\n\nHere is what actually moves the needle:\n${keyPoints
            .slice(0, 3)
            .map((p) => `✨ ${p.replace(/^(\d+[.)]\s*|[-•✓▸]\s*)/, "")}`)
            .join("\n")}\n\nSave this for later and drop your take below 👇\n\n#CreatorGrowth #ContentStrategy #MarketingTips #BrandBuilding`;
          return {
            platform: target.platform,
            postTypeId: target.postTypeId,
            postTypeLabel: target.postTypeLabel,
            title: `${sourceTitle} (IG Caption)`,
            content: igCaption,
            formatNote: "Story-driven IG caption + niche hashtags",
          };
        }

        if (target.platform === "pinterest") {
          if (target.postTypeId === "graphic_pin") {
            const checklistItems = keyPoints
              .slice(0, 4)
              .map((p, i) => `Step ${i + 1}: ${p.replace(/^(\d+[.)]\s*|[-•✓▸]\s*)/, "")}`)
              .join("\n");
            const rawPin = `${sourceTitle} — Step-by-Step Checklist:\n${checklistItems}\nSave this checklist pin for later!`;
            const pinDesc = rawPin.length > 490 ? rawPin.slice(0, 487).trim() + "…" : rawPin;
            return {
              platform: target.platform,
              postTypeId: target.postTypeId,
              postTypeLabel: target.postTypeLabel,
              title: `${sourceTitle} (Checklist Pin)`,
              content: pinDesc,
              formatNote: `Step-by-step Checklist Pin (${pinDesc.length}/500 chars)`,
            };
          }
          const pinRaw = `${sourceTitle} — ${keyPoints.slice(0, 2).join(" ")} Save this Idea Pin checklist for your workflow.`;
          const pinDesc = pinRaw.length > 490 ? pinRaw.slice(0, 487).trim() + "…" : pinRaw;
          return {
            platform: target.platform,
            postTypeId: target.postTypeId,
            postTypeLabel: target.postTypeLabel,
            title: sourceTitle,
            content: pinDesc,
            formatNote: `SEO Pinterest Pin (${pinDesc.length}/500 chars)`,
          };
        }

        if (target.platform === "reddit") {
          if (target.postTypeId === "case_study") {
            const caseStudy = `**Context & Setup**\n${hookSentence}\n\n**What We Tested & Observed**\n${keyPoints
              .slice(0, 4)
              .map((p, i) => `${i + 1}. ${p.replace(/^(\d+[.)]\s*|[-•✓▸]\s*)/, "")}`)
              .join("\n")}\n\n**Key Takeaway**\nConsistency and execution mattered more than complexity. Happy to share exact metrics or answer questions in the comments.`;
            return {
              platform: target.platform,
              postTypeId: target.postTypeId,
              postTypeLabel: target.postTypeLabel,
              title: `[Case Study] ${sourceTitle}`,
              content: caseStudy,
              formatNote: "Tactical Markdown case study for niche subreddits",
            };
          }
          const redditPost = `TL;DR: ${hookSentence}\n\nWe tested this across recent workflows and documented what actually worked without fluff:\n\n${keyPoints
            .slice(0, 4)
            .map((p) => `- ${p.replace(/^(\d+[.)]\s*|[-•✓▸]\s*)/, "")}`)
            .join("\n")}\n\nCurious how others in this community are handling this—what has worked best for you so far?`;
          return {
            platform: target.platform,
            postTypeId: target.postTypeId,
            postTypeLabel: target.postTypeLabel,
            title: `${sourceTitle} — breakdown & lessons learned`,
            content: redditPost,
            formatNote: "No-hype Markdown discussion formatted for subreddits",
          };
        }

        if (target.platform === "youtube") {
          const ytCommunity = `${sourceTitle}\n\n${hookSentence}\n\nQuick breakdown for the community:\n${keyPoints
            .slice(0, 3)
            .map((p) => `• ${p.replace(/^(\d+[.)]\s*|[-•✓▸]\s*)/, "")}`)
            .join("\n")}\n\nVote or drop a comment—what part of this resonates most with your workflow?`;
          return {
            platform: target.platform,
            postTypeId: "community_post",
            postTypeLabel: target.postTypeLabel || "Community Post",
            title: sourceTitle,
            content: ytCommunity,
            formatNote: "YouTube Community Tab post + engagement prompt",
          };
        }

        // LinkedIn fallback
        if (target.postTypeId === "linkedin_carousel") {
          const liSlides = [
            `SLIDE 1 (Cover): ${sourceTitle}`,
            ...keyPoints.slice(0, 4).map((p, i) => `SLIDE ${i + 2}: ${p.replace(/^(\d+[.)]\s*|[-•✓▸]\s*)/, "")}`),
            `SLIDE ${Math.min(6, keyPoints.slice(0, 4).length + 2)} (Summary & CTA): Which slide resonated most? Comment below.`,
          ];
          return {
            platform: target.platform,
            postTypeId: target.postTypeId,
            postTypeLabel: target.postTypeLabel,
            title: `${sourceTitle} (LinkedIn Carousel)`,
            content: liSlides.join("\n\n"),
            formatNote: `${liSlides.length}-slide LinkedIn B2B carousel outline`,
          };
        }

        const liPost = `${sourceTitle}\n\n${cleanLines.join("\n\n")}\n\nWhat would you add to this framework?`;
        return {
          platform: target.platform,
          postTypeId: target.postTypeId,
          postTypeLabel: target.postTypeLabel,
          title: sourceTitle,
          content: liPost,
          formatNote: "LinkedIn narrative post format",
        };
      };

      const clampShort = (text: string, maxLen: number): string => {
        const cleaned = text.trim();
        if (cleaned.length <= maxLen) return cleaned;
        const sliced = cleaned.slice(0, maxLen - 1);
        const lastSpace = sliced.lastIndexOf(" ");
        return (lastSpace > Math.floor(maxLen * 0.5) ? sliced.slice(0, lastSpace) : sliced).trim() + "…";
      };

      const prompt = `You are an expert social media strategist and copywriter for BrandPilot AI.
Repurpose the following ${sourcePlatform} post into native, high-performing posts for the exact requested target platforms and post types.

SOURCE TITLE: ${sourceTitle}
SOURCE CONTENT:
"""
${sourceContent.substring(0, 4000)}
"""

REQUESTED TARGETS:
${targets.map((t, i) => `${i + 1}. platform="${t.platform}", postTypeId="${t.postTypeId}", postTypeLabel="${t.postTypeLabel}"`).join("\n")}

CRITICAL FORMATTING RULES PER TARGET:
- If platform is "x" and postTypeId is "thread_tweet": Convert the content into a 4 to 6 tweet viral X thread. Every single tweet in the "tweets" array MUST be strictly under 275 characters, numbered ("1/6 ...", "2/6 ..."), with Tweet 1 as an irresistible hook and the last tweet as a crisp takeaway/CTA. Also set "content" to the tweets joined by "\\n\\n".
- If platform is "x" and postTypeId is "single_tweet": Output one crisp, standalone takeaway tweet strictly under 275 characters in both "content" and "tweets" (1-element array).
- If platform is "x" and postTypeId is "hot_take": Output one bold, contrarian conversation-starter tweet strictly under 275 characters in both "content" and "tweets" (1-element array).
- If platform is "instagram" and postTypeId is "caption_hashtags": Write an engaging, storytelling Instagram caption with scannable line breaks, a save/comment CTA, and 5-8 niche hashtags.
- If platform is "instagram" and postTypeId is "carousel_slides": Structure as SLIDE 1 (Cover Hook), SLIDE 2..5 (Key Takeaways), and FINAL SLIDE (CTA).
- If platform is "instagram" and postTypeId is "reel_script": Write a spoken 30-45s Reel script with [HOOK 0-3s], [BODY 3-30s] visual/spoken cues, and [CTA 30-40s].
- If platform is "youtube" and postTypeId is "community_post": Format natively as a YouTube Community Tab text post with a strong hook, scannable takeaways, and an engagement question (never write a video or Shorts script).
- If platform is "pinterest" and postTypeId is "idea_pin": Keep "content" strictly under 480 characters, keyword-rich, actionable SEO Idea Pin description.
- If platform is "pinterest" and postTypeId is "graphic_pin": Keep "content" strictly under 480 characters formatted as a concise Step-by-Step Checklist Pin summary.
- If platform is "reddit" and postTypeId is "subreddit_discussion": Remove marketing hype, hashtags, and self-promotion. Write authentic community-friendly Markdown with a TL;DR and an open discussion question.
- If platform is "reddit" and postTypeId is "case_study": Write a tactical, transparent Markdown case study (Context, What We Tested, Takeaways) with zero promotional fluff.
- If platform is "linkedin" and postTypeId is "thought_leadership": Format with punchy hook lines, scannable B2B spacing, and a closing question.
- If platform is "linkedin" and postTypeId is "linkedin_carousel": Structure as SLIDE 1..N multi-slide B2B framework outline ready for document carousel upload.

Return a JSON array with one entry per requested target, matching its exact platform, postTypeId, and postTypeLabel.`;

      try {
        const parsed = await generateJsonWithFallback<Array<Record<string, unknown>>>(prompt, {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                platform: { type: Type.STRING },
                postTypeId: { type: Type.STRING },
                postTypeLabel: { type: Type.STRING },
                title: { type: Type.STRING },
                content: { type: Type.STRING },
                tweets: { type: Type.ARRAY, items: { type: Type.STRING } },
                formatNote: { type: Type.STRING },
              },
              required: ["platform", "postTypeId", "postTypeLabel", "title", "content", "formatNote"],
            },
          },
        });
        if (Array.isArray(parsed) && parsed.length > 0) {
          return targets.map((target) => {
            const match = parsed.find(
              (item: Record<string, unknown>) =>
                String(item.platform || "").toLowerCase() === target.platform.toLowerCase() &&
                String(item.postTypeId || "").toLowerCase() === target.postTypeId.toLowerCase()
            ) || parsed.find(
              (item: Record<string, unknown>) =>
                String(item.platform || "").toLowerCase() === target.platform.toLowerCase()
            );

            if (!match || typeof match.content !== "string" || !match.content.trim()) {
              return buildFallbackRepurpose(target);
            }

            const rawTitle = typeof match.title === "string" && match.title.trim()
              ? match.title.trim()
              : sourceTitle;
            const rawFormatNote = typeof match.formatNote === "string" && match.formatNote.trim()
              ? match.formatNote.trim()
              : `${target.postTypeLabel} adaptation`;

            if (target.platform === "x") {
              if (target.postTypeId === "thread_tweet") {
                const rawTweets: string[] = Array.isArray(match.tweets) && match.tweets.length > 0
                  ? match.tweets.map((tw: unknown) => clampShort(String(tw || ""), 280)).filter(Boolean)
                  : match.content
                      .split(/\n{2,}/)
                      .map((tw: string) => clampShort(tw, 280))
                      .filter(Boolean);
                const normalizedTweets = rawTweets.length > 0
                  ? rawTweets
                  : (buildFallbackRepurpose(target).tweets || [clampShort(match.content, 280)]);
                return {
                  platform: target.platform,
                  postTypeId: target.postTypeId,
                  postTypeLabel: target.postTypeLabel,
                  title: rawTitle,
                  content: normalizedTweets.join("\n\n"),
                  tweets: normalizedTweets,
                  formatNote: `${normalizedTweets.length}-part X thread · Each tweet ≤ 280 chars`,
                };
              }
              const singleTweet = clampShort(
                Array.isArray(match.tweets) && match.tweets[0] ? String(match.tweets[0]) : match.content,
                280
              );
              return {
                platform: target.platform,
                postTypeId: target.postTypeId,
                postTypeLabel: target.postTypeLabel,
                title: rawTitle,
                content: singleTweet,
                tweets: [singleTweet],
                formatNote: `${target.postTypeLabel} · ${singleTweet.length}/280 chars`,
              };
            }

            if (target.platform === "pinterest") {
              const pinContent = clampShort(match.content, 495);
              return {
                platform: target.platform,
                postTypeId: target.postTypeId,
                postTypeLabel: target.postTypeLabel,
                title: rawTitle,
                content: pinContent,
                formatNote: `${target.postTypeLabel} (${pinContent.length}/500 chars)`,
              };
            }

            return {
              platform: target.platform,
              postTypeId: target.postTypeId,
              postTypeLabel: target.postTypeLabel,
              title: rawTitle,
              content: match.content.trim(),
              formatNote: rawFormatNote,
            };
          });
        }
      } catch (err) {
        if (isFatalAuthOrKeyError(err)) throw err;
        console.warn("[GeminiServer] repurposeForPlatforms API error, using smart contextual converter:", err);
      }

      return targets.map(buildFallbackRepurpose);
    }

    case "analyzeBrandVoice": {
      const name = String(payload.name || "Custom Brand Voice").trim();
      const sourceType = String(payload.sourceType || "posts");
      const rawText = String(payload.rawText || "").trim();

      const extractFallbackVoice = () => {
        const lines = rawText
          .split(/\n+/)
          .map((l) => l.trim())
          .filter((l) => l.length > 15);
        const avgSentenceLen =
          rawText.split(/[.!?]+/).filter((s) => s.trim().length > 0).length || 1;
        const words = rawText
          .toLowerCase()
          .replace(/[^a-z0-9\s-]/g, " ")
          .split(/\s+/)
          .filter((w) => w.length > 4);
        const stopWords = new Set([
          "about", "their", "there", "these", "those", "which", "where", "would", "could", "should",
          "every", "other", "after", "before", "being", "having", "using", "through", "between", "because",
        ]);
        const freq = new Map<string, number>();
        for (const w of words) {
          if (!stopWords.has(w)) {
            freq.set(w, (freq.get(w) || 0) + 1);
          }
        }
        const topWords = Array.from(freq.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5)
          .map(([w]) => w);

        const usesNumbers = /\d+%|\d+\s*(days|hours|steps|ways)/i.test(rawText);
        const usesQuestions = rawText.includes("?");
        const toneTraits = [
          usesNumbers ? "Metric-Driven" : "Clear & Practical",
          avgSentenceLen > 8 ? "Scannable & Punchy" : "Structured & Narrative",
          usesQuestions ? "Conversational" : "Authoritative",
        ];
        const sampleHook = lines[0]
          ? lines[0].slice(0, 140)
          : `Here is how ${name} approaches practical execution without generic fluff:`;

        return {
          summary: `Distilled from your ${sourceType} sample (${rawText.length.toLocaleString()} chars): ${toneTraits.join(", ").toLowerCase()} style focused on ${topWords.slice(0, 3).join(", ") || "clear takeaways"}.`,
          toneTraits,
          cadencePattern: usesQuestions
            ? "Direct opening hook → 2–3 tight paragraphs or numbered steps → engaging question"
            : "Sharp thesis statement → concrete breakdown → crisp closing takeaway",
          vocabularyCues: topWords.length > 0 ? topWords : ["workflow", "results", "system", "practical"],
          avoidList: ["synergy", "delve", "game-changer", "unlock your potential"],
          sampleHook,
          directivePrompt: `Adopt the "${name}" voice: stay ${toneTraits.join(", ").toLowerCase()}, mirror the rhythm of "${sampleHook.slice(0, 80)}", favor concrete terms like ${topWords.slice(0, 3).join(", ") || "actionable steps"}, and avoid generic hype.`,
        };
      };

      const prompt = `Analyze the following ${sourceType} writing samples for brand voice "${name}" and extract a reusable Brand Voice DNA profile.

SAMPLES:
"""
${rawText.slice(0, 8000)}
"""

Return structured JSON with:
- summary: 1-2 sentence synthesis of the voice personality
- toneTraits: 3 concise adjectives/phrases (e.g. "Direct & Operator-Led")
- cadencePattern: sentence/paragraph rhythm description
- vocabularyCues: 4-6 characteristic words/phrases used naturally
- avoidList: 3-4 cliché words this voice avoids
- sampleHook: an example 1-line opening hook written in this exact voice
- directivePrompt: clear system instruction telling copywriters how to write in this exact voice`;

      try {
        const parsed = await generateJsonWithFallback<{ summary: string }>(prompt, {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              toneTraits: { type: Type.ARRAY, items: { type: Type.STRING } },
              cadencePattern: { type: Type.STRING },
              vocabularyCues: { type: Type.ARRAY, items: { type: Type.STRING } },
              avoidList: { type: Type.ARRAY, items: { type: Type.STRING } },
              sampleHook: { type: Type.STRING },
              directivePrompt: { type: Type.STRING },
            },
            required: [
              "summary",
              "toneTraits",
              "cadencePattern",
              "vocabularyCues",
              "avoidList",
              "sampleHook",
              "directivePrompt",
            ],
          },
        });
        if (parsed && typeof parsed.summary === "string") {
          return parsed;
        }
      } catch (err) {
        if (isFatalAuthOrKeyError(err)) throw err;
        console.warn("[GeminiServer] analyzeBrandVoice fallback applied:", err);
      }

      return extractFallbackVoice();
    }

    case "draftInboxReply": {
      const platform = String(payload.platform || "linkedin");
      const interactionType = String(payload.interactionType || "comment");
      const senderName = String(payload.senderName || "there").split(" ")[0];
      const content = String(payload.content || "");
      const postTitle = String(payload.postTitle || "");

      const prompt = `Write a concise, natural, human-sounding reply to a ${platform} ${interactionType} from ${senderName}.
${postTitle ? `Original Post: "${postTitle}"` : ""}
Incoming Message: "${content}"

Keep it under 280 characters, helpful, conversational, and free of corporate buzzwords. Return ONLY the reply text.`;

      try {
        const text = await generateWithFallback(prompt);
        if (text && text.trim()) {
          return { reply: text.trim().replace(/^["']|["']$/g, "") };
        }
      } catch (err) {
        if (isFatalAuthOrKeyError(err)) throw err;
        console.warn("[GeminiServer] draftInboxReply fallback applied:", err);
      }

      const lower = content.toLowerCase();
      if (lower.includes("guide") || lower.includes("template") || lower.includes("link")) {
        return {
          reply: `Hey ${senderName} — appreciate you reading! Happy to share the full breakdown and resource link with you here.`,
        };
      }
      if (lower.includes("how") || lower.includes("connect") || lower.includes("attribut")) {
        return {
          reply: `Great question, ${senderName}! We tie every link back with UTM short links so you can see exact clicks per post in real time.`,
        };
      }
      return {
        reply: `Thanks for jumping in, ${senderName}! Glad that resonated — happy to share the behind-the-scenes details if helpful.`,
      };
    }

    case "repurposeContent": {
      const sourceType = String(payload.sourceType || "article");
      const content = String(payload.content || "").trim();
      const tone = String(payload.tone || "Professional");
      const postLength = String(payload.postLength || "Standard (1300 chars)");
      const targetPlatform = String(payload.targetPlatform || "LinkedIn");

      const prompt = `Repurpose the following ${sourceType} source material into a high-performing ${targetPlatform} post.

Source Content:
"""
${content.slice(0, 8000)}
"""

Tone of Voice: ${tone}
Target Length: ${postLength}

Requirements:
- Start with a sharp, curiosity-driven hook.
- Extract concrete takeaways formatted for readability on ${targetPlatform}.
- End with an engaging question or CTA.
- Return ONLY the finished post text ready to publish.`;

      try {
        const text = await generateWithFallback(prompt);
        if (text && text.trim()) {
          return { text: text.trim() };
        }
      } catch (err) {
        if (isFatalAuthOrKeyError(err)) throw err;
        console.warn("[GeminiServer] repurposeContent fallback applied:", err);
      }

      return {
        text: `Key takeaways from this ${sourceType} breakdown:\n\n1. Start with the biggest bottleneck holding back results.\n2. Replace complex steps with one repeatable weekly workflow.\n3. Measure actual outcomes over the next 14 days.\n\nSource reference: ${content.slice(0, 120)}${content.length > 120 ? "..." : ""}\n\nWhich of these steps are you prioritizing first?`,
      };
    }

    case "generatePostFromTranscript": {
      const transcript = String(payload.transcript || "").trim();
      const persona = String(payload.persona || "My Default Style");
      const formatting = String(payload.formatting || "Short Sentences");
      const targetPlatform = String(payload.targetPlatform || "LinkedIn");

      const prompt = `Turn the following spoken voice transcript into a polished, publish-ready ${targetPlatform} post.

Voice Transcript:
"""
${transcript.slice(0, 8000)}
"""

Voice Persona: ${persona}
Formatting Style: ${formatting}

Requirements:
- Preserve the speaker's core insight and authentic voice.
- Open with a strong scroll-stopping first line.
- Format cleanly according to "${formatting}" so it scans effortlessly.
- Close with a natural conversation starter.
- Return ONLY the finished post text.`;

      try {
        const text = await generateWithFallback(prompt);
        if (text && text.trim()) {
          return { text: text.trim() };
        }
      } catch (err) {
        if (isFatalAuthOrKeyError(err)) throw err;
        console.warn("[GeminiServer] generatePostFromTranscript fallback applied:", err);
      }

      const sentences = transcript
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const hook = sentences[0] || "Here is a quick thought worth sharing:";
      const rest = sentences.slice(1).join("\n\n") || transcript;
      return {
        text: `${hook}\n\n${rest}\n\nWhat is your take on this?`,
      };
    }

    case "transcribeAudio": {
      const base64Data = String(payload.base64Data || "");
      const mimeType = String(payload.mimeType || "audio/webm");

      if (!base64Data) {
        throw new Error("Audio payload is empty.");
      }

      const ai = getAiClient();
      if (!ai) {
        throw new Error("NO_API_KEY");
      }

      let lastErr: unknown = null;
      for (const model of TRANSCRIBE_MODELS) {
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            const transcript = await runWithTimeout(
              async (abortSignal) => {
                const response = await ai.models.generateContent({
                  model,
                  contents: {
                    parts: [
                      {
                        inlineData: {
                          mimeType,
                          data: base64Data,
                        },
                      },
                      {
                        text: "Transcribe the spoken words in this audio recording verbatim with clean punctuation and paragraph breaks. Do not add commentary—return ONLY the transcript text.",
                      },
                    ],
                  },
                  config: { abortSignal },
                });
                return response?.text?.trim() || "";
              },
              25000,
              `Audio transcription ${model}`
            );
            if (transcript) {
              return { transcript };
            }
            throw new Error(`Empty transcript from ${model}`);
          } catch (err: unknown) {
            if (isFatalAuthOrKeyError(err)) {
              throw err;
            }
            lastErr = err;
            console.warn(
              `[GeminiServer] Audio transcription on ${model} attempt ${attempt + 1} failed:`,
              (err as Error).message
            );
            if (isModelNotFoundError(err)) break;
            if (attempt === 0) {
              await sleep(400 + Math.floor(Math.random() * 200));
            }
          }
        }
      }

      throw lastErr || new Error("Audio transcription failed across all models");
    }

    case "generateThumbnailsAndTitles": {
      const topic = String(payload.topic || "");
      return await generateJsonWithFallback(
        `Generate 3 catchy YouTube titles and 3 high-CTR thumbnail concepts for a video about "${topic}".`,
        {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              titles: { type: Type.ARRAY, items: { type: Type.STRING } },
              thumbnails: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    concept: { type: Type.STRING },
                    desc: { type: Type.STRING },
                  },
                  required: ["concept", "desc"],
                },
              },
            },
            required: ["titles", "thumbnails"],
          },
        }
      );
    }

    case "generatePinterestPinFromUrl": {
      const url = String(payload.url || "");
      const aspectRatio = String(payload.aspectRatio || "3:4");
      let summaryText = "";
      try {
        summaryText = await generateWithFallback(
          `Analyze this blog post URL and extract the core topic, a short punchy Pinterest Pin headline (max 7 words), a concise 1-sentence subtitle, and a 2-word category badge. URL: ${url}`,
          {
            tools: [{ urlContext: {} }],
          }
        );
      } catch (err) {
        if (isFatalAuthOrKeyError(err)) throw err;
        summaryText = `Pinterest visual summary for ${url}`;
      }

      const spec = await generateJsonWithFallback<{
        headline?: string;
        subtitle?: string;
        badge?: string;
        bgStart?: string;
        bgEnd?: string;
        accent?: string;
        domainLabel?: string;
      }>(
        `Based on this article context:\n${summaryText}\n\nURL: ${url}\n\nReturn JSON with: headline (max 7 words), subtitle (max 14 words), badge (max 2 words), bgStart (dark rich hex color like #1F122B), bgEnd (deep matching hex color), accent (vibrant hex color), domainLabel (short clean domain name).`,
        {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: { type: Type.STRING },
              subtitle: { type: Type.STRING },
              badge: { type: Type.STRING },
              bgStart: { type: Type.STRING },
              bgEnd: { type: Type.STRING },
              accent: { type: Type.STRING },
              domainLabel: { type: Type.STRING },
            },
            required: ["headline", "subtitle", "badge", "bgStart", "bgEnd", "accent", "domainLabel"],
          },
        }
      );

      const dims =
        aspectRatio === "1:1"
          ? { width: 1000, height: 1000 }
          : aspectRatio === "9:16"
          ? { width: 1080, height: 1920 }
          : { width: 1000, height: 1333 };

      return buildVisualSvgDataUrl({
        width: dims.width,
        height: dims.height,
        bgStart: spec.bgStart || "#23122B",
        bgEnd: spec.bgEnd || "#3E1833",
        accent: spec.accent || "#F43F5E",
        badge: spec.badge || "PIN GUIDE",
        headline: spec.headline || "Save This Strategy",
        subtitle: spec.subtitle || "",
        footerLeft: spec.domainLabel || "",
        footerRight: "SAVE PIN",
      });
    }

    case "generatePinSEO": {
      const topic = String(payload.topic || "");
      return await generateJsonWithFallback(
        `Generate 3 highly clickable, SEO-optimized Pinterest pin titles and 3 keyword-rich Pinterest pin descriptions for the topic: "${topic}". The descriptions should include relevant hashtags at the end.`,
        {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              titles: { type: Type.ARRAY, items: { type: Type.STRING } },
              descriptions: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ["titles", "descriptions"],
          },
        }
      );
    }

    case "analyzeBoardStrategy": {
      const niche = String(payload.niche || "");
      return await generateJsonWithFallback(
        `Analyze the Pinterest niche: "${niche}". Provide a board strategy including 5 recommended board names with SEO-optimized descriptions, and 3-5 core content pillars to focus on.`,
        {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              boards: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    description: { type: Type.STRING },
                  },
                  required: ["name", "description"],
                },
              },
              contentPillars: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ["boards", "contentPillars"],
          },
        }
      );
    }

    case "generateIdeaPinStoryboard": {
      const topic = String(payload.topic || "");
      const pages = String(payload.pages || "3-5 Pages");
      return await generateJsonWithFallback(
        `Generate a Pinterest Idea Pin storyboard for the topic/goal: "${topic}". The storyboard should have approximately ${pages}. For each slide, provide the visual concept, the text overlay to display on screen, and a short script or caption. Also provide a catchy title for the Idea Pin.`,
        {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              slides: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    pageNumber: { type: Type.NUMBER },
                    visual: { type: Type.STRING },
                    textOverlay: { type: Type.STRING },
                    script: { type: Type.STRING },
                  },
                  required: ["pageNumber", "visual", "textOverlay", "script"],
                },
              },
            },
            required: ["title", "slides"],
          },
        }
      );
    }

    case "generateSmartSchedule": {
      const niche = String(payload.niche || "");
      return await generateJsonWithFallback(
        `Generate a smart Pinterest scheduling strategy for the niche: "${niche}". Provide 3 optimal times to pin (day and time), and 3 ideas for an upcoming queue (title and a scheduled time like "Today, 3:00 PM").`,
        {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              bestTimes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    day: { type: Type.STRING },
                    time: { type: Type.STRING },
                  },
                  required: ["day", "time"],
                },
              },
              queue: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    time: { type: Type.STRING },
                  },
                  required: ["title", "time"],
                },
              },
            },
            required: ["bestTimes", "queue"],
          },
        }
      );
    }

    case "generateYouTubeScript": {
      const title = String(payload.title || "");
      const hook = String(payload.hook || "");
      return await generateWithFallback(
        `Write a YouTube video script for a video titled "${title}". The video uses a "${hook}" hook.\nFormat the script clearly with headings like [HOOK], [INTRO], [BODY], [OUTRO] and include estimated timestamps in parentheses like (0:00-0:15) below each heading.\nSeparate sections with blank lines. Keep it engaging and fast-paced.`
      );
    }

    case "modifyYouTubeScript": {
      const script = String(payload.script || "");
      const instruction = String(payload.instruction || "");
      return await generateWithFallback(
        `Here is a YouTube script:\n\n${script}\n\nPlease modify this script based on the following instruction: ${instruction}. Return ONLY the modified script.`
      );
    }

    case "analyzeCompetitor": {
      const url = String(payload.url || "");
      const parsed = await generateJsonWithFallback<Record<string, unknown>>(
        `Analyze the YouTube channel URL: "${url}". Provide a realistic competitor profile for this channel. Return channel name, subscriber count (e.g., "5.2M"), a recent outlier video title, its views (e.g., "2.4M"), average views (e.g., "250K"), performance multiplier (e.g., "9.6x"), published date (e.g., "2 days ago"), video duration (e.g., "14:20"), and 3 relevant tags.`,
        {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              subs: { type: Type.STRING },
              recentOutlier: { type: Type.STRING },
              outlierViews: { type: Type.STRING },
              avgViews: { type: Type.STRING },
              multiplier: { type: Type.STRING },
              publishedAt: { type: Type.STRING },
              duration: { type: Type.STRING },
              tags: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ["name", "subs", "recentOutlier", "outlierViews", "avgViews", "multiplier", "publishedAt", "duration", "tags"],
          },
        }
      );
      return { ...parsed, status: "Tracking" };
    }

    case "generateThumbnailImage": {
      const concept = String(payload.concept || "");
      const desc = String(payload.desc || "");
      const spec = await generateJsonWithFallback<{
        headline?: string;
        subtitle?: string;
        badge?: string;
        bgStart?: string;
        bgEnd?: string;
        accent?: string;
      }>(
        `Design a high-CTR 16:9 YouTube thumbnail card layout for concept "${concept}" (${desc}). Return JSON with: headline (max 5 bold punchy words), subtitle (max 10 words), badge (1-2 words), bgStart (deep high-contrast hex color), bgEnd (complementary dark hex color), accent (vivid highlight hex color).`,
        {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: { type: Type.STRING },
              subtitle: { type: Type.STRING },
              badge: { type: Type.STRING },
              bgStart: { type: Type.STRING },
              bgEnd: { type: Type.STRING },
              accent: { type: Type.STRING },
            },
            required: ["headline", "subtitle", "badge", "bgStart", "bgEnd", "accent"],
          },
        }
      );
      return buildVisualSvgDataUrl({
        width: 1280,
        height: 720,
        bgStart: spec.bgStart || "#111827",
        bgEnd: spec.bgEnd || "#1E1B4B",
        accent: spec.accent || "#EF4444",
        badge: spec.badge || concept,
        headline: spec.headline || concept,
        subtitle: spec.subtitle || desc,
        footerLeft: "HIGH-CTR PREVIEW",
        footerRight: "16:9",
      });
    }

    case "generateSimilarIdeas": {
      const outlierVideoTitle = String(payload.outlierVideoTitle || "");
      return await generateJsonWithFallback(
        `Generate 3 similar YouTube video ideas based on the outlier video titled: "${outlierVideoTitle}".`,
        {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        }
      );
    }

    case "analyzeBooks": {
      const topic = String(payload.topic || "");
      return await generateJsonWithFallback(
        `Suggest 3 books that provide deep insights into the topic: "${topic}". For each book, provide the title, author, and a brief insight relevant to the topic.`,
        {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                author: { type: Type.STRING },
                insight: { type: Type.STRING },
              },
              required: ["title", "author", "insight"],
            },
          },
        }
      );
    }

    case "generateSponsorshipPitch": {
      const channelName = String(payload.channelName || "");
      const niche = String(payload.niche || "");
      const subCount = String(payload.subCount || "");
      const brandName = String(payload.brandName || "");
      const product = String(payload.product || "");
      return await generateJsonWithFallback(
        `Write a professional, concise, and persuasive sponsorship pitch email for a YouTube creator.\nChannel Name: ${channelName}\nNiche: ${niche}\nSubscribers: ${subCount}\nTarget Brand: ${brandName}\nProduct to promote: ${product}\n\nReturn JSON with 'subject' and 'body'.`,
        {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              subject: { type: Type.STRING },
              body: { type: Type.STRING },
            },
            required: ["subject", "body"],
          },
        }
      );
    }

    case "generateCommunityPosts": {
      const niche = String(payload.niche || "");
      const recentVideoTopic = String(payload.recentVideoTopic || "");
      return await generateJsonWithFallback(
        `Generate 3 engaging YouTube Community Tab post ideas for a creator in the "${niche}" niche. Their recent video was about "${recentVideoTopic}". Include a mix of post types (e.g., Poll, Question, Behind the Scenes, Teaser).`,
        {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                type: { type: Type.STRING },
                content: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ["type", "content"],
            },
          },
        }
      );
    }

    case "generateVideoChapters": {
      const scriptOrOutline = String(payload.scriptOrOutline || "");
      return await generateWithFallback(
        `Generate YouTube video chapters (timestamps and titles) based on the following script or outline.\nFormat it exactly how it should be pasted into a YouTube description (e.g., "0:00 - Intro").\nMake the chapter titles catchy and SEO-friendly.\n\nScript/Outline:\n${scriptOrOutline}`
      );
    }

    case "generateShortsScript": {
      const topic = String(payload.topic || "");
      const tone = String(payload.tone || "educational");
      return await generateJsonWithFallback(
        `Write a high-retention, 60-second YouTube Shorts script about "${topic}". The tone should be ${tone}.\nReturn JSON with 'hook', 'body', and 'callToAction'.`,
        {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              hook: { type: Type.STRING },
              body: { type: Type.STRING },
              callToAction: { type: Type.STRING },
            },
            required: ["hook", "body", "callToAction"],
          },
        }
      );
    }

    case "generatePostContent": {
      const title = String(payload.title || "");
      const platform = String(payload.platform || "linkedin");
      return await generateWithFallback(
        `Generate an engaging social media post for ${platform} based on the following title/topic:\n\nTitle: "${title}"\n\nMake sure the tone and formatting are optimized for ${platform}.`
      );
    }

    case "rewriteXTweet": {
      const tweet = String(payload.tweet || "");
      const style = String(payload.style || "bold");
      return await generateWithFallback(
        `Rewrite the following X (Twitter) post to be more ${style}:\n\n"${tweet}"\n\nReturn ONLY the rewritten text.`
      );
    }

    case "simulateXAlgorithm": {
      const tweet = String(payload.tweet || "");
      return await generateJsonWithFallback(
        `Simulate the X (Twitter) algorithm for this tweet:\n\n"${tweet}"\n\nProvide an algorithmic score (0-100), estimated reach (e.g., "15k"), estimated engagement rate (e.g., "4.5%"), and 1 sentence of feedback on how to improve it.`,
        {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.NUMBER },
              reach: { type: Type.STRING },
              engagement: { type: Type.STRING },
              feedback: { type: Type.STRING },
            },
            required: ["score", "reach", "engagement", "feedback"],
          },
        }
      );
    }

    case "generateXThread": {
      const topic = String(payload.topic || "");
      return await generateJsonWithFallback(
        `Generate a highly engaging, viral-style 5-part X (Twitter) thread about "${topic}".\nTweet 1 must be a strong hook. Tweets 2-4 should provide high value. Tweet 5 must be a Call to Action (CTA).\nKeep each tweet under 280 characters.`,
        {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                tweet: { type: Type.STRING },
                type: { type: Type.STRING },
              },
              required: ["tweet", "type"],
            },
          },
        }
      );
    }

    case "optimizeXProfile": {
      const currentBio = String(payload.currentBio || "");
      const niche = String(payload.niche || "");
      return await generateJsonWithFallback(
        `Optimize an X (Twitter) profile for a creator in the "${niche}" niche.\nTheir current bio is: "${currentBio}".\nProvide an optimized, high-converting bio (under 160 characters), an idea for their banner image, and an idea for what their pinned tweet should be.`,
        {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              optimizedBio: { type: Type.STRING },
              bannerIdea: { type: Type.STRING },
              pinnedTweetIdea: { type: Type.STRING },
            },
            required: ["optimizedBio", "bannerIdea", "pinnedTweetIdea"],
          },
        }
      );
    }

    case "generateXReplies": {
      const viralTweet = String(payload.viralTweet || "");
      return await generateJsonWithFallback(
        `Generate 3 strategic replies to this viral X (Twitter) post to siphon followers and engagement:\n\n"${viralTweet}"\n\nProvide one reply that "Adds Value", one that is "Contrarian/Disagreeing", and one that uses "Humor/Relatability". Keep them under 280 characters.`,
        {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                strategy: { type: Type.STRING },
                reply: { type: Type.STRING },
              },
              required: ["strategy", "reply"],
            },
          },
        }
      );
    }

    case "repurposeToXThread": {
      const sourceContent = String(payload.sourceContent || "");
      return await generateJsonWithFallback(
        `Repurpose the following long-form content into a highly engaging 5-7 part X (Twitter) thread.\n\nContent:\n"${sourceContent.substring(0, 3000)}"\n\nEnsure the first tweet is a strong hook and the last is a CTA.`,
        {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                tweet: { type: Type.STRING },
                type: { type: Type.STRING },
              },
              required: ["tweet", "type"],
            },
          },
        }
      );
    }

    case "generateSlideImage": {
      const slideText = String(payload.slideText || "");
      const visualSuggestion = String(payload.visualSuggestion || "");
      const globalTheme = String(payload.globalTheme || "Modern deep navy and cobalt");
      const slideIndex = Number(payload.slideIndex || 1);
      const totalSlides = Number(payload.totalSlides || 5);
      const annotation = payload.annotation ? String(payload.annotation) : "";
      const handle = payload.handle ? String(payload.handle) : "";
      const persona = payload.persona ? String(payload.persona) : "";

      const spec = await generateJsonWithFallback<{
        headline?: string;
        subtitle?: string;
        badge?: string;
        bgStart?: string;
        bgEnd?: string;
        accent?: string;
      }>(
        `Generate a 1:1 LinkedIn carousel slide visual spec for Slide ${slideIndex}/${totalSlides}.\nGlobal Theme: ${globalTheme}\nSlide Text: "${slideText}"\nVisual Concept: "${visualSuggestion}"\n${persona ? `Persona: ${persona}` : ""}\n${annotation ? `User Revision: ${annotation}` : ""}\n\nReturn JSON with: headline (concise 4-7 words summarizing the slide), subtitle (1-2 crisp sentences under 22 words), badge (short label like "KEY INSIGHT"), bgStart (dark rich hex color), bgEnd (matching gradient hex color), accent (vibrant accent hex color).`,
        {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: { type: Type.STRING },
              subtitle: { type: Type.STRING },
              badge: { type: Type.STRING },
              bgStart: { type: Type.STRING },
              bgEnd: { type: Type.STRING },
              accent: { type: Type.STRING },
            },
            required: ["headline", "subtitle", "badge", "bgStart", "bgEnd", "accent"],
          },
        }
      );
      const cleanHandle = handle
        ? `LinkedIn.com/${handle.replace(/^https?:\/\/(www\.)?linkedin\.com\/in\//i, "").replace(/^@/, "").replace(/\/$/, "")}`
        : "";
      return buildVisualSvgDataUrl({
        width: 800,
        height: 800,
        bgStart: spec.bgStart || "#0F172A",
        bgEnd: spec.bgEnd || "#1E293B",
        accent: spec.accent || "#38BDF8",
        badge: spec.badge || `SLIDE ${slideIndex}`,
        headline: spec.headline || slideText.slice(0, 48),
        subtitle: spec.subtitle || slideText,
        footerLeft: cleanHandle,
        footerRight: `${slideIndex}/${totalSlides}`,
      });
    }

    case "generatePostFromExperience": {
      const experience = String(payload.experience || "");
      return await generateWithFallback(
        `Turn the following experience into a professional, engaging LinkedIn post:\n\n"${experience}"\n\nFocus on the key learnings and actionable takeaways.`
      );
    }

    case "generatePostFromStory": {
      const story = String(payload.story || "");
      return await generateWithFallback(
        `Turn the following personal story into a professional, engaging LinkedIn post: "${story}". Use a storytelling approach that highlights a key takeaway.`
      );
    }

    case "generatePersonaFromLinkedIn": {
      const handleOrUrl = String(payload.handleOrUrl || "");
      return await generateWithFallback(
        `Analyze the following LinkedIn handle or URL: "${handleOrUrl}". Infer a strong professional persona.\n\nReturn a detailed 3-4 sentence description of their professional persona, tone of voice, leadership authority, analytical clarity, and key topics they likely post about.`
      );
    }

    case "rewriteInstaCaption": {
      const caption = String(payload.caption || "");
      const style = String(payload.style || "short");
      return await generateWithFallback(
        `Rewrite the following Instagram caption to be more ${style}:\n\n"${caption}"\n\nReturn ONLY the rewritten text, formatted nicely for Instagram with emojis and hashtags.`
      );
    }

    case "simulateInstaAlgorithm": {
      const caption = String(payload.caption || "");
      return await generateJsonWithFallback(
        `Simulate the Instagram algorithm for this caption:\n\n"${caption}"\n\nProvide an algorithmic score (0-100), estimated reach (e.g., "35k"), estimated engagement rate (e.g., "5.5%"), and 1 sentence of feedback on how to improve it.`,
        {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.NUMBER },
              reach: { type: Type.STRING },
              engagement: { type: Type.STRING },
              feedback: { type: Type.STRING },
            },
            required: ["score", "reach", "engagement", "feedback"],
          },
        }
      );
    }

    case "generateThreads": {
      const topic = String(payload.topic || "");
      return await generateJsonWithFallback(
        `Generate 3 highly engaging, viral-style Threads (series of connected posts) about "${topic}". Follow Hook -> Value -> CTA structure and keep them formatted nicely with line breaks.`,
        {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                text: { type: Type.STRING },
                type: { type: Type.STRING },
              },
              required: ["text", "type"],
            },
          },
        }
      );
    }

    case "optimizeThreadHook": {
      const hook = String(payload.hook || "");
      return await generateWithFallback(
        `Optimize the following Threads hook to be more viral, engaging, and curiosity-inducing. Use proven hook frameworks like "The Curiosity Gap", "Contrarian", "Benefit-Driven", or "Storytelling".\n\nOriginal Hook: "${hook}"\n\nReturn ONLY the optimized hook text.`
      );
    }

    case "simulateThreadsAlgorithm": {
      const thread = String(payload.thread || "");
      return await generateJsonWithFallback(
        `Simulate the Threads algorithm for this thread:\n\n"${thread}"\n\nProvide an algorithmic score (0-100), estimated reach (e.g., "25k"), estimated engagement rate (e.g., "3.5%"), and 1 sentence of specific, actionable feedback on how to improve it.`,
        {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.NUMBER },
              reach: { type: Type.STRING },
              engagement: { type: Type.STRING },
              feedback: { type: Type.STRING },
            },
            required: ["score", "reach", "engagement", "feedback"],
          },
        }
      );
    }

    case "generateReelsScript": {
      const topic = String(payload.topic || "");
      return await generateJsonWithFallback(
        `Create a highly engaging, short-form video script (Instagram Reel / TikTok) about "${topic}". Provide a hook, 3-4 body points, and a call to action. For each part, describe the visual action and the audio/spoken text.`,
        {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                visual: { type: Type.STRING },
                audio: { type: Type.STRING },
              },
              required: ["visual", "audio"],
            },
          },
        }
      );
    }

    case "generateInstaCarousel": {
      const topic = String(payload.topic || "");
      return await generateJsonWithFallback(
        `Create a 5-8 slide Instagram Carousel outline about "${topic}". Slide 1 must be a strong hook, middle slides provide high value, and last slide is a CTA. Provide main text and visual idea per slide.`,
        {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                slideNumber: { type: Type.NUMBER },
                text: { type: Type.STRING },
                visualIdea: { type: Type.STRING },
              },
              required: ["slideNumber", "text", "visualIdea"],
            },
          },
        }
      );
    }

    case "generateInstaSEO": {
      const topic = String(payload.topic || "");
      return await generateJsonWithFallback(
        `Generate an Instagram SEO strategy for a post about "${topic}". Provide 5-8 keywords, 10-15 hashtags, and an image alt text suggestion.`,
        {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              keywords: { type: Type.ARRAY, items: { type: Type.STRING } },
              hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
              altTextIdea: { type: Type.STRING },
            },
            required: ["keywords", "hashtags", "altTextIdea"],
          },
        }
      );
    }

    case "generateStorySequence": {
      const topic = String(payload.topic || "");
      return await generateJsonWithFallback(
        `Create a 4-part Instagram Story sequence about "${topic}" (1. Hook/Poll, 2. Context, 3. Value, 4. Soft Pitch). Provide slide number, type, content, and visual idea.`,
        {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                slide: { type: Type.NUMBER },
                type: { type: Type.STRING },
                content: { type: Type.STRING },
                visual: { type: Type.STRING },
              },
              required: ["slide", "type", "content", "visual"],
            },
          },
        }
      );
    }

    case "generateContentPillars": {
      const niche = String(payload.niche || "");
      return await generateJsonWithFallback(
        `Define 4 distinct content pillars for an Instagram creator in the "${niche}" niche. For each pillar, provide a brief description and 3 specific post ideas.`,
        {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                pillar: { type: Type.STRING },
                description: { type: Type.STRING },
                ideas: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ["pillar", "description", "ideas"],
            },
          },
        }
      );
    }

    case "generateDMAutomation": {
      const offer = String(payload.offer || "");
      return await generateJsonWithFallback(
        `Write a DM automation script for offering "${offer}". Provide the post/Reel caption CTA and the conversational DM script.`,
        {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              postCTA: { type: Type.STRING },
              dmScript: { type: Type.STRING },
            },
            required: ["postCTA", "dmScript"],
          },
        }
      );
    }

    case "suggestAudioVibe": {
      const topic = String(payload.topic || "");
      return await generateJsonWithFallback(
        `Suggest the perfect Instagram Reels audio vibe for a video about "${topic}". Provide the general vibe and a specific suggestion on how to use it.`,
        {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              vibe: { type: Type.STRING },
              suggestion: { type: Type.STRING },
            },
            required: ["vibe", "suggestion"],
          },
        }
      );
    }

    case "analyzeCompetitorPost": {
      const postText = String(payload.postText || "");
      return await generateJsonWithFallback(
        `Analyze this competitor's viral Instagram post:\n\n"${postText}"\n\nBreak down why it works (hook analysis, pacing, emotional trigger), then generate 3 ways to recreate that success in a different brand voice.`,
        {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              analysis: { type: Type.STRING },
              recreationIdeas: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ["analysis", "recreationIdeas"],
          },
        }
      );
    }

    case "generateFirstComment": {
      const postContent = String(payload.postContent || "");
      const text = await generateWithFallback(
        `You are an expert social media growth architect. Write a high-converting, value-adding 'first comment' for the following post:\n\n"${postContent}"\n\nRequirements:\n- Add valuable context, a gentle resource link or newsletter CTA, or a question that sparks discussion.\n- Sound genuine, authoritative, and friendly.\n- Keep it under 200 characters.\n- Do NOT sound overly promotional or spammy.`
      );
      return text.trim();
    }

    default: {
      // Generic prompt handler if raw prompt was sent
      if (payload.prompt && typeof payload.prompt === "string") {
        const text = await generateWithFallback(payload.prompt);
        return { text };
      }
      throw new Error(`Unsupported Gemini action: ${action}`);
    }
  }
}
