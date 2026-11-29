export type CarouselFontId =
  | "Plus Jakarta Sans"
  | "Montserrat"
  | "Outfit"
  | "DM Sans"
  | "Playfair Display"
  | "Oswald"
  | "Lora"
  | "JetBrains Mono";

export type OverlayStyle = "none" | "solid" | "gradient-bottom" | "gradient-top" | "card";
export type SlideLayout = "cover" | "content" | "split-photo" | "quote" | "cta";
export type SlideImagePlacement = "background" | "card";
export type SlideAspect = "4:5" | "1:1";
export type FontScale = "compact" | "standard" | "bold";
export type SlideTextListStyle = "none" | "bullet" | "number";

export type TemplateStyleVariant =
  | "standard"
  | "metric-hero"
  | "swiss-editorial"
  | "minimal-quote"
  | "terminal-code"
  | "checklist-clean"
  | "split-duo"
  | "magazine-frame";

export interface SlideEmojiItem {
  id: string;
  emoji: string;
  x: number; // percentage 0..100
  y: number; // percentage 0..100
  size: number; // px in 432px base space
  rotation?: number; // degrees -180..180
}

export interface OverlayConfig {
  enabled: boolean;
  style: OverlayStyle;
  color: string;
  opacity: number; // 0 to 90
}

export interface CarouselSlide {
  id: string;
  layout: SlideLayout;
  templateStyle?: TemplateStyleVariant;
  eyebrow: string;
  title: string;
  body: string;
  emojiBadge: string;
  emojis?: SlideEmojiItem[];
  metricValue?: string;
  metricLabel?: string;
  bullets?: string[];
  backgroundColor: string;
  backgroundGradientTo?: string;
  textColor: string;
  accentColor: string;
  imageUrl?: string;
  imagePlacement: SlideImagePlacement;
  overlay: OverlayConfig;
  textAlign: "left" | "center" | "right";
  showAuthor: boolean;
  titleSize?: number;
  bodySize?: number;
  titleBold?: boolean;
  titleItalic?: boolean;
  titleUnderline?: boolean;
  titleUppercase?: boolean;
  bodyBold?: boolean;
  bodyItalic?: boolean;
  bodyUnderline?: boolean;
  bodyUppercase?: boolean;
  lineHeight?: number;
  letterSpacing?: number;
  textIndent?: number;
  listStyle?: SlideTextListStyle;
}

export interface AuthorProfile {
  name: string;
  handle: string;
  avatarUrl?: string;
  showHandle: boolean;
  showAvatar: boolean;
}

export interface CarouselDeck {
  id: string;
  title: string;
  aspect: SlideAspect;
  headingFont: CarouselFontId;
  bodyFont: CarouselFontId;
  fontScale: FontScale;
  showSlideNumbers: boolean;
  showSwipeHint: boolean;
  author: AuthorProfile;
  slides: CarouselSlide[];
  updatedAt: string;
}

export interface FontOption {
  id: CarouselFontId;
  label: string;
  category: string;
  cssFamily: string;
}

export const FONT_OPTIONS: FontOption[] = [
  {
    id: "Plus Jakarta Sans",
    label: "Plus Jakarta Sans",
    category: "Modern Geometric",
    cssFamily: "'Plus Jakarta Sans', sans-serif",
  },
  {
    id: "Montserrat",
    label: "Montserrat",
    category: "Bold Display",
    cssFamily: "'Montserrat', sans-serif",
  },
  {
    id: "Outfit",
    label: "Outfit",
    category: "Clean Tech",
    cssFamily: "'Outfit', sans-serif",
  },
  {
    id: "DM Sans",
    label: "DM Sans",
    category: "Minimalist",
    cssFamily: "'DM Sans', sans-serif",
  },
  {
    id: "Playfair Display",
    label: "Playfair Display",
    category: "Editorial Serif",
    cssFamily: "'Playfair Display', serif",
  },
  {
    id: "Oswald",
    label: "Oswald",
    category: "Punchy Condensed",
    cssFamily: "'Oswald', sans-serif",
  },
  {
    id: "Lora",
    label: "Lora",
    category: "Classic Serif",
    cssFamily: "'Lora', serif",
  },
  {
    id: "JetBrains Mono",
    label: "JetBrains Mono",
    category: "Technical Mono",
    cssFamily: "'JetBrains Mono', monospace",
  },
];

