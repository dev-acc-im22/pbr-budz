import React, { useEffect, useRef, useState } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowLeft,
  AtSign,
  Bold,
  CalendarPlus,
  CaseSensitive,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileDown,
  ImagePlus,
  IndentDecrease,
  IndentIncrease,
  Italic,
  Layers,
  LayoutTemplate,
  List,
  ListOrdered,
  Loader2,
  Minus,
  MoveVertical,
  Paintbrush,
  Palette,
  Plus,
  Save,
  Share2,
  Smile,
  Sparkles,
  Trash2,
  Type,
  Underline,
  Upload,
  Wand2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { generateCarouselContent } from "@/services/geminiService";
import {
  COLOR_PALETTES,
  CarouselDeck,
  CarouselFontId,
  CarouselSlide,
  EMOJI_CATEGORIES,
  FONT_OPTIONS,
  FontScale,
  OverlayStyle,
  STARTER_TEMPLATES,
  SlideEmojiItem,
  SlideLayout,
  compressImageFile,
  createEmojiItemId,
  createSlideId,
  getSlideComputedSizes,
} from "./carouselTypes";
import { CanvasFocusTarget, SlideCanvasCard } from "./SlideCanvasCard";
import { exportCarouselToPdf, exportSlideToPng } from "./carouselExport";

type StudioToolId =
  | "text"
  | "uploads"
  | "overlays"
  | "emojis"
  | "colors"
  | "handle"
  | "templates"
  | "styles"
  | "ai";

interface CarouselStudioEditorProps {
  deck: CarouselDeck;
  onChangeDeck: (updater: (prev: CarouselDeck) => CarouselDeck) => void;
  onSaveDeck: () => void;
  onBackToHub: () => void;
  onScheduleDeck: () => void;
  hasUnsavedChanges: boolean;
}

const RAIL_ITEMS: {
  id: StudioToolId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "text", label: "Text & Fonts", icon: Type },
  { id: "uploads", label: "Upload Image", icon: ImagePlus },
  { id: "overlays", label: "Overlays", icon: Layers },
  { id: "emojis", label: "Emojis", icon: Smile },
  { id: "colors", label: "Color Themes", icon: Palette },
  { id: "handle", label: "Handle & Brand", icon: AtSign },
  { id: "templates", label: "Layouts", icon: LayoutTemplate },
  { id: "styles", label: "Starter Styles", icon: Paintbrush },
  { id: "ai", label: "AI Writer", icon: Sparkles },
];

const DEFAULT_EMOJI_SPOTS: { x: number; y: number }[] = [
  { x: 80, y: 22 },
  { x: 18, y: 24 },
  { x: 78, y: 74 },
  { x: 22, y: 74 },
  { x: 50, y: 20 },
];