export interface ColorPalettePreset {
  id: string;
  name: string;
  backgroundColor: string;
  backgroundGradientTo?: string;
  textColor: string;
  accentColor: string;
  overlayColor: string;
}

export const COLOR_PALETTES: ColorPalettePreset[] = [
  {
    id: "midnight-cobalt",
    name: "Midnight Cobalt",
    backgroundColor: "#14183B",
    backgroundGradientTo: "#1F2A6B",
    textColor: "#FFFFFF",
    accentColor: "#6366F1",
    overlayColor: "#0B0E24",
  },
  {
    id: "studio-light",
    name: "Studio Ivory",
    backgroundColor: "#F8F5EE",
    backgroundGradientTo: "#EFECE6",
    textColor: "#1C1917",
    accentColor: "#C2410C",
    overlayColor: "#FFFFFF",
  },
  {
    id: "obsidian-emerald",
    name: "Obsidian Emerald",
    backgroundColor: "#0B1120",
    backgroundGradientTo: "#064E3B",
    textColor: "#F8FAFC",
    accentColor: "#10B981",
    overlayColor: "#020617",
  },
  {
    id: "swiss-paper",
    name: "Swiss Paper",
    backgroundColor: "#FFFFFF",
    textColor: "#09090B",
    accentColor: "#E11D48",
    overlayColor: "#09090B",
  },
  {
    id: "royal-indigo",
    name: "Electric Indigo",
    backgroundColor: "#4338CA",
    backgroundGradientTo: "#312E81",
    textColor: "#FFFFFF",
    accentColor: "#38BDF8",
    overlayColor: "#1E1B4B",
  },
  {
    id: "terminal-dark",
    name: "Terminal Carbon",
    backgroundColor: "#111318",
    backgroundGradientTo: "#1A1D24",
    textColor: "#F4F4F5",
    accentColor: "#F59E0B",
    overlayColor: "#09090B",
  },
  {
    id: "sage-linen",
    name: "Sage Linen",
    backgroundColor: "#EEF3EE",
    backgroundGradientTo: "#E2EBE2",
    textColor: "#142419",
    accentColor: "#166534",
    overlayColor: "#142419",
  },
  {
    id: "espresso-gold",
    name: "Espresso Gold",
    backgroundColor: "#241B17",
    backgroundGradientTo: "#3B2820",
    textColor: "#FDF8F3",
    accentColor: "#D97706",
    overlayColor: "#18110E",
  },
];

export const EMOJI_CATEGORIES: { label: string; emojis: string[] }[] = [
  {
    label: "Highlights",
    emojis: ["🚀", "🔥", "💡", "✨", "⚡", "🎯", "🏆", "💎", "🌟", "📣", "🔑", "🎉"],
  },
  {
    label: "Growth & Business",
    emojis: ["📈", "💰", "🧠", "📊", "🤝", "💼", "⏱️", "📌", "🧭", "🛡️", "🪄", "🎓"],
  },
  {
    label: "Creator & Tech",
    emojis: ["✍️", "🎨", "📸", "🎬", "💻", "📱", "🔗", "🛠️", "⚙️", "🎙️", "📝", "🧪"],
  },
  {
    label: "Reactions & Marks",
    emojis: ["✅", "❌", "👉", "👇", "❤️", "🙌", "👀", "💬", "1️⃣", "2️⃣", "3️⃣", "💯"],
  },
];

export function createSlideId(): string {
  return `slide_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createDeckId(): string {
  return `deck_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createEmojiItemId(): string {
  return `em_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function getFontCssFamily(fontId: CarouselFontId): string {
  return FONT_OPTIONS.find((f) => f.id === fontId)?.cssFamily ?? "'Plus Jakarta Sans', sans-serif";
}

export function getSlideComputedSizes(
  deck: CarouselDeck,
  slide: CarouselSlide
): { titleSize: number; bodySize: number } {
  const templateStyle = slide.templateStyle || "standard";
  const fontMultiplier =
    deck.fontScale === "compact" ? 0.86 : deck.fontScale === "bold" ? 1.12 : 1;
  const baseTitlePx =
    templateStyle === "metric-hero"
      ? 20
      : slide.layout === "cover"
      ? 28
      : slide.layout === "quote"
      ? 23
      : 22;
  const defaultTitle = Math.round(baseTitlePx * fontMultiplier);
  const defaultBody = Math.round((slide.layout === "cover" ? 13.5 : 13) * fontMultiplier);
  return {
    titleSize: slide.titleSize ?? defaultTitle,
    bodySize: slide.bodySize ?? defaultBody,
  };
}

export function createBlankDeck(authorName = "Alex Morgan", authorHandle = "@alexmorgan"): CarouselDeck {
  const palette = COLOR_PALETTES[0];
  return {
    id: createDeckId(),
    title: "Untitled Carousel",
    aspect: "4:5",
    headingFont: "Montserrat",
    bodyFont: "Plus Jakarta Sans",
    fontScale: "standard",
    showSlideNumbers: true,
    showSwipeHint: true,
    author: {
      name: authorName,
      handle: authorHandle,
      showHandle: true,
      showAvatar: true,
    },
    updatedAt: new Date().toISOString(),
    slides: [
      {
        id: createSlideId(),
        layout: "cover",
        templateStyle: "standard",
        eyebrow: "GUIDE",
        title: "Your bold carousel hook goes right here",
        body: "Swipe through to see the exact step-by-step breakdown.",
        emojiBadge: "",
        emojis: [{ id: createEmojiItemId(), emoji: "🚀", x: 16, y: 24, size: 42 }],
        backgroundColor: palette.backgroundColor,
        backgroundGradientTo: palette.backgroundGradientTo,
        textColor: palette.textColor,
        accentColor: palette.accentColor,
        imagePlacement: "background",
        overlay: {
          enabled: false,
          style: "gradient-bottom",
          color: palette.overlayColor,
          opacity: 55,
        },
        textAlign: "left",
        showAuthor: true,
      },
      {
        id: createSlideId(),
        layout: "content",
        templateStyle: "standard",
        eyebrow: "INSIGHT 01",
        title: "Start with one clear takeaway",
        body: "Keep every slide focused on a single idea so readers finish the full carousel.",
        emojiBadge: "",
        backgroundColor: palette.backgroundColor,
        backgroundGradientTo: palette.backgroundGradientTo,
        textColor: palette.textColor,
        accentColor: palette.accentColor,
        imagePlacement: "card",
        overlay: {
          enabled: false,
          style: "solid",
          color: palette.overlayColor,
          opacity: 45,
        },
        textAlign: "left",
        showAuthor: true,
      },
      {
        id: createSlideId(),
        layout: "content",
        templateStyle: "standard",
        eyebrow: "INSIGHT 02",
        title: "Upload photos, add overlays & drop emojis",
        body: "Drag and resize stickers right on the slide, then dial in contrast scrims so text stays razor sharp.",
        emojiBadge: "",
        backgroundColor: palette.backgroundColor,
        backgroundGradientTo: palette.backgroundGradientTo,
        textColor: palette.textColor,
        accentColor: palette.accentColor,
        imagePlacement: "background",
        overlay: {
          enabled: false,
          style: "gradient-bottom",
          color: palette.overlayColor,
          opacity: 55,
        },
        textAlign: "left",
        showAuthor: true,
      },
      {
        id: createSlideId(),
        layout: "cta",
        templateStyle: "standard",
        eyebrow: "WRAP UP",
        title: "Save this post for your next launch",
        body: "Follow for weekly playbooks and practical templates.",
        emojiBadge: "",
        backgroundColor: palette.backgroundColor,
        backgroundGradientTo: palette.backgroundGradientTo,
        textColor: palette.textColor,
        accentColor: palette.accentColor,
        imagePlacement: "background",
        overlay: {
          enabled: false,
          style: "solid",
          color: palette.overlayColor,
          opacity: 45,
        },
        textAlign: "center",
        showAuthor: true,
      },
    ],
  };
}

export interface CarouselTemplate {
  id: string;
  name: string;
  category: "Copywriting" | "Metrics" | "Editorial" | "Technical" | "Operations" | "Brand";
  description: string;
  deck: Omit<CarouselDeck, "id" | "updatedAt">;
}

export const STARTER_TEMPLATES: CarouselTemplate[] = [
  {
    id: "metric-benchmark",
    name: "SaaS Impact Spotlight",
    category: "Metrics",
    description: "Oversized KPI centerpiece designed for case studies and revenue proof.",
    deck: {
      title: "How We Lifted Inbound Demos by +284%",
      aspect: "4:5",
      headingFont: "Outfit",
      bodyFont: "Plus Jakarta Sans",
      fontScale: "standard",
      showSlideNumbers: true,
      showSwipeHint: true,
      author: {
        name: "Maya Lin",
        handle: "@mayalin_growth",
        showHandle: true,
        showAvatar: true,
      },
      slides: [
        {
          id: "tm_1",
          layout: "cover",
          templateStyle: "metric-hero",
          eyebrow: "Q4 BENCHMARK REPORT",
          metricValue: "+284%",
          metricLabel: "QUALIFIED INBOUND PIPELINE IN 90 DAYS",
          title: "The distribution shift that replaced cold outbound",
          body: "3 tactical changes we made after auditing 60 creator-led SaaS funnels.",
          emojiBadge: "",
          backgroundColor: "#0B1120",
          backgroundGradientTo: "#064E3B",
          textColor: "#F8FAFC",
          accentColor: "#10B981",
          imagePlacement: "background",
          overlay: { enabled: false, style: "gradient-bottom", color: "#020617", opacity: 55 },
          textAlign: "left",
          showAuthor: true,
        },
        {
          id: "tm_2",
          layout: "content",
          templateStyle: "metric-hero",
          eyebrow: "BOTTLENECK FIXED",
          metricValue: "4.2x",
          metricLabel: "HIGHER SAVE RATE ON CAROUSELS",
          title: "Turned feature logs into visual step-by-steps",
          body: "Readers save actionable benchmarks 4x more often than generic product announcements.",
          emojiBadge: "",
          backgroundColor: "#0B1120",
          backgroundGradientTo: "#064E3B",
          textColor: "#F8FAFC",
          accentColor: "#10B981",
          imagePlacement: "background",
          overlay: { enabled: false, style: "solid", color: "#020617", opacity: 45 },
          textAlign: "left",
          showAuthor: true,
        },
        {
          id: "tm_3",
          layout: "cta",
          templateStyle: "standard",
          eyebrow: "FULL REPORT",
          title: "Want the spreadsheet template?",
          body: "Bookmark this deck and follow for next Tuesday's teardown.",
          emojiBadge: "",
          backgroundColor: "#0B1120",
          backgroundGradientTo: "#064E3B",
          textColor: "#F8FAFC",
          accentColor: "#10B981",
          imagePlacement: "background",
          overlay: { enabled: false, style: "solid", color: "#020617", opacity: 45 },
          textAlign: "center",
          showAuthor: true,
        },
      ],
    },
  },
  {
    id: "swiss-grid",
    name: "Swiss Editorial Manifesto",
    category: "Editorial",
    description: "Crisp white broadsheet with bold condensed typography and crimson rules.",
    deck: {
      title: "Why High-Trust Brands Look Effortless",
      aspect: "4:5",
      headingFont: "Oswald",
      bodyFont: "DM Sans",
      fontScale: "bold",
      showSlideNumbers: true,
      showSwipeHint: true,
      author: {
        name: "Clara Jensen",
        handle: "@claradesign",
        showHandle: true,
        showAvatar: true,
      },
      slides: [
        {
          id: "ts_1",
          layout: "cover",
          templateStyle: "swiss-editorial",
          eyebrow: "DESIGN MANIFESTO · ISSUE 04",
          title: "RESTRAINT BEATS DECORATION EVERY TIME.",
          body: "Five structural rules Swiss typographers used long before social feeds existed.",
          emojiBadge: "",
          backgroundColor: "#FFFFFF",
          textColor: "#09090B",
          accentColor: "#E11D48",
          imagePlacement: "background",
          overlay: { enabled: false, style: "solid", color: "#09090B", opacity: 45 },
          textAlign: "left",
          showAuthor: true,
        },
        {
          id: "ts_2",
          layout: "content",
          templateStyle: "swiss-editorial",
          eyebrow: "RULE 01 · HIERARCHY",
          title: "ONE DOMINANT IDEA PER FRAME",
          body: "If everything shouts at the same weight, your reader remembers nothing.",
          emojiBadge: "",
          backgroundColor: "#FFFFFF",
          textColor: "#09090B",
          accentColor: "#E11D48",
          imagePlacement: "background",
          overlay: { enabled: false, style: "solid", color: "#09090B", opacity: 45 },
          textAlign: "left",
          showAuthor: true,
        },
        {
          id: "ts_3",
          layout: "cta",
          templateStyle: "swiss-editorial",
          eyebrow: "ARCHIVE",
          title: "SAVE FOR YOUR NEXT REBRAND",
          body: "Follow for weekly visual systems breakdowns.",
          emojiBadge: "",
          backgroundColor: "#FFFFFF",
          textColor: "#09090B",
          accentColor: "#E11D48",
          imagePlacement: "background",
          overlay: { enabled: false, style: "solid", color: "#09090B", opacity: 45 },
          textAlign: "left",
          showAuthor: true,
        },
      ],
    },
  },
  {
    id: "editorial-ivory",
    name: "Warm Serif Essay",
    category: "Editorial",
    description: "Centered book-page serif layout on warm cream stock for founder reflections.",
    deck: {
      title: "Notes on Building Slowly in a Hype Cycle",
      aspect: "4:5",
      headingFont: "Playfair Display",
      bodyFont: "Lora",
      fontScale: "standard",
      showSlideNumbers: true,
      showSwipeHint: true,
      author: {
        name: "Elena Rostova",
        handle: "@elena_writes",
        showHandle: true,
        showAvatar: true,
      },
      slides: [
        {
          id: "te_1",
          layout: "quote",
          templateStyle: "minimal-quote",
          eyebrow: "FOUNDER ESSAY",
          title: "“Compounding trust looks boring in month one and unstoppable in year three.”",
          body: "Four lessons from bootstrapping to $40K MRR without paid acquisition.",
          emojiBadge: "",
          backgroundColor: "#F8F5EE",
          backgroundGradientTo: "#EFECE6",
          textColor: "#1C1917",
          accentColor: "#C2410C",
          imagePlacement: "background",
          overlay: { enabled: false, style: "gradient-bottom", color: "#FFFFFF", opacity: 60 },
          textAlign: "center",
          showAuthor: true,
        },
        {
          id: "te_2",
          layout: "content",
          templateStyle: "minimal-quote",
          eyebrow: "CHAPTER I",
          title: "Talk to ten churned users before rewriting your roadmap",
          body: "Every retention bottleneck hides inside an onboarding conversation.",
          emojiBadge: "",
          backgroundColor: "#F8F5EE",
          backgroundGradientTo: "#EFECE6",
          textColor: "#1C1917",
          accentColor: "#C2410C",
          imagePlacement: "background",
          overlay: { enabled: false, style: "solid", color: "#FFFFFF", opacity: 50 },
          textAlign: "center",
          showAuthor: true,
        },
        {
          id: "te_3",
          layout: "cta",
          templateStyle: "minimal-quote",
          eyebrow: "FINIS",
          title: "Which lesson hit closest to home?",
          body: "Share your thoughts below — I reply to every founder note.",
          emojiBadge: "",
          backgroundColor: "#F8F5EE",
          backgroundGradientTo: "#EFECE6",
          textColor: "#1C1917",
          accentColor: "#C2410C",
          imagePlacement: "background",
          overlay: { enabled: false, style: "solid", color: "#FFFFFF", opacity: 50 },
          textAlign: "center",
          showAuthor: true,
        },
      ],
    },
  },
  {
    id: "checklist-sage",
    name: "Launch Day Checklist",
    category: "Operations",
    description: "Structured actionable checklist card on soft sage linen for high saves.",
    deck: {
      title: "Pre-Launch GTM Checklist",
      aspect: "4:5",
      headingFont: "Plus Jakarta Sans",
      bodyFont: "DM Sans",
      fontScale: "standard",
      showSlideNumbers: true,
      showSwipeHint: true,
      author: {
        name: "David Chen",
        handle: "@davidships",
        showHandle: true,
        showAvatar: true,
      },
      slides: [
        {
          id: "tc_1",
          layout: "cover",
          templateStyle: "checklist-clean",
          eyebrow: "GTM FIELD GUIDE",
          title: "6 checks before you announce any new release",
          body: "Copy this pre-flight routine so launch week never feels chaotic.",
          bullets: [
            "Record a 45-second silent product GIF",
            "Prep 3 customer proof quotes + UTM links",
            "Queue Day-1, Day-3, and Day-7 follow-ups",
          ],
          emojiBadge: "",
          backgroundColor: "#EEF3EE",
          backgroundGradientTo: "#E2EBE2",
          textColor: "#142419",
          accentColor: "#166534",
          imagePlacement: "background",
          overlay: { enabled: false, style: "solid", color: "#142419", opacity: 45 },
          textAlign: "left",
          showAuthor: true,
        },
        {
          id: "tc_2",
          layout: "content",
          templateStyle: "checklist-clean",
          eyebrow: "ASSET PREP",
          title: "Prepare your distribution kit 48 hours early",
          bullets: [
            "LinkedIn 5-slide teardown deck ready",
            "Auto-DM keyword set for comment replies",
            "Tracked /r/ link pinned in first comment",
          ],
          body: "",
          emojiBadge: "",
          backgroundColor: "#EEF3EE",
          backgroundGradientTo: "#E2EBE2",
          textColor: "#142419",
          accentColor: "#166534",
          imagePlacement: "background",
          overlay: { enabled: false, style: "solid", color: "#142419", opacity: 45 },
          textAlign: "left",
          showAuthor: true,
        },
        {
          id: "tc_3",
          layout: "cta",
          templateStyle: "standard",
          eyebrow: "BOOKMARK THIS",
          title: "Save this checklist for your next ship day",
          body: "Follow @davidships for weekly launch systems.",
          emojiBadge: "",
          backgroundColor: "#EEF3EE",
          backgroundGradientTo: "#E2EBE2",
          textColor: "#142419",
          accentColor: "#166534",
          imagePlacement: "background",
          overlay: { enabled: false, style: "solid", color: "#142419", opacity: 45 },
          textAlign: "center",
          showAuthor: true,
        },
      ],
    },
  },
  {
    id: "terminal-dev",
    name: "Developer Cheat Sheet",
    category: "Technical",
    description: "Dark monospace console layout built for engineering & AI workflows.",
    deck: {
      title: "4 Latency Fixes for Production AI Apps",
      aspect: "4:5",
      headingFont: "JetBrains Mono",
      bodyFont: "Plus Jakarta Sans",
      fontScale: "standard",
      showSlideNumbers: true,
      showSwipeHint: true,
      author: {
        name: "Liam Patel",
        handle: "@liam_builds",
        showHandle: true,
        showAvatar: true,
      },
      slides: [
        {
          id: "tt_1",
          layout: "cover",
          templateStyle: "terminal-code",
          eyebrow: "SYSTEMS · PERFORMANCE",
          title: "Cut AI response latency from 4.2s down to 680ms",
          body: "Four production patterns every engineering team can ship this sprint.",
          bullets: [
            "Stream first token immediately via SSE",
            "Cache deterministic classification prompts",
            "Batch parallel tool calls before rendering",
          ],
          emojiBadge: "",
          backgroundColor: "#111318",
          backgroundGradientTo: "#1A1D24",
          textColor: "#F4F4F5",
          accentColor: "#F59E0B",
          imagePlacement: "background",
          overlay: { enabled: false, style: "solid", color: "#09090B", opacity: 45 },
          textAlign: "left",
          showAuthor: true,
        },
        {
          id: "tt_2",
          layout: "content",
          templateStyle: "terminal-code",
          eyebrow: "PATTERN 01",
          title: "Move prompt orchestration server-side",
          body: "Eliminate round-trip waterfall requests and keep API credentials cleanly isolated.",
          emojiBadge: "",
          backgroundColor: "#111318",
          backgroundGradientTo: "#1A1D24",
          textColor: "#F4F4F5",
          accentColor: "#F59E0B",
          imagePlacement: "background",
          overlay: { enabled: false, style: "solid", color: "#09090B", opacity: 45 },
          textAlign: "left",
          showAuthor: true,
        },
        {
          id: "tt_3",
          layout: "cta",
          templateStyle: "terminal-code",
          eyebrow: "EOF",
          title: "Save this architecture cheat sheet",
          body: "Comment STACK and I will share the benchmark repo.",
          emojiBadge: "",
          backgroundColor: "#111318",
          backgroundGradientTo: "#1A1D24",
          textColor: "#F4F4F5",
          accentColor: "#F59E0B",
          imagePlacement: "background",
          overlay: { enabled: false, style: "solid", color: "#09090B", opacity: 45 },
          textAlign: "left",
          showAuthor: true,
        },
      ],
    },
  },
  {
    id: "duotone-split",
    name: "Bold Duotone Launch",
    category: "Brand",
    description: "1:1 square announcement deck with bold color-block framing.",
    deck: {
      title: "Product Release 2.0",
      aspect: "1:1",
      headingFont: "Montserrat",
      bodyFont: "Plus Jakarta Sans",
      fontScale: "bold",
      showSlideNumbers: true,
      showSwipeHint: true,
      author: {
        name: "Sarah Jenkins",
        handle: "@sarahships",
        showHandle: true,
        showAvatar: true,
      },
      slides: [
        {
          id: "td_1",
          layout: "cover",
          templateStyle: "split-duo",
          eyebrow: "RELEASE NOTE",
          title: "Ship 5x faster with reusable brand kits",
          body: "One workspace for multi-channel writing, visual carousels, and scheduling.",
          emojiBadge: "",
          backgroundColor: "#4338CA",
          backgroundGradientTo: "#312E81",
          textColor: "#FFFFFF",
          accentColor: "#38BDF8",
          imagePlacement: "background",
          overlay: { enabled: false, style: "gradient-bottom", color: "#1E1B4B", opacity: 55 },
          textAlign: "left",
          showAuthor: true,
        },
        {
          id: "td_2",
          layout: "content",
          templateStyle: "split-duo",
          eyebrow: "WHAT'S NEW",
          title: "Direct drag-and-drop canvas control",
          body: "Upload photos, apply frosted overlays, and position emojis anywhere.",
          emojiBadge: "",
          backgroundColor: "#4338CA",
          backgroundGradientTo: "#312E81",
          textColor: "#FFFFFF",
          accentColor: "#38BDF8",
          imagePlacement: "background",
          overlay: { enabled: false, style: "solid", color: "#1E1B4B", opacity: 45 },
          textAlign: "left",
          showAuthor: true,
        },
        {
          id: "td_3",
          layout: "cta",
          templateStyle: "standard",
          eyebrow: "LIVE TODAY",
          title: "Try it free inside your studio",
          body: "Swipe back or tap link in bio to launch your first deck.",
          emojiBadge: "",
          backgroundColor: "#4338CA",
          backgroundGradientTo: "#312E81",
          textColor: "#FFFFFF",
          accentColor: "#38BDF8",
          imagePlacement: "background",
          overlay: { enabled: false, style: "solid", color: "#1E1B4B", opacity: 45 },
          textAlign: "center",
          showAuthor: true,
        },
      ],
    },
  },
  {
    id: "magazine-amber",
    name: "Boutique Brand Frame",
    category: "Brand",
    description: "Warm espresso & champagne gold 1:1 bordered magazine look.",
    deck: {
      title: "Crafting Memorable Brand Experiences",
      aspect: "1:1",
      headingFont: "Lora",
      bodyFont: "Plus Jakarta Sans",
      fontScale: "standard",
      showSlideNumbers: true,
      showSwipeHint: true,
      author: {
        name: "Atelier Studio",
        handle: "@atelier_hq",
        showHandle: true,
        showAvatar: true,
      },
      slides: [
        {
          id: "tb_1",
          layout: "cover",
          templateStyle: "magazine-frame",
          eyebrow: "BRAND CRAFT",
          title: "Small sensory details turn first-time buyers into advocates",
          body: "Why tactile typography and unhurried storytelling convert better.",
          emojiBadge: "",
          backgroundColor: "#241B17",
          backgroundGradientTo: "#3B2820",
          textColor: "#FDF8F3",
          accentColor: "#D97706",
          imagePlacement: "background",
          overlay: { enabled: false, style: "solid", color: "#18110E", opacity: 45 },
          textAlign: "center",
          showAuthor: true,
        },
        {
          id: "tb_2",
          layout: "content",
          templateStyle: "magazine-frame",
          eyebrow: "PRINCIPLE 01",
          title: "Lead with atmosphere before specs",
          body: "Show the feeling of using your product in the very first frame.",
          emojiBadge: "",
          backgroundColor: "#241B17",
          backgroundGradientTo: "#3B2820",
          textColor: "#FDF8F3",
          accentColor: "#D97706",
          imagePlacement: "background",
          overlay: { enabled: false, style: "solid", color: "#18110E", opacity: 45 },
          textAlign: "center",
          showAuthor: true,
        },
        {
          id: "tb_3",
          layout: "cta",
          templateStyle: "magazine-frame",
          eyebrow: "CURATED BY ATELIER",
          title: "Save this moodboard for your next campaign",
          body: "Follow @atelier_hq for creative direction notes.",
          emojiBadge: "",
          backgroundColor: "#241B17",
          backgroundGradientTo: "#3B2820",
          textColor: "#FDF8F3",
          accentColor: "#D97706",
          imagePlacement: "background",
          overlay: { enabled: false, style: "solid", color: "#18110E", opacity: 45 },
          textAlign: "center",
          showAuthor: true,
        },
      ],
    },
  },
  {
    id: "hooks-framework",
    name: "Hooks That Stop the Scroll",
    category: "Copywriting",
    description: "High-contrast midnight navy deck built for punchy LinkedIn hooks.",
    deck: {
      title: "How to Write Hooks That Stop the Scroll",
      aspect: "4:5",
      headingFont: "Montserrat",
      bodyFont: "Plus Jakarta Sans",
      fontScale: "bold",
      showSlideNumbers: true,
      showSwipeHint: true,
      author: {
        name: "Alex Morgan",
        handle: "@alexmorgan",
        showHandle: true,
        showAvatar: true,
      },
      slides: [
        {
          id: "t1_1",
          layout: "cover",
          templateStyle: "standard",
          eyebrow: "COPYWRITING PLAYBOOK",
          title: "How to write hooks that never get skipped",
          body: "5 repeatable openers that doubled our organic reach.",
          emojiBadge: "",
          emojis: [{ id: "em_hook_1", emoji: "🎯", x: 16, y: 24, size: 42 }],
          backgroundColor: "#14183B",
          backgroundGradientTo: "#1F2A6B",
          textColor: "#FFFFFF",
          accentColor: "#38BDF8",
          imagePlacement: "background",
          overlay: { enabled: false, style: "gradient-bottom", color: "#0B0E24", opacity: 55 },
          textAlign: "left",
          showAuthor: true,
        },
        {
          id: "t1_2",
          layout: "content",
          templateStyle: "standard",
          eyebrow: "01 · SPECIFIC NUMBERS",
          title: "Replace vague claims with concrete proof",
          body: "Instead of 'How I grew fast', write 'How 14 posts generated 82 qualified demos in 30 days.'",
          emojiBadge: "",
          backgroundColor: "#14183B",
          backgroundGradientTo: "#1F2A6B",
          textColor: "#FFFFFF",
          accentColor: "#38BDF8",
          imagePlacement: "card",
          overlay: { enabled: false, style: "solid", color: "#0B0E24", opacity: 45 },
          textAlign: "left",
          showAuthor: true,
        },
        {
          id: "t1_3",
          layout: "quote",
          templateStyle: "standard",
          eyebrow: "KEY PRINCIPLE",
          title: "Your first two lines have one job: earn the click on 'see more'.",
          body: "Write the hook last, once your main takeaway is crystal clear.",
          emojiBadge: "",
          backgroundColor: "#14183B",
          backgroundGradientTo: "#1F2A6B",
          textColor: "#FFFFFF",
          accentColor: "#38BDF8",
          imagePlacement: "background",
          overlay: { enabled: false, style: "card", color: "#0B0E24", opacity: 50 },
          textAlign: "left",
          showAuthor: true,
        },
        {
          id: "t1_4",
          layout: "cta",
          templateStyle: "standard",
          eyebrow: "YOUR TURN",
          title: "Save this checklist before your next post",
          body: "Drop your favorite hook formula in the comments below.",
          emojiBadge: "",
          backgroundColor: "#14183B",
          backgroundGradientTo: "#1F2A6B",
          textColor: "#FFFFFF",
          accentColor: "#38BDF8",
          imagePlacement: "background",
          overlay: { enabled: false, style: "solid", color: "#0B0E24", opacity: 45 },
          textAlign: "center",
          showAuthor: true,
        },
      ],
    },
  },
];

const STORAGE_KEY = "brandpilot_saved_carousels_v1";

export function loadSavedDecks(): CarouselDeck[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function upsertSavedDeck(deck: CarouselDeck): CarouselDeck[] {
  const existing = loadSavedDecks();
  const updatedDeck: CarouselDeck = {
    ...deck,
    updatedAt: new Date().toISOString(),
  };
  const next = [updatedDeck, ...existing.filter((d) => d.id !== deck.id)].slice(0, 24);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    const compact = next.slice(0, 8);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(compact));
    return compact;
  }
  return next;
}

export function deleteSavedDeck(deckId: string): CarouselDeck[] {
  const next = loadSavedDecks().filter((d) => d.id !== deckId);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}

export async function compressImageFile(file: File, maxDimension = 1280): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read selected file."));
    reader.onload = () => {
      const src = typeof reader.result === "string" ? reader.result : "";
      if (!src) {
        reject(new Error("Empty image data."));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image format."));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const outputType = file.type === "image/png" ? "image/png" : "image/jpeg";
        resolve(canvas.toDataURL(outputType, 0.86));
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}