export const CarouselStudioEditor: React.FC<CarouselStudioEditorProps> = ({
  deck,
  onChangeDeck,
  onSaveDeck,
  onBackToHub,
  onScheduleDeck,
  hasUnsavedChanges,
}) => {
  const [activeTool, setActiveTool] = useState<StudioToolId>("text");
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [stageZoom, setStageZoom] = useState<"compact" | "fit" | "large">("fit");
  const [selectedEmojiId, setSelectedEmojiId] = useState<string | null>(null);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [aiTopic, setAiTopic] = useState("");
  const [aiPersona, setAiPersona] = useState("");
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingPng, setIsExportingPng] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [copiedSlide, setCopiedSlide] = useState<CarouselSlide | null>(null);
  const [activeTextTarget, setActiveTextTarget] = useState<"title" | "body">("title");
  const [spacingMenuOpen, setSpacingMenuOpen] = useState(false);

  const slidePhotoInputRef = useRef<HTMLInputElement | null>(null);
  const avatarPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const eyebrowInputRef = useRef<HTMLInputElement | null>(null);
  const headlineInputRef = useRef<HTMLInputElement | null>(null);
  const bodyTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const handleInputRef = useRef<HTMLInputElement | null>(null);
  const filmstripButtonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const spacingPopoverRef = useRef<HTMLDivElement | null>(null);

  const safeSlideIndex = Math.min(currentSlideIndex, Math.max(0, deck.slides.length - 1));
  const activeSlide = deck.slides[safeSlideIndex];
  const computedSizes = getSlideComputedSizes(deck, activeSlide);
  const activeFontSize =
    activeTextTarget === "title" ? computedSizes.titleSize : computedSizes.bodySize;

  useEffect(() => {
    if (!spacingMenuOpen) return;
    const handleOutside = (e: PointerEvent) => {
      if (
        spacingPopoverRef.current &&
        !spacingPopoverRef.current.contains(e.target as Node)
      ) {
        setSpacingMenuOpen(false);
      }
    };
    document.addEventListener("pointerdown", handleOutside);
    return () => document.removeEventListener("pointerdown", handleOutside);
  }, [spacingMenuOpen]);

  const stageCardWidth =
    stageZoom === "compact" ? 310 : stageZoom === "large" ? 432 : 372;

  const updateCurrentSlide = (updater: (slide: CarouselSlide) => CarouselSlide) => {
    onChangeDeck((prev) => ({
      ...prev,
      slides: prev.slides.map((s, idx) => (idx === safeSlideIndex ? updater(s) : s)),
    }));
  };

  const applyToAllSlides = (updater: (slide: CarouselSlide) => CarouselSlide) => {
    onChangeDeck((prev) => ({
      ...prev,
      slides: prev.slides.map((s) => updater(s)),
    }));
  };

  const handleSelectSlide = (index: number) => {
    setCurrentSlideIndex(index);
    setSelectedEmojiId(null);
    setSpacingMenuOpen(false);
    filmstripButtonRefs.current[index]?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
      inline: "nearest",
    });
  };

  const handleCanvasElementFocus = (target: CanvasFocusTarget) => {
    if (target === "eyebrow") {
      setActiveTool("text");
      setTimeout(() => eyebrowInputRef.current?.focus(), 40);
    } else if (target === "title") {
      setActiveTextTarget("title");
      setActiveTool("text");
      setTimeout(() => headlineInputRef.current?.focus(), 40);
    } else if (target === "body") {
      setActiveTextTarget("body");
      setActiveTool("text");
      setTimeout(() => bodyTextareaRef.current?.focus(), 40);
    } else if (target === "image") {
      setActiveTool("uploads");
    } else if (target === "author") {
      setActiveTool("handle");
      setTimeout(() => handleInputRef.current?.focus(), 40);
    }
  };

  const handleSlideImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 1280);
      updateCurrentSlide((s) => ({
        ...s,
        imageUrl: compressed,
        overlay:
          s.imagePlacement === "background" && !s.overlay.enabled
            ? { ...s.overlay, enabled: true, style: "gradient-bottom", opacity: 55 }
            : s.overlay,
      }));
      toast.success("Image added to slide");
    } catch {
      toast.error("Could not load that image file.");
    } finally {
      e.target.value = "";
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 256);
      onChangeDeck((prev) => ({
        ...prev,
        author: { ...prev.author, avatarUrl: compressed, showAvatar: true },
      }));
      toast.success("Profile photo updated");
    } catch {
      toast.error("Could not process avatar image.");
    } finally {
      e.target.value = "";
    }
  };

  const handleApplyImageUrl = () => {
    const url = imageUrlInput.trim();
    if (!url) return;
    updateCurrentSlide((s) => ({
      ...s,
      imageUrl: url,
      overlay:
        s.imagePlacement === "background" && !s.overlay.enabled
          ? { ...s.overlay, enabled: true, style: "gradient-bottom", opacity: 55 }
          : s.overlay,
    }));
    setImageUrlInput("");
    toast.success("Image URL applied to slide");
  };

  const handleDropEmojiOnSlide = (emoji: string) => {
    const existingCount = activeSlide.emojis?.length ?? 0;
    const spot = DEFAULT_EMOJI_SPOTS[existingCount % DEFAULT_EMOJI_SPOTS.length];
    const jitter = (existingCount >= DEFAULT_EMOJI_SPOTS.length ? (existingCount % 3) * 5 : 0);
    const newEmoji: SlideEmojiItem = {
      id: createEmojiItemId(),
      emoji,
      x: Math.min(88, spot.x + jitter),
      y: Math.min(88, spot.y + jitter),
      size: 46,
      rotation: 0,
    };

    updateCurrentSlide((s) => ({
      ...s,
      emojis: [...(s.emojis || []), newEmoji],
    }));
    setSelectedEmojiId(newEmoji.id);
  };

  const handleUpdateEmoji = (id: string, patch: Partial<SlideEmojiItem>) => {
    updateCurrentSlide((s) => ({
      ...s,
      emojis: (s.emojis || []).map((em) => (em.id === id ? { ...em, ...patch } : em)),
    }));
  };

  const handleRemoveEmoji = (id: string) => {
    updateCurrentSlide((s) => ({
      ...s,
      emojis: (s.emojis || []).filter((em) => em.id !== id),
    }));
    if (selectedEmojiId === id) {
      setSelectedEmojiId(null);
    }
  };

  const handleAddSlide = (presetLayout: SlideLayout = "content") => {
    const refSlide = activeSlide || deck.slides[0];
    const newSlide: CarouselSlide = {
      id: createSlideId(),
      layout: presetLayout,
      templateStyle: refSlide.templateStyle || "standard",
      eyebrow:
        presetLayout === "cover"
          ? "NEW DECK"
          : presetLayout === "cta"
          ? "TAKEAWAY"
          : presetLayout === "quote"
          ? "KEY INSIGHT"
          : `SLIDE ${String(deck.slides.length + 1).padStart(2, "0")}`,
      title:
        presetLayout === "cta"
          ? "Save this carousel for later"
          : presetLayout === "quote"
          ? "Clarity always beats complexity."
          : "Add your slide headline here",
      body:
        presetLayout === "cta"
          ? "Follow for weekly breakdowns and playbooks."
          : "Keep this point concise so readers can scan it in 3 seconds.",
      emojiBadge: "",
      emojis: [],
      backgroundColor: refSlide.backgroundColor,
      backgroundGradientTo: refSlide.backgroundGradientTo,
      textColor: refSlide.textColor,
      accentColor: refSlide.accentColor,
      imagePlacement: presetLayout === "split-photo" ? "card" : "background",
      overlay: { ...refSlide.overlay, enabled: false },
      textAlign: presetLayout === "cta" ? "center" : "left",
      showAuthor: true,
    };

    const insertAt = safeSlideIndex + 1;
    onChangeDeck((prev) => {
      const copy = [...prev.slides];
      copy.splice(insertAt, 0, newSlide);
      return { ...prev, slides: copy };
    });
    handleSelectSlide(insertAt);
  };

  const cloneSlide = (source: CarouselSlide): CarouselSlide => ({
    ...source,
    id: createSlideId(),
    overlay: { ...source.overlay },
    emojis: source.emojis ? source.emojis.map((em) => ({ ...em, id: createEmojiItemId() })) : [],
    bullets: source.bullets ? [...source.bullets] : undefined,
  });

  const handleDuplicateSlide = () => {
    if (!activeSlide) return;
    const clone = cloneSlide(activeSlide);
    const insertAt = safeSlideIndex + 1;
    onChangeDeck((prev) => {
      const copy = [...prev.slides];
      copy.splice(insertAt, 0, clone);
      return { ...prev, slides: copy };
    });
    handleSelectSlide(insertAt);
    toast.success("Slide duplicated");
  };

  const handleCopySlide = () => {
    if (!activeSlide) return;
    setCopiedSlide(cloneSlide(activeSlide));
    toast.success("Slide copied — press Ctrl+V to paste");
  };

  const handlePasteSlide = () => {
    if (!copiedSlide) return;
    const pasted = cloneSlide(copiedSlide);
    const insertAt = safeSlideIndex + 1;
    onChangeDeck((prev) => {
      const copy = [...prev.slides];
      copy.splice(insertAt, 0, pasted);
      return { ...prev, slides: copy };
    });
    handleSelectSlide(insertAt);
    toast.success("Slide pasted");
  };

  const handleDeleteSlide = (indexToRemove: number) => {
    if (deck.slides.length <= 1) {
      toast.error("A carousel needs at least 1 slide.");
      return;
    }
    if (indexToRemove < 0 || indexToRemove >= deck.slides.length) return;
    const nextLength = deck.slides.length - 1;
    const nextSelectedIndex =
      indexToRemove < safeSlideIndex
        ? safeSlideIndex - 1
        : Math.max(0, Math.min(safeSlideIndex, nextLength - 1));

    onChangeDeck((prev) => ({
      ...prev,
      slides: prev.slides.filter((_, idx) => idx !== indexToRemove),
    }));
    handleSelectSlide(nextSelectedIndex);
    toast.success(`Deleted slide ${indexToRemove + 1}`);
  };

  const shortcutHandlersRef = useRef({
    safeSlideIndex: 0,
    slidesLength: 1,
    hasCopiedSlide: false,
    selectSlide: (_idx: number) => {},
    deleteSlide: (_idx: number) => {},
    duplicateSlide: () => {},
    copySlide: () => {},
    pasteSlide: () => {},
  });

  shortcutHandlersRef.current = {
    safeSlideIndex,
    slidesLength: deck.slides.length,
    hasCopiedSlide: Boolean(copiedSlide),
    selectSlide: handleSelectSlide,
    deleteSlide: handleDeleteSlide,
    duplicateSlide: handleDuplicateSlide,
    copySlide: handleCopySlide,
    pasteSlide: handlePasteSlide,
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tagName = target?.tagName;
      const isFormControl =
        tagName === "INPUT" ||
        tagName === "TEXTAREA" ||
        tagName === "SELECT" ||
        Boolean(target?.isContentEditable);

      if (isFormControl) return;

      const h = shortcutHandlersRef.current;
      const modKey = e.ctrlKey || e.metaKey;
      const lowerKey = e.key.toLowerCase();

      if (modKey && !e.altKey && !e.shiftKey && lowerKey === "d") {
        e.preventDefault();
        h.duplicateSlide();
        return;
      }

      if (modKey && !e.altKey && !e.shiftKey && lowerKey === "c") {
        if (window.getSelection()?.toString()) return;
        e.preventDefault();
        h.copySlide();
        return;
      }

      if (modKey && !e.altKey && !e.shiftKey && lowerKey === "v") {
        if (!h.hasCopiedSlide) return;
        e.preventDefault();
        h.pasteSlide();
        return;
      }

      if (!modKey && !e.altKey && (e.key === "ArrowLeft" || e.key === "ArrowUp")) {
        e.preventDefault();
        h.selectSlide(Math.max(0, h.safeSlideIndex - 1));
        return;
      }

      if (!modKey && !e.altKey && (e.key === "ArrowRight" || e.key === "ArrowDown")) {
        e.preventDefault();
        h.selectSlide(Math.min(h.slidesLength - 1, h.safeSlideIndex + 1));
        return;
      }

      if (!modKey && !e.altKey && e.key === "Delete") {
        e.preventDefault();
        h.deleteSlide(h.safeSlideIndex);
        return;
      }

      if (!modKey && !e.altKey && e.key === "Backspace") {
        e.preventDefault();
        if (h.safeSlideIndex === 0) {
          toast.info("Already on the first slide — no previous slide to delete.");
        } else {
          h.deleteSlide(h.safeSlideIndex - 1);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleMoveSlide = (direction: -1 | 1) => {
    const targetIdx = safeSlideIndex + direction;
    if (targetIdx < 0 || targetIdx >= deck.slides.length) return;
    onChangeDeck((prev) => {
      const nextSlides = [...prev.slides];
      const [moved] = nextSlides.splice(safeSlideIndex, 1);
      nextSlides.splice(targetIdx, 0, moved);
      return { ...prev, slides: nextSlides };
    });
    handleSelectSlide(targetIdx);
  };

  const handleGenerateWithAi = async () => {
    if (!aiTopic.trim()) {
      toast.error("Enter a topic, article summary, or URL first.");
      return;
    }
    setIsGeneratingAi(true);
    try {
      const result = await generateCarouselContent(aiTopic.trim(), aiPersona.trim() || undefined);
      const rawSlides = Array.isArray(result?.slides) ? result.slides : [];
      if (rawSlides.length === 0) {
        toast.error("AI returned no slides. Please try another topic.");
        return;
      }

      const ref = activeSlide || deck.slides[0];
      const mappedSlides: CarouselSlide[] = rawSlides.map(
        (item: { title?: string; content?: string }, idx: number) => {
          const isFirst = idx === 0;
          const isLast = idx === rawSlides.length - 1;
          return {
            id: createSlideId(),
            layout: isFirst ? "cover" : isLast ? "cta" : "content",
            templateStyle: ref.templateStyle || "standard",
            eyebrow: isFirst
              ? "PLAYBOOK"
              : isLast
              ? "ACTION STEP"
              : `POINT ${String(idx).padStart(2, "0")}`,
            title: String(item.title || `Slide ${idx + 1}`),
            body: String(item.content || ""),
            emojiBadge: "",
            emojis: [],
            backgroundColor: ref.backgroundColor,
            backgroundGradientTo: ref.backgroundGradientTo,
            textColor: ref.textColor,
            accentColor: ref.accentColor,
            imagePlacement: "card",
            overlay: { ...ref.overlay, enabled: false },
            textAlign: isLast ? "center" : "left",
            showAuthor: true,
          };
        }
      );

      onChangeDeck((prev) => ({
        ...prev,
        title: aiTopic.trim().slice(0, 64),
        slides: mappedSlides,
      }));
      handleSelectSlide(0);
      toast.success(`Generated ${mappedSlides.length} slides into your canvas`);
    } catch (err) {
      console.error(err);
      toast.error("Could not generate slides right now.");
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleExportPdf = async () => {
    setIsExportingPdf(true);
    try {
      await exportCarouselToPdf(deck);
      toast.success(`Exported ${deck.slides.length}-page PDF`);
    } catch (err) {
      console.error(err);
      toast.error("Failed to generate PDF export.");
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleExportPng = async () => {
    setIsExportingPng(true);
    try {
      await exportSlideToPng(deck, safeSlideIndex);
      toast.success(`Downloaded slide ${safeSlideIndex + 1} PNG`);
    } catch (err) {
      console.error(err);
      toast.error("Failed to export slide image.");
    } finally {
      setIsExportingPng(false);
    }
  };

  const handleCopyShareSummary = async () => {
    const summary = [
      deck.title,
      deck.author.handle ? `By ${deck.author.name} (${deck.author.handle})` : "",
      "",
      ...deck.slides.map(
        (s, i) => `Slide ${i + 1}: ${s.title}${s.body ? `\n${s.body}` : ""}`
      ),
    ]
      .filter(Boolean)
      .join("\n\n");

    try {
      await navigator.clipboard.writeText(summary);
      setCopiedShare(true);
      toast.success("Carousel text copied to clipboard");
      setTimeout(() => setCopiedShare(false), 2000);
    } catch {
      toast.error("Clipboard access blocked in browser.");
    }
  };

  if (!activeSlide) return null;

  const activeSlideEmojis = activeSlide.emojis || [];
  const selectedEmoji = activeSlideEmojis.find((em) => em.id === selectedEmojiId) || null;

  return (
    <div className="flex flex-col flex-1 bg-background text-foreground min-h-[calc(100vh-64px)]">
      {/* Top Studio Header Bar */}
      <header className="h-14 border-b border-border bg-card px-3 md:px-5 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBackToHub}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-border bg-background hover:bg-muted transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Carousel Hub</span>
          </button>

          <input
            type="text"
            value={deck.title}
            onChange={(e) => onChangeDeck((prev) => ({ ...prev, title: e.target.value }))}
            aria-label="Carousel deck title"
            placeholder="Untitled Carousel"
            className="h-8 px-2.5 rounded-md bg-transparent hover:bg-muted/60 focus:bg-background border border-transparent focus:border-border text-sm font-semibold text-foreground focus:outline-none min-w-[140px] max-w-[260px] truncate"
          />

          <span className="hidden xl:inline text-xs text-muted-foreground whitespace-nowrap">
            {hasUnsavedChanges ? "Unsaved changes" : "Saved"}
          </span>
        </div>

        {/* Center Ratio Switcher */}
        <div className="hidden md:flex items-center gap-1 p-1 rounded-lg bg-muted/60 border border-border/60 shrink-0">
          <button
            type="button"
            onClick={() => onChangeDeck((prev) => ({ ...prev, aspect: "4:5" }))}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              deck.aspect === "4:5"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            4:5 Portrait
          </button>
          <button
            type="button"
            onClick={() => onChangeDeck((prev) => ({ ...prev, aspect: "1:1" }))}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              deck.aspect === "1:1"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            1:1 Square
          </button>
        </div>

        {/* Right Primary Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onSaveDeck}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-border bg-background hover:bg-muted transition-colors whitespace-nowrap shrink-0"
          >
            <Save className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Save</span>
          </button>

          <button
            type="button"
            onClick={handleCopyShareSummary}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-border bg-background hover:bg-muted transition-colors whitespace-nowrap shrink-0"
          >
            {copiedShare ? (
              <Check className="w-3.5 h-3.5 text-emerald-500" />
            ) : (
              <Share2 className="w-3.5 h-3.5" />
            )}
            <span className="hidden lg:inline">{copiedShare ? "Copied" : "Copy Text"}</span>
          </button>

          <button
            type="button"
            onClick={onScheduleDeck}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-border bg-background hover:bg-muted transition-colors whitespace-nowrap shrink-0"
          >
            <CalendarPlus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Schedule</span>
          </button>

          <button
            type="button"
            onClick={handleExportPng}
            disabled={isExportingPng}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-border bg-background hover:bg-muted transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            {isExportingPng ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            <span>PNG</span>
          </button>

          <button
            type="button"
            onClick={handleExportPdf}
            disabled={isExportingPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-[#5A54F9] text-white hover:bg-[#5A54F9]/90 transition-colors shadow-sm whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            {isExportingPdf ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <FileDown className="w-3.5 h-3.5" />
            )}
            <span>Export PDF</span>
          </button>
        </div>
      </header>

      {/* Main Canva-Style 3-Zone Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        {/* Zone 1: Left Canva Icon Rail */}
        <aside className="flex lg:flex-col border-b lg:border-b-0 lg:border-r border-border bg-card overflow-x-auto lg:overflow-x-hidden lg:overflow-y-auto lg:w-[118px] shrink-0 py-2 lg:py-4 px-2.5 gap-2">
          {RAIL_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTool === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTool(item.id)}
                className={`flex lg:flex-col items-center justify-center gap-2 lg:gap-2.5 px-3 lg:px-2 py-3 rounded-xl border transition-colors shrink-0 ${
                  isActive
                    ? "bg-[#5A54F9]/12 border-[#5A54F9]/30 text-[#5A54F9]"
                    : "border-transparent text-zinc-900 dark:text-zinc-100 hover:bg-muted"
                }`}
              >
                <Icon className="w-6 h-6 shrink-0" />
                <span
                  className={`whitespace-nowrap text-xs lg:text-[12px] leading-tight text-black dark:text-white ${
                    isActive ? "font-bold" : "font-semibold"
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </aside>

        {/* Zone 2: Dark Mode Gradient Contextual Tool Drawer */}
        <section className="dark [color-scheme:dark] [--background:224_36%_11%] [--card:224_32%_14%] [--muted:224_40%_7%] [--muted-foreground:215_22%_72%] [--border:224_24%_23%] [--input:224_24%_23%] w-full lg:w-[360px] xl:w-[380px] border-b lg:border-b-0 lg:border-r border-slate-800/90 bg-gradient-to-b from-[#14192C] via-[#181E34] to-[#0B0F1B] text-slate-100 overflow-y-auto shrink-0 p-5 md:p-6 max-h-[380px] lg:max-h-none">
          {/* PANEL 1: TEXT & FONTS */}
          {activeTool === "text" && (
            <div className="space-y-6">
              <div className="flex items-baseline justify-between">
                <h2 className="text-sm font-bold text-foreground">Slide Copy & Fonts</h2>
                <span className="text-xs font-medium text-muted-foreground tabular-nums">
                  Slide {safeSlideIndex + 1} / {deck.slides.length}
                </span>
              </div>

              {/* Clean Segmented Layout Switcher */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-muted-foreground">
                  Layout Structure
                </label>
                <div className="grid grid-cols-5 gap-1 p-1 rounded-xl bg-muted/60 border border-border/50">
                  {(
                    [
                      { id: "cover", label: "Cover" },
                      { id: "content", label: "Text" },
                      { id: "split-photo", label: "Photo" },
                      { id: "quote", label: "Quote" },
                      { id: "cta", label: "CTA" },
                    ] as { id: SlideLayout; label: string }[]
                  ).map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() =>
                        updateCurrentSlide((s) => ({
                          ...s,
                          layout: l.id,
                          imagePlacement: l.id === "split-photo" ? "card" : s.imagePlacement,
                        }))
                      }
                      className={`py-1.5 rounded-lg text-[11px] font-semibold transition-all ${
                        activeSlide.layout === l.id
                          ? "bg-background text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Copy Fields */}
              <div className="space-y-4">
                {activeSlide.templateStyle === "metric-hero" && (
                  <div className="grid grid-cols-2 gap-3 pb-1">
                    <div>
                      <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
                        Metric Value
                      </label>
                      <input
                        type="text"
                        value={activeSlide.metricValue || ""}
                        onChange={(e) =>
                          updateCurrentSlide((s) => ({ ...s, metricValue: e.target.value }))
                        }
                        placeholder="+284%"
                        className="w-full h-9 px-3 rounded-lg bg-background border border-border text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#5A54F9]/35"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
                        Metric Label
                      </label>
                      <input
                        type="text"
                        value={activeSlide.metricLabel || ""}
                        onChange={(e) =>
                          updateCurrentSlide((s) => ({ ...s, metricLabel: e.target.value }))
                        }
                        placeholder="PIPELINE LIFT"
                        className="w-full h-9 px-3 rounded-lg bg-background border border-border text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#5A54F9]/35"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
                    Tagline / Eyebrow
                  </label>
                  <input
                    ref={eyebrowInputRef}
                    type="text"
                    value={activeSlide.eyebrow}
                    onChange={(e) =>
                      updateCurrentSlide((s) => ({ ...s, eyebrow: e.target.value }))
                    }
                    placeholder="e.g. STEP 01"
                    className="w-full h-9 px-3 rounded-lg bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-[#5A54F9]/35"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
                    Headline
                  </label>
                  <input
                    ref={headlineInputRef}
                    type="text"
                    value={activeSlide.title}
                    onFocus={() => setActiveTextTarget("title")}
                    onChange={(e) =>
                      updateCurrentSlide((s) => ({ ...s, title: e.target.value }))
                    }
                    placeholder="Write a punchy slide headline..."
                    className="w-full h-10 px-3 rounded-lg bg-background border border-border text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#5A54F9]/35"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
                    Body Copy
                  </label>
                  <textarea
                    ref={bodyTextareaRef}
                    rows={3}
                    value={activeSlide.body}
                    onFocus={() => setActiveTextTarget("body")}
                    onChange={(e) =>
                      updateCurrentSlide((s) => ({ ...s, body: e.target.value }))
                    }
                    placeholder="Keep it scannable (1–3 short sentences)..."
                    className="w-full px-3 py-2.5 rounded-lg bg-background border border-border text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#5A54F9]/35 resize-none"
                  />
                </div>

                {(activeSlide.bullets && activeSlide.bullets.length > 0) ||
                activeSlide.templateStyle === "checklist-clean" ||
                activeSlide.templateStyle === "terminal-code" ? (
                  <div>
                    <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
                      Checklist / Code Lines (one per line)
                    </label>
                    <textarea
                      rows={3}
                      value={(activeSlide.bullets || []).join("\n")}
                      onChange={(e) => {
                        const lines = e.target.value
                          .split("\n")
                          .map((l) => l.trimEnd())
                          .filter((l, idx, arr) => l.length > 0 || idx < arr.length - 1);
                        updateCurrentSlide((s) => ({
                          ...s,
                          bullets: lines.filter(Boolean).length > 0 ? lines : undefined,
                        }));
                      }}
                      placeholder="First bullet point&#10;Second bullet point"
                      className="w-full px-3 py-2 rounded-lg bg-background border border-border text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#5A54F9]/35 resize-none"
                    />
                  </div>
                ) : null}
              </div>

              {/* Typography & Formatting Section */}
              <div className="pt-5 border-t border-border/60 space-y-4">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Typography
                </div>

                <div className="space-y-3.5">
                  <div>
                    <label
                      htmlFor="carousel-heading-font"
                      className="block text-xs font-semibold text-muted-foreground mb-1.5"
                    >
                      Heading Font
                    </label>
                    <select
                      id="carousel-heading-font"
                      value={deck.headingFont}
                      onChange={(e) =>
                        onChangeDeck((prev) => ({
                          ...prev,
                          headingFont: e.target.value as CarouselFontId,
                        }))
                      }
                      className="w-full h-10 px-3 rounded-lg bg-background border border-border text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-[#5A54F9]/35"
                    >
                      {FONT_OPTIONS.map((font) => (
                        <option key={font.id} value={font.id} className="bg-[#121728] text-slate-100">
                          {font.label} — {font.category}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="carousel-body-font"
                      className="block text-xs font-semibold text-muted-foreground mb-1.5"
                    >
                      Body Font
                    </label>
                    <select
                      id="carousel-body-font"
                      value={deck.bodyFont}
                      onChange={(e) =>
                        onChangeDeck((prev) => ({
                          ...prev,
                          bodyFont: e.target.value as CarouselFontId,
                        }))
                      }
                      className="w-full h-10 px-3 rounded-lg bg-background border border-border text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-[#5A54F9]/35"
                    >
                      {FONT_OPTIONS.map((font) => (
                        <option key={font.id} value={font.id} className="bg-[#121728] text-slate-100">
                          {font.label} — {font.category}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
                        Alignment
                      </label>
                      <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-muted/60 border border-border/50">
                        <button
                          type="button"
                          onClick={() => updateCurrentSlide((s) => ({ ...s, textAlign: "left" }))}
                          title="Align left"
                          className={`h-7 flex items-center justify-center rounded-md text-xs font-medium transition-all ${
                            activeSlide.textAlign === "left"
                              ? "bg-background text-foreground shadow-sm"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          <AlignLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateCurrentSlide((s) => ({ ...s, textAlign: "center" }))}
                          title="Align center"
                          className={`h-7 flex items-center justify-center rounded-md text-xs font-medium transition-all ${
                            activeSlide.textAlign === "center"
                              ? "bg-background text-foreground shadow-sm"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          <AlignCenter className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateCurrentSlide((s) => ({ ...s, textAlign: "right" }))}
                          title="Align right"
                          className={`h-7 flex items-center justify-center rounded-md text-xs font-medium transition-all ${
                            activeSlide.textAlign === "right"
                              ? "bg-background text-foreground shadow-sm"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          <AlignRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
                        Text Size
                      </label>
                      <select
                        value={deck.fontScale}
                        onChange={(e) =>
                          onChangeDeck((prev) => ({
                            ...prev,
                            fontScale: e.target.value as FontScale,
                          }))
                        }
                        className="w-full h-9 px-2.5 rounded-lg bg-background border border-border text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#5A54F9]/35"
                      >
                        <option value="compact" className="bg-[#121728] text-slate-100">Compact</option>
                        <option value="standard" className="bg-[#121728] text-slate-100">Standard</option>
                        <option value="bold" className="bg-[#121728] text-slate-100">Bold Display</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PANEL 2: UPLOAD IMAGE */}
          {activeTool === "uploads" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-sm font-bold text-foreground">Upload Image</h2>
                <p className="text-xs text-muted-foreground mt-1">
                  Add a photo, screenshot, or backdrop to Slide {safeSlideIndex + 1}.
                </p>
              </div>

              <input
                ref={slidePhotoInputRef}
                type="file"
                accept="image/*"
                onChange={handleSlideImageUpload}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => slidePhotoInputRef.current?.click()}
                className="w-full border border-dashed border-border hover:border-[#5A54F9] rounded-xl p-6 flex flex-col items-center justify-center gap-2 bg-background hover:bg-[#5A54F9]/5 transition-colors"
              >
                <div className="w-10 h-10 rounded-lg bg-[#5A54F9]/10 text-[#5A54F9] flex items-center justify-center">
                  <Upload className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-foreground">
                  Upload from Computer
                </span>
                <span className="text-[11px] text-muted-foreground">
                  PNG, JPG, or WebP (auto-optimized)
                </span>
              </button>

              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
                  Or Paste Image URL
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    placeholder="https://example.com/photo.jpg"
                    className="flex-1 h-9 px-3 rounded-lg bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-[#5A54F9]/35"
                  />
                  <button
                    type="button"
                    onClick={handleApplyImageUrl}
                    disabled={!imageUrlInput.trim()}
                    className="px-3.5 h-9 rounded-lg bg-[#5A54F9] text-white text-xs font-semibold disabled:opacity-50 whitespace-nowrap"
                  >
                    Add
                  </button>
                </div>
              </div>

              {activeSlide.imageUrl && (
                <div className="space-y-4 pt-5 border-t border-border/60">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-foreground">
                      Image Placement
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateCurrentSlide((s) => ({ ...s, imageUrl: undefined }))
                      }
                      className="text-xs font-semibold text-rose-500 hover:text-rose-600 inline-flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" /> Remove
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateCurrentSlide((s) => ({
                          ...s,
                          imagePlacement: "background",
                          overlay: !s.overlay.enabled
                            ? {
                                ...s.overlay,
                                enabled: true,
                                style: "gradient-bottom",
                                opacity: 55,
                              }
                            : s.overlay,
                        }))
                      }
                      className={`py-2 px-3 rounded-lg border text-xs font-semibold transition-colors ${
                        activeSlide.imagePlacement === "background"
                          ? "border-[#5A54F9] bg-[#5A54F9]/12 text-[#5A54F9]"
                          : "border-border bg-background text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Full Background
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateCurrentSlide((s) => ({ ...s, imagePlacement: "card" }))
                      }
                      className={`py-2 px-3 rounded-lg border text-xs font-semibold transition-colors ${
                        activeSlide.imagePlacement === "card"
                          ? "border-[#5A54F9] bg-[#5A54F9]/12 text-[#5A54F9]"
                          : "border-border bg-background text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Framed Card
                    </button>
                  </div>

                  <div className="rounded-lg overflow-hidden border border-border h-28 bg-muted">
                    <img
                      src={activeSlide.imageUrl}
                      alt="Uploaded preview"
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      applyToAllSlides((s) => ({
                        ...s,
                        imageUrl: activeSlide.imageUrl,
                        imagePlacement: activeSlide.imagePlacement,
                      }));
                      toast.success("Image applied to all slides");
                    }}
                    className="w-full py-2 rounded-lg border border-border bg-background hover:bg-muted text-xs font-semibold transition-colors"
                  >
                    Apply Photo to All Slides
                  </button>
                </div>
              )}
            </div>
          )}

          {/* PANEL 3: OVERLAYS */}
          {activeTool === "overlays" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-foreground">Slide Overlay</h2>
                  <p className="text-xs text-muted-foreground mt-1">
                    Boost text contrast over photos or backgrounds.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={activeSlide.overlay.enabled}
                  onClick={() =>
                    updateCurrentSlide((s) => ({
                      ...s,
                      overlay: {
                        ...s.overlay,
                        enabled: !s.overlay.enabled,
                        style: s.overlay.style === "none" ? "gradient-bottom" : s.overlay.style,
                      },
                    }))
                  }
                  className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 ${
                    activeSlide.overlay.enabled ? "bg-[#5A54F9]" : "bg-muted-foreground/30"
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                      activeSlide.overlay.enabled ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-muted-foreground">
                  Overlay Style
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: "gradient-bottom", label: "Bottom Gradient" },
                      { id: "gradient-top", label: "Top Gradient" },
                      { id: "solid", label: "Full Tint Scrim" },
                      { id: "card", label: "Frosted Text Card" },
                    ] as { id: OverlayStyle; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        updateCurrentSlide((s) => ({
                          ...s,
                          overlay: { ...s.overlay, enabled: true, style: opt.id },
                        }))
                      }
                      className={`py-2.5 px-3 rounded-lg border text-xs font-semibold text-left transition-colors ${
                        activeSlide.overlay.enabled && activeSlide.overlay.style === opt.id
                          ? "border-[#5A54F9] bg-[#5A54F9]/12 text-[#5A54F9]"
                          : "border-border bg-background text-foreground hover:bg-muted"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-border/60 space-y-5">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-semibold text-muted-foreground">
                      Overlay Opacity
                    </label>
                    <span className="text-xs font-bold tabular-nums text-foreground">
                      {activeSlide.overlay.opacity}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={90}
                    step={5}
                    value={activeSlide.overlay.opacity}
                    onChange={(e) =>
                      updateCurrentSlide((s) => ({
                        ...s,
                        overlay: {
                          ...s.overlay,
                          enabled: true,
                          opacity: Number(e.target.value),
                        },
                      }))
                    }
                    className="w-full accent-[#5A54F9]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-2">
                    Overlay Tint Color
                  </label>
                  <div className="flex items-center gap-2 flex-wrap">
                    {["#09090B", "#14183B", "#064E3B", "#4338CA", "#7C2D12", "#FFFFFF"].map(
                      (swatch) => (
                        <button
                          key={swatch}
                          type="button"
                          onClick={() =>
                            updateCurrentSlide((s) => ({
                              ...s,
                              overlay: { ...s.overlay, enabled: true, color: swatch },
                            }))
                          }
                          aria-label={`Set overlay tint ${swatch}`}
                          className={`w-7 h-7 rounded-lg border transition-transform ${
                            activeSlide.overlay.color.toLowerCase() === swatch.toLowerCase()
                              ? "ring-2 ring-[#5A54F9] ring-offset-2 scale-105"
                              : "border-border"
                          }`}
                          style={{ backgroundColor: swatch }}
                        />
                      )
                    )}
                    <input
                      type="color"
                      value={activeSlide.overlay.color}
                      onChange={(e) =>
                        updateCurrentSlide((s) => ({
                          ...s,
                          overlay: { ...s.overlay, enabled: true, color: e.target.value },
                        }))
                      }
                      className="w-8 h-8 rounded cursor-pointer border border-border bg-transparent"
                      title="Custom overlay color"
                    />
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  applyToAllSlides((s) => ({
                    ...s,
                    overlay: { ...activeSlide.overlay },
                  }));
                  toast.success("Overlay style applied to all slides");
                }}
                className="w-full py-2.5 rounded-lg border border-border bg-background hover:bg-muted text-xs font-semibold transition-colors"
              >
                Apply Overlay to All Slides
              </button>
            </div>
          )}

          {/* PANEL 4: INTERACTIVE FREEFORM EMOJIS */}
          {activeTool === "emojis" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-sm font-bold text-foreground">Emojis & Stickers</h2>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  Click any emoji to drop it onto Slide {safeSlideIndex + 1}. Drag to move, use bottom-right to resize, or bottom-left to tilt.
                </p>
              </div>

              {/* Active Sticker Controls */}
              {selectedEmoji ? (
                <div className="p-4 rounded-xl bg-background border border-[#5A54F9]/40 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="text-2xl leading-none inline-block"
                        style={{ transform: `rotate(${selectedEmoji.rotation ?? 0}deg)` }}
                      >
                        {selectedEmoji.emoji}
                      </span>
                      <div>
                        <div className="text-xs font-bold text-foreground">Selected Emoji</div>
                        <div className="text-[11px] text-muted-foreground tabular-nums">
                          {selectedEmoji.size}px · {selectedEmoji.rotation ?? 0}°
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveEmoji(selectedEmoji.id)}
                      className="text-xs font-semibold text-rose-500 hover:text-rose-600 inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground mb-1">
                      <span>Size</span>
                      <span className="tabular-nums font-semibold text-foreground">
                        {selectedEmoji.size}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={20}
                      max={130}
                      step={2}
                      value={selectedEmoji.size}
                      onChange={(e) =>
                        handleUpdateEmoji(selectedEmoji.id, { size: Number(e.target.value) })
                      }
                      className="w-full accent-[#5A54F9]"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground mb-1">
                      <span>Tilt / Rotate</span>
                      <div className="flex items-center gap-2">
                        {(selectedEmoji.rotation ?? 0) !== 0 && (
                          <button
                            type="button"
                            onClick={() => handleUpdateEmoji(selectedEmoji.id, { rotation: 0 })}
                            className="text-[10px] font-semibold text-[#5A54F9] hover:underline"
                          >
                            Reset
                          </button>
                        )}
                        <span className="tabular-nums font-semibold text-foreground">
                          {selectedEmoji.rotation ?? 0}°
                        </span>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      step={5}
                      value={selectedEmoji.rotation ?? 0}
                      onChange={(e) =>
                        handleUpdateEmoji(selectedEmoji.id, { rotation: Number(e.target.value) })
                      }
                      className="w-full accent-[#5A54F9]"
                    />
                  </div>
                </div>
              ) : activeSlideEmojis.length > 0 ? (
                <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-background border border-border">
                  <div className="flex items-center gap-1.5 overflow-x-auto">
                    <span className="text-[11px] font-medium text-muted-foreground mr-1">
                      On slide:
                    </span>
                    {activeSlideEmojis.map((em) => (
                      <button
                        key={em.id}
                        type="button"
                        onClick={() => setSelectedEmojiId(em.id)}
                        className="text-lg leading-none px-1 py-0.5 rounded hover:bg-muted"
                        title="Select emoji"
                      >
                        {em.emoji}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      updateCurrentSlide((s) => ({ ...s, emojis: [], emojiBadge: "" }));
                      setSelectedEmojiId(null);
                    }}
                    className="text-[11px] font-semibold text-rose-500 hover:text-rose-600 shrink-0 ml-2"
                  >
                    Clear All
                  </button>
                </div>
              ) : null}

              {/* Clean Emoji Picker Categories */}
              <div className="space-y-5">
                {EMOJI_CATEGORIES.map((category) => (
                  <div key={category.label}>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                      {category.label}
                    </div>
                    <div className="grid grid-cols-6 gap-1.5">
                      {category.emojis.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => handleDropEmojiOnSlide(emoji)}
                          className="h-10 rounded-lg border border-border/70 bg-background hover:bg-muted hover:border-[#5A54F9]/60 hover:scale-105 text-xl flex items-center justify-center transition-all"
                          title={`Add ${emoji} to slide`}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PANEL 5: COLOR THEMES & ACTIVE SLIDE COLORS */}
          {activeTool === "colors" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-sm font-bold text-foreground">Color Themes</h2>
                <p className="text-xs text-muted-foreground mt-1">
                  Apply a curated brand palette across all slides or customize the active slide.
                </p>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5" /> Brand Palettes
                  </span>
                  <span className="text-[11px] text-muted-foreground">All slides</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {COLOR_PALETTES.map((palette) => (
                    <button
                      key={palette.id}
                      type="button"
                      onClick={() => {
                        applyToAllSlides((s) => ({
                          ...s,
                          backgroundColor: palette.backgroundColor,
                          backgroundGradientTo: palette.backgroundGradientTo,
                          textColor: palette.textColor,
                          accentColor: palette.accentColor,
                        }));
                        toast.success(`Applied ${palette.name} theme`);
                      }}
                      className="p-2.5 rounded-lg border border-border bg-background hover:border-[#5A54F9] text-left transition-colors"
                    >
                      <div className="flex items-center gap-1 mb-1.5">
                        <span
                          className="w-4 h-4 rounded-sm border border-white/15"
                          style={{ backgroundColor: palette.backgroundColor }}
                        />
                        <span
                          className="w-4 h-4 rounded-sm border border-white/15"
                          style={{ backgroundColor: palette.accentColor }}
                        />
                        <span
                          className="w-4 h-4 rounded-sm border border-white/15"
                          style={{ backgroundColor: palette.textColor }}
                        />
                      </div>
                      <div className="text-[11px] font-semibold truncate">{palette.name}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-5 border-t border-border/60">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2.5">
                  Active Slide Colors
                </span>
                <div className="grid grid-cols-3 gap-2.5">
                  <label className="flex flex-col gap-1.5 text-[11px] font-medium text-muted-foreground">
                    <span>Background</span>
                    <input
                      type="color"
                      value={activeSlide.backgroundColor}
                      onChange={(e) =>
                        updateCurrentSlide((s) => ({
                          ...s,
                          backgroundColor: e.target.value,
                          backgroundGradientTo: undefined,
                        }))
                      }
                      className="w-full h-8 rounded-md border border-border cursor-pointer bg-transparent"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 text-[11px] font-medium text-muted-foreground">
                    <span>Text</span>
                    <input
                      type="color"
                      value={activeSlide.textColor}
                      onChange={(e) =>
                        updateCurrentSlide((s) => ({ ...s, textColor: e.target.value }))
                      }
                      className="w-full h-8 rounded-md border border-border cursor-pointer bg-transparent"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 text-[11px] font-medium text-muted-foreground">
                    <span>Accent</span>
                    <input
                      type="color"
                      value={activeSlide.accentColor}
                      onChange={(e) =>
                        updateCurrentSlide((s) => ({ ...s, accentColor: e.target.value }))
                      }
                      className="w-full h-8 rounded-md border border-border cursor-pointer bg-transparent"
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* PANEL 6: USERNAME HANDLE & BRAND IDENTITY */}
          {activeTool === "handle" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-sm font-bold text-foreground">Handle & Brand</h2>
                <p className="text-xs text-muted-foreground mt-1">
                  Customize your creator handle, display name, avatar, and footer visibility.
                </p>
              </div>

              <div className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
                    Display Name
                  </label>
                  <input
                    type="text"
                    value={deck.author.name}
                    onChange={(e) =>
                      onChangeDeck((prev) => ({
                        ...prev,
                        author: { ...prev.author, name: e.target.value },
                      }))
                    }
                    placeholder="Alex Morgan"
                    className="w-full h-9 px-3 rounded-lg bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-[#5A54F9]/35"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
                    Username Handle
                  </label>
                  <input
                    ref={handleInputRef}
                    type="text"
                    value={deck.author.handle}
                    onChange={(e) =>
                      onChangeDeck((prev) => ({
                        ...prev,
                        author: { ...prev.author, handle: e.target.value },
                      }))
                    }
                    placeholder="@alexmorgan"
                    className="w-full h-9 px-3 rounded-lg bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-[#5A54F9]/35"
                  />
                </div>

                <input
                  ref={avatarPhotoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => avatarPhotoInputRef.current?.click()}
                    className="flex-1 py-2 px-3 rounded-lg border border-border bg-background hover:bg-muted text-xs font-semibold transition-colors"
                  >
                    {deck.author.avatarUrl ? "Change Avatar" : "Upload Avatar"}
                  </button>
                  {deck.author.avatarUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        onChangeDeck((prev) => ({
                          ...prev,
                          author: { ...prev.author, avatarUrl: undefined },
                        }))
                      }
                      className="py-2 px-3 rounded-lg border border-border text-xs font-semibold text-rose-500 hover:bg-rose-500/10"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <div className="pt-5 border-t border-border/60 space-y-2.5 text-xs">
                <label className="flex items-center justify-between cursor-pointer py-0.5">
                  <span className="font-medium text-foreground">Show @handle on slides</span>
                  <input
                    type="checkbox"
                    checked={deck.author.showHandle}
                    onChange={(e) =>
                      onChangeDeck((prev) => ({
                        ...prev,
                        author: { ...prev.author, showHandle: e.target.checked },
                      }))
                    }
                    className="accent-[#5A54F9] w-4 h-4"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer py-0.5">
                  <span className="font-medium text-foreground">Show profile avatar</span>
                  <input
                    type="checkbox"
                    checked={deck.author.showAvatar}
                    onChange={(e) =>
                      onChangeDeck((prev) => ({
                        ...prev,
                        author: { ...prev.author, showAvatar: e.target.checked },
                      }))
                    }
                    className="accent-[#5A54F9] w-4 h-4"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer py-0.5">
                  <span className="font-medium text-foreground">
                    Show slide numbers (01 / 05)
                  </span>
                  <input
                    type="checkbox"
                    checked={deck.showSlideNumbers}
                    onChange={(e) =>
                      onChangeDeck((prev) => ({
                        ...prev,
                        showSlideNumbers: e.target.checked,
                      }))
                    }
                    className="accent-[#5A54F9] w-4 h-4"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer py-0.5">
                  <span className="font-medium text-foreground">Show swipe indicator</span>
                  <input
                    type="checkbox"
                    checked={deck.showSwipeHint}
                    onChange={(e) =>
                      onChangeDeck((prev) => ({
                        ...prev,
                        showSwipeHint: e.target.checked,
                      }))
                    }
                    className="accent-[#5A54F9] w-4 h-4"
                  />
                </label>
              </div>
            </div>
          )}

          {/* PANEL 7: QUICK-INSERT SLIDE LAYOUTS */}
          {activeTool === "templates" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-sm font-bold text-foreground">Layouts</h2>
                <p className="text-xs text-muted-foreground mt-1">
                  Change the active slide structure or insert new structured slides.
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Active Slide Layout
                </div>
                <div className="grid grid-cols-5 gap-1 p-1 rounded-xl bg-muted/60 border border-border/50">
                  {(
                    [
                      { id: "cover", label: "Cover" },
                      { id: "content", label: "Text" },
                      { id: "split-photo", label: "Photo" },
                      { id: "quote", label: "Quote" },
                      { id: "cta", label: "CTA" },
                    ] as { id: SlideLayout; label: string }[]
                  ).map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() =>
                        updateCurrentSlide((s) => ({
                          ...s,
                          layout: l.id,
                          imagePlacement: l.id === "split-photo" ? "card" : s.imagePlacement,
                        }))
                      }
                      className={`py-1.5 rounded-lg text-[11px] font-semibold transition-all ${
                        activeSlide.layout === l.id
                          ? "bg-background text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-5 border-t border-border/60 space-y-2.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Quick-Insert Slide
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { layout: "cover", label: "+ Hook Cover" },
                      { layout: "content", label: "+ Content Point" },
                      { layout: "split-photo", label: "+ Photo Card" },
                      { layout: "quote", label: "+ Quote Card" },
                      { layout: "cta", label: "+ Closing CTA" },
                    ] as { layout: SlideLayout; label: string }[]
                  ).map((item) => (
                    <button
                      key={item.layout}
                      type="button"
                      onClick={() => handleAddSlide(item.layout)}
                      className="py-2.5 px-3 rounded-lg border border-border bg-background hover:bg-muted text-xs font-semibold text-left transition-colors"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* PANEL 8: STARTER STYLES */}
          {activeTool === "styles" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-sm font-bold text-foreground">Starter Styles</h2>
                <p className="text-xs text-muted-foreground mt-1">
                  Apply any editorial theme, font pairing, and layout aesthetic to your deck.
                </p>
              </div>

              <div className="space-y-2.5">
                {STARTER_TEMPLATES.map((tpl) => {
                  const first = tpl.deck.slides[0];
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => {
                        onChangeDeck((prev) => ({
                          ...prev,
                          headingFont: tpl.deck.headingFont,
                          bodyFont: tpl.deck.bodyFont,
                          fontScale: tpl.deck.fontScale,
                          slides: prev.slides.map((s) => ({
                            ...s,
                            templateStyle: first.templateStyle || "standard",
                            backgroundColor: first.backgroundColor,
                            backgroundGradientTo: first.backgroundGradientTo,
                            textColor: first.textColor,
                            accentColor: first.accentColor,
                          })),
                        }));
                        toast.success(`Applied ${tpl.name} style`);
                      }}
                      className="w-full p-2.5 rounded-xl border border-border bg-background hover:border-[#5A54F9] flex items-center gap-3 text-left transition-colors"
                    >
                      <div
                        className="w-9 h-11 rounded-md shrink-0 border border-white/15"
                        style={{
                          background: first.backgroundGradientTo
                            ? `linear-gradient(135deg, ${first.backgroundColor}, ${first.backgroundGradientTo})`
                            : first.backgroundColor,
                        }}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{tpl.name}</div>
                        <div className="text-[11px] text-muted-foreground truncate">
                          {tpl.deck.headingFont} · {tpl.category}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* PANEL 7: AI WRITER */}
          {activeTool === "ai" && (
            <div className="space-y-5">
              <div>
                <h2 className="text-sm font-bold text-foreground">AI Carousel Writer</h2>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  Turn a rough topic or URL into 5 crisp slides while keeping your handle and colors.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
                  Topic, Outline, or URL
                </label>
                <textarea
                  rows={4}
                  value={aiTopic}
                  onChange={(e) => setAiTopic(e.target.value)}
                  placeholder="e.g. 5 onboarding mistakes that hurt B2B SaaS trial conversion..."
                  className="w-full px-3 py-2.5 rounded-lg bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-[#5A54F9]/35 resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
                  Voice / Persona (Optional)
                </label>
                <input
                  type="text"
                  value={aiPersona}
                  onChange={(e) => setAiPersona(e.target.value)}
                  placeholder="e.g. Direct SaaS founder, practical B2B"
                  className="w-full h-9 px-3 rounded-lg bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-[#5A54F9]/35"
                />
              </div>

              <button
                type="button"
                onClick={handleGenerateWithAi}
                disabled={isGeneratingAi || !aiTopic.trim()}
                className="w-full h-10 rounded-lg bg-[#5A54F9] hover:bg-[#5A54F9]/90 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                {isGeneratingAi ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Generating Slides...</span>
                  </>
                ) : (
                  <>
                    <Wand2 className="w-4 h-4" />
                    <span>Generate Carousel Slides</span>
                  </>
                )}
              </button>
            </div>
          )}
        </section>

        {/* Zone 3: Center Canva Stage + Bottom Filmstrip */}
        <div className="flex-1 flex flex-col min-w-0 bg-muted/35">
          {/* Canva-Style Top Properties Strip Bar */}
          <div className="relative z-20 min-h-12 border-b border-border/80 bg-card px-3 md:px-4 py-1.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 text-xs shrink-0 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <div className="flex flex-wrap items-center gap-1.5">
              {/* Text Layer Target Toggle (Headline vs Body) */}
              <div
                className="inline-flex items-center rounded-lg bg-muted/70 p-0.5 border border-border/60"
                role="group"
                aria-label="Target text element"
              >
                <button
                  type="button"
                  onClick={() => setActiveTextTarget("title")}
                  className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all ${
                    activeTextTarget === "title"
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Headline
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTextTarget("body")}
                  className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all ${
                    activeTextTarget === "body"
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Body
                </button>
              </div>

              {/* Font Family Selector */}
              <select
                aria-label={activeTextTarget === "title" ? "Headline font" : "Body font"}
                value={activeTextTarget === "title" ? deck.headingFont : deck.bodyFont}
                onChange={(e) => {
                  const val = e.target.value as CarouselFontId;
                  onChangeDeck((prev) =>
                    activeTextTarget === "title"
                      ? { ...prev, headingFont: val }
                      : { ...prev, bodyFont: val }
                  );
                }}
                className="h-8 max-w-[148px] px-2 rounded-lg border border-border bg-background text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-[#5A54F9]/30"
              >
                {FONT_OPTIONS.map((font) => (
                  <option key={font.id} value={font.id}>
                    {font.label}
                  </option>
                ))}
              </select>

              {/* Font Size Stepper (- | size | +) */}
              <div className="inline-flex items-center h-8 rounded-lg border border-border bg-background overflow-hidden">
                <button
                  type="button"
                  aria-label="Decrease font size"
                  title="Decrease font size"
                  onClick={() => {
                    updateCurrentSlide((s) =>
                      activeTextTarget === "title"
                        ? { ...s, titleSize: Math.max(12, activeFontSize - 1) }
                        : { ...s, bodySize: Math.max(9, activeFontSize - 1) }
                    );
                  }}
                  className="w-7 h-full flex items-center justify-center hover:bg-muted text-foreground transition-colors border-r border-border"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span
                  className="min-w-[30px] px-1.5 text-center text-xs font-semibold tabular-nums text-foreground"
                  title={`${activeTextTarget === "title" ? "Headline" : "Body"} font size`}
                >
                  {activeFontSize}
                </span>
                <button
                  type="button"
                  aria-label="Increase font size"
                  title="Increase font size"
                  onClick={() => {
                    updateCurrentSlide((s) =>
                      activeTextTarget === "title"
                        ? { ...s, titleSize: Math.min(60, activeFontSize + 1) }
                        : { ...s, bodySize: Math.min(36, activeFontSize + 1) }
                    );
                  }}
                  className="w-7 h-full flex items-center justify-center hover:bg-muted text-foreground transition-colors border-l border-border"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="w-px h-5 bg-border mx-0.5 hidden sm:block" />

              {/* Color Swatches: Text, Background, Accent */}
              <div className="inline-flex items-center gap-1">
                <label
                  title="Text color"
                  className="relative w-8 h-8 rounded-lg border border-border bg-background hover:bg-muted flex flex-col items-center justify-center cursor-pointer transition-colors"
                >
                  <span className="text-[11px] font-bold leading-none text-foreground">A</span>
                  <span
                    className="w-4 h-1 rounded-full mt-0.5 border border-black/15"
                    style={{ backgroundColor: activeSlide.textColor }}
                  />
                  <input
                    type="color"
                    aria-label="Text color"
                    value={activeSlide.textColor}
                    onChange={(e) =>
                      updateCurrentSlide((s) => ({ ...s, textColor: e.target.value }))
                    }
                    className="sr-only"
                  />
                </label>

                <label
                  title="Slide background color"
                  className="relative w-8 h-8 rounded-lg border border-border bg-background hover:bg-muted flex items-center justify-center cursor-pointer transition-colors"
                >
                  <span
                    className="w-4 h-4 rounded-sm border border-black/20 shadow-inner"
                    style={{
                      background: activeSlide.backgroundGradientTo
                        ? `linear-gradient(135deg, ${activeSlide.backgroundColor}, ${activeSlide.backgroundGradientTo})`
                        : activeSlide.backgroundColor,
                    }}
                  />
                  <input
                    type="color"
                    aria-label="Slide background color"
                    value={activeSlide.backgroundColor}
                    onChange={(e) =>
                      updateCurrentSlide((s) => ({
                        ...s,
                        backgroundColor: e.target.value,
                        backgroundGradientTo: undefined,
                      }))
                    }
                    className="sr-only"
                  />
                </label>

                <label
                  title="Slide accent color"
                  className="relative w-8 h-8 rounded-lg border border-border bg-background hover:bg-muted flex items-center justify-center cursor-pointer transition-colors"
                >
                  <span
                    className="w-4 h-4 rounded-full border border-black/20"
                    style={{ backgroundColor: activeSlide.accentColor }}
                  />
                  <input
                    type="color"
                    aria-label="Slide accent color"
                    value={activeSlide.accentColor}
                    onChange={(e) =>
                      updateCurrentSlide((s) => ({ ...s, accentColor: e.target.value }))
                    }
                    className="sr-only"
                  />
                </label>
              </div>

              <div className="w-px h-5 bg-border mx-0.5 hidden sm:block" />

              {/* Text Style Formatting: Bold, Italic, Underline, Uppercase */}
              {(() => {
                const isBold =
                  activeTextTarget === "title"
                    ? activeSlide.titleBold ?? true
                    : activeSlide.bodyBold ?? false;
                const isItalic =
                  activeTextTarget === "title"
                    ? activeSlide.titleItalic ?? false
                    : activeSlide.bodyItalic ?? false;
                const isUnderline =
                  activeTextTarget === "title"
                    ? activeSlide.titleUnderline ?? false
                    : activeSlide.bodyUnderline ?? false;
                const isUppercase =
                  activeTextTarget === "title"
                    ? activeSlide.titleUppercase ?? false
                    : activeSlide.bodyUppercase ?? false;

                return (
                  <div className="inline-flex items-center gap-0.5">
                    <button
                      type="button"
                      aria-label="Toggle bold"
                      title="Bold"
                      onClick={() =>
                        updateCurrentSlide((s) =>
                          activeTextTarget === "title"
                            ? { ...s, titleBold: !(s.titleBold ?? true) }
                            : { ...s, bodyBold: !(s.bodyBold ?? false) }
                        )
                      }
                      className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                        isBold
                          ? "bg-[#5A54F9]/15 text-[#5A54F9] ring-1 ring-[#5A54F9]/30"
                          : "hover:bg-muted text-foreground"
                      }`}
                    >
                      <Bold className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Toggle italic"
                      title="Italic"
                      onClick={() =>
                        updateCurrentSlide((s) =>
                          activeTextTarget === "title"
                            ? { ...s, titleItalic: !(s.titleItalic ?? false) }
                            : { ...s, bodyItalic: !(s.bodyItalic ?? false) }
                        )
                      }
                      className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                        isItalic
                          ? "bg-[#5A54F9]/15 text-[#5A54F9] ring-1 ring-[#5A54F9]/30"
                          : "hover:bg-muted text-foreground"
                      }`}
                    >
                      <Italic className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Toggle underline"
                      title="Underline"
                      onClick={() =>
                        updateCurrentSlide((s) =>
                          activeTextTarget === "title"
                            ? { ...s, titleUnderline: !(s.titleUnderline ?? false) }
                            : { ...s, bodyUnderline: !(s.bodyUnderline ?? false) }
                        )
                      }
                      className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                        isUnderline
                          ? "bg-[#5A54F9]/15 text-[#5A54F9] ring-1 ring-[#5A54F9]/30"
                          : "hover:bg-muted text-foreground"
                      }`}
                    >
                      <Underline className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Toggle uppercase"
                      title="Uppercase"
                      onClick={() =>
                        updateCurrentSlide((s) =>
                          activeTextTarget === "title"
                            ? { ...s, titleUppercase: !(s.titleUppercase ?? false) }
                            : { ...s, bodyUppercase: !(s.bodyUppercase ?? false) }
                        )
                      }
                      className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                        isUppercase
                          ? "bg-[#5A54F9]/15 text-[#5A54F9] ring-1 ring-[#5A54F9]/30"
                          : "hover:bg-muted text-foreground"
                      }`}
                    >
                      <CaseSensitive className="w-4 h-4" />
                    </button>
                  </div>
                );
              })()}

              <div className="w-px h-5 bg-border mx-0.5 hidden sm:block" />

              {/* Alignment: Left, Center, Right */}
              <div className="inline-flex items-center gap-0.5">
                <button
                  type="button"
                  aria-label="Align left"
                  title="Align left"
                  onClick={() => updateCurrentSlide((s) => ({ ...s, textAlign: "left" }))}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                    activeSlide.textAlign === "left"
                      ? "bg-[#5A54F9]/15 text-[#5A54F9] ring-1 ring-[#5A54F9]/30"
                      : "hover:bg-muted text-foreground"
                  }`}
                >
                  <AlignLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Align center"
                  title="Align center"
                  onClick={() => updateCurrentSlide((s) => ({ ...s, textAlign: "center" }))}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                    activeSlide.textAlign === "center"
                      ? "bg-[#5A54F9]/15 text-[#5A54F9] ring-1 ring-[#5A54F9]/30"
                      : "hover:bg-muted text-foreground"
                  }`}
                >
                  <AlignCenter className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Align right"
                  title="Align right"
                  onClick={() => updateCurrentSlide((s) => ({ ...s, textAlign: "right" }))}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                    activeSlide.textAlign === "right"
                      ? "bg-[#5A54F9]/15 text-[#5A54F9] ring-1 ring-[#5A54F9]/30"
                      : "hover:bg-muted text-foreground"
                  }`}
                >
                  <AlignRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="w-px h-5 bg-border mx-0.5 hidden sm:block" />

              {/* List Formatting + Indentation */}
              <div className="inline-flex items-center gap-0.5">
                <button
                  type="button"
                  aria-label="Bulleted list"
                  title="Bulleted list"
                  onClick={() =>
                    updateCurrentSlide((s) => ({
                      ...s,
                      listStyle: s.listStyle === "bullet" ? "none" : "bullet",
                    }))
                  }
                  className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                    activeSlide.listStyle === "bullet"
                      ? "bg-[#5A54F9]/15 text-[#5A54F9] ring-1 ring-[#5A54F9]/30"
                      : "hover:bg-muted text-foreground"
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Numbered list"
                  title="Numbered list"
                  onClick={() =>
                    updateCurrentSlide((s) => ({
                      ...s,
                      listStyle: s.listStyle === "number" ? "none" : "number",
                    }))
                  }
                  className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                    activeSlide.listStyle === "number"
                      ? "bg-[#5A54F9]/15 text-[#5A54F9] ring-1 ring-[#5A54F9]/30"
                      : "hover:bg-muted text-foreground"
                  }`}
                >
                  <ListOrdered className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Decrease indent"
                  title="Decrease indent"
                  disabled={(activeSlide.textIndent ?? 0) <= 0}
                  onClick={() =>
                    updateCurrentSlide((s) => ({
                      ...s,
                      textIndent: Math.max(0, (s.textIndent ?? 0) - 12),
                    }))
                  }
                  className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-muted text-foreground disabled:opacity-35 transition-colors"
                >
                  <IndentDecrease className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Increase indent"
                  title="Increase indent"
                  disabled={(activeSlide.textIndent ?? 0) >= 48}
                  onClick={() =>
                    updateCurrentSlide((s) => ({
                      ...s,
                      textIndent: Math.min(48, (s.textIndent ?? 0) + 12),
                    }))
                  }
                  className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-muted text-foreground disabled:opacity-35 transition-colors"
                >
                  <IndentIncrease className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="w-px h-5 bg-border mx-0.5 hidden sm:block" />

              {/* Spacing Popover Trigger & Dropdown */}
              <div className="relative" ref={spacingPopoverRef}>
                <button
                  type="button"
                  onClick={() => setSpacingMenuOpen((v) => !v)}
                  title="Line spacing, letter spacing & indentation"
                  className={`h-8 px-2.5 rounded-lg border flex items-center gap-1.5 text-xs font-medium transition-colors ${
                    spacingMenuOpen ||
                    activeSlide.lineHeight !== undefined ||
                    (activeSlide.letterSpacing ?? 0) !== 0 ||
                    (activeSlide.textIndent ?? 0) > 0
                      ? "bg-[#5A54F9]/12 border-[#5A54F9]/35 text-[#5A54F9]"
                      : "border-border bg-background hover:bg-muted text-foreground"
                  }`}
                >
                  <MoveVertical className="w-3.5 h-3.5" />
                  <span>Spacing</span>
                </button>

                {spacingMenuOpen && (
                  <div className="absolute left-0 top-full mt-2 w-64 rounded-xl border border-border bg-card shadow-xl p-3.5 space-y-3.5 z-50">
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-semibold text-foreground mb-1">
                        <span>Letter spacing</span>
                        <span className="tabular-nums text-muted-foreground">
                          {activeSlide.letterSpacing ?? 0}px
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-1}
                        max={8}
                        step={0.5}
                        value={activeSlide.letterSpacing ?? 0}
                        onChange={(e) =>
                          updateCurrentSlide((s) => ({
                            ...s,
                            letterSpacing: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-[#5A54F9]"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-[11px] font-semibold text-foreground mb-1">
                        <span>Line spacing</span>
                        <span className="tabular-nums text-muted-foreground">
                          {(activeSlide.lineHeight ?? 1.45).toFixed(2)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={2}
                        step={0.05}
                        value={activeSlide.lineHeight ?? 1.45}
                        onChange={(e) =>
                          updateCurrentSlide((s) => ({
                            ...s,
                            lineHeight: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-[#5A54F9]"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-[11px] font-semibold text-foreground mb-1">
                        <span>Indentation</span>
                        <span className="tabular-nums text-muted-foreground">
                          {activeSlide.textIndent ?? 0}px
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={48}
                        step={2}
                        value={activeSlide.textIndent ?? 0}
                        onChange={(e) =>
                          updateCurrentSlide((s) => ({
                            ...s,
                            textIndent: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-[#5A54F9]"
                      />
                    </div>

                    <div className="pt-1 border-t border-border flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          updateCurrentSlide((s) => ({
                            ...s,
                            letterSpacing: undefined,
                            lineHeight: undefined,
                            textIndent: undefined,
                          }))
                        }
                        className="text-[11px] font-semibold text-muted-foreground hover:text-foreground transition-colors"
                      >
                        Reset spacing
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Stage Zoom Switcher */}
            <div className="flex items-center gap-1 ml-auto shrink-0">
              {(["compact", "fit", "large"] as const).map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => setStageZoom(z)}
                  className={`px-2 py-1 rounded text-[11px] font-semibold capitalize transition-colors ${
                    stageZoom === z
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {z}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Slide Stage */}
          <div
            className="flex-1 relative flex items-center justify-center p-4 md:p-6 overflow-auto"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                (document.activeElement as HTMLElement | null)?.blur?.();
              }
            }}
          >
            <button
              type="button"
              onClick={() => handleSelectSlide(Math.max(0, safeSlideIndex - 1))}
              disabled={safeSlideIndex === 0}
              aria-label="Previous slide"
              className="hidden sm:flex w-10 h-10 rounded-full bg-card border border-border shadow-sm items-center justify-center hover:bg-muted disabled:opacity-35 transition-colors shrink-0 mr-4"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <div className="rounded-xl shadow-2xl ring-1 ring-black/10 overflow-hidden bg-card">
              <SlideCanvasCard
                deck={deck}
                slide={activeSlide}
                slideIndex={safeSlideIndex}
                widthPx={stageCardWidth}
                interactive
                activeTextTarget={activeTextTarget}
                selectedEmojiId={selectedEmojiId}
                onFocusElement={handleCanvasElementFocus}
                onSelectEmoji={setSelectedEmojiId}
                onUpdateEmoji={handleUpdateEmoji}
                onRemoveEmoji={handleRemoveEmoji}
              />
            </div>

            <button
              type="button"
              onClick={() =>
                handleSelectSlide(Math.min(deck.slides.length - 1, safeSlideIndex + 1))
              }
              disabled={safeSlideIndex === deck.slides.length - 1}
              aria-label="Next slide"
              className="hidden sm:flex w-10 h-10 rounded-full bg-card border border-border shadow-sm items-center justify-center hover:bg-muted disabled:opacity-35 transition-colors shrink-0 ml-4"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* Bottom Canva Filmstrip + Slide Controls */}
          <div className="border-t border-border bg-card px-4 py-3 shrink-0">
            <div className="flex items-center justify-between gap-2 mb-2.5 flex-wrap">
              <div className="flex items-center gap-3">
                <div className="text-xs font-semibold text-foreground tabular-nums">
                  Slide {safeSlideIndex + 1} of {deck.slides.length}
                </div>
                <span className="hidden xl:inline text-[11px] text-muted-foreground">
                  Shortcuts: ←/→ Switch · Ctrl+C/V Copy/Paste · Ctrl+D Duplicate · Del / Backspace
                </span>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => handleMoveSlide(-1)}
                  disabled={safeSlideIndex === 0}
                  className="px-2.5 py-1 rounded-md border border-border text-xs font-medium hover:bg-muted disabled:opacity-40 whitespace-nowrap"
                >
                  Move Left
                </button>
                <button
                  type="button"
                  onClick={() => handleMoveSlide(1)}
                  disabled={safeSlideIndex === deck.slides.length - 1}
                  className="px-2.5 py-1 rounded-md border border-border text-xs font-medium hover:bg-muted disabled:opacity-40 whitespace-nowrap"
                >
                  Move Right
                </button>
                <button
                  type="button"
                  onClick={handleDuplicateSlide}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-border text-xs font-medium hover:bg-muted whitespace-nowrap"
                  title="Duplicate slide (Ctrl+D)"
                >
                  <Copy className="w-3 h-3" /> Duplicate
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteSlide(safeSlideIndex)}
                  disabled={deck.slides.length <= 1}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-border text-xs font-medium text-rose-500 hover:bg-rose-500/10 disabled:opacity-40 whitespace-nowrap"
                  title="Delete selected slide (Delete)"
                >
                  <Trash2 className="w-3 h-3" /> Delete
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              {deck.slides.map((slide, idx) => (
                <button
                  key={slide.id}
                  ref={(el) => {
                    filmstripButtonRefs.current[idx] = el;
                  }}
                  type="button"
                  onClick={() => handleSelectSlide(idx)}
                  className={`relative rounded-lg overflow-hidden shrink-0 transition-all border-2 ${
                    idx === safeSlideIndex
                      ? "border-[#5A54F9] ring-2 ring-[#5A54F9]/25"
                      : "border-border/70 opacity-80 hover:opacity-100"
                  }`}
                >
                  <SlideCanvasCard
                    deck={deck}
                    slide={slide}
                    slideIndex={idx}
                    widthPx={78}
                  />
                  <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/70 text-[10px] font-bold text-white tabular-nums">
                    {idx + 1}
                  </span>
                </button>
              ))}

              <button
                type="button"
                onClick={() => handleAddSlide("content")}
                className="w-[78px] shrink-0 rounded-lg border-2 border-dashed border-border hover:border-[#5A54F9] hover:bg-[#5A54F9]/5 flex flex-col items-center justify-center gap-1 text-muted-foreground hover:text-[#5A54F9] transition-colors"
                style={{ height: deck.aspect === "4:5" ? "98px" : "78px" }}
              >
                <Plus className="w-5 h-5" />
                <span className="text-[10px] font-semibold">Add Slide</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
