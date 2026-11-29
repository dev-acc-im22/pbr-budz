import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  Copy,
  FolderOpen,
  Layout,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useAuth } from "@/contexts/AuthContext";
import { generateCarouselContent } from "@/services/geminiService";
import { GuidedScheduleModal } from "@/components/scheduling/GuidedScheduleModal";
import { CarouselStudioEditor } from "@/components/carousel/CarouselStudioEditor";
import { SlideCanvasCard } from "@/components/carousel/SlideCanvasCard";
import {
  COLOR_PALETTES,
  CarouselDeck,
  CarouselSlide,
  CarouselTemplate,
  STARTER_TEMPLATES,
  createBlankDeck,
  createDeckId,
  createEmojiItemId,
  createSlideId,
  deleteSavedDeck,
  loadSavedDecks,
  upsertSavedDeck,
} from "@/components/carousel/carouselTypes";

type TemplateCategoryFilter = "All" | CarouselTemplate["category"];

const TEMPLATE_CATEGORIES: TemplateCategoryFilter[] = [
  "All",
  "Metrics",
  "Editorial",
  "Technical",
  "Operations",
  "Brand",
  "Copywriting",
];

const CarouselMaker: React.FC = () => {
  const { user } = useAuth();
  const [viewMode, setViewMode] = useState<"hub" | "studio">("hub");
  const [activeDeck, setActiveDeck] = useState<CarouselDeck | null>(null);
  const [savedDecks, setSavedDecks] = useState<CarouselDeck[]>(() => loadSavedDecks());
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Quick AI start on Hub
  const [quickTopic, setQuickTopic] = useState("");
  const [isGeneratingStarter, setIsGeneratingStarter] = useState(false);

  // Guided Scheduling Modal state
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<TemplateCategoryFilter>("All");

  const defaultAuthorName = user?.name || "Alex Morgan";
  const defaultAuthorHandle = `@${(user?.name || "alexmorgan")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "") || "creator"}`;

  useEffect(() => {
    setSavedDecks(loadSavedDecks());
  }, []);

  const openDeckInStudio = (deck: CarouselDeck, unsaved = false) => {
    setActiveDeck(deck);
    setHasUnsavedChanges(unsaved);
    setViewMode("studio");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCreateNewCarousel = () => {
    const freshDeck = createBlankDeck(defaultAuthorName, defaultAuthorHandle);
    openDeckInStudio(freshDeck, true);
  };

  const handleUseTemplate = (template: CarouselTemplate) => {
    const clonedDeck: CarouselDeck = {
      ...template.deck,
      id: createDeckId(),
      updatedAt: new Date().toISOString(),
      author: {
        ...template.deck.author,
        name: user?.name || template.deck.author.name,
        handle: user?.name ? defaultAuthorHandle : template.deck.author.handle,
      },
      slides: template.deck.slides.map((s) => ({
        ...s,
        id: createSlideId(),
        overlay: { ...s.overlay },
        emojis: s.emojis
          ? s.emojis.map((em) => ({ ...em, id: createEmojiItemId() }))
          : [],
        bullets: s.bullets ? [...s.bullets] : undefined,
      })),
    };
    openDeckInStudio(clonedDeck, true);
  };

  const handleQuickGenerateAndOpen = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTopic = quickTopic.trim();
    if (!cleanTopic) {
      toast.error("Enter a topic to generate a carousel.");
      return;
    }

    setIsGeneratingStarter(true);
    try {
      const result = await generateCarouselContent(cleanTopic);
      const rawSlides = Array.isArray(result?.slides) ? result.slides : [];
      const palette = COLOR_PALETTES[0];

      const slides: CarouselSlide[] =
        rawSlides.length > 0
          ? rawSlides.map((item: { title?: string; content?: string }, idx: number) => {
              const isFirst = idx === 0;
              const isLast = idx === rawSlides.length - 1;
              return {
                id: createSlideId(),
                layout: isFirst ? "cover" : isLast ? "cta" : "content",
                eyebrow: isFirst
                  ? "CAROUSEL GUIDE"
                  : isLast
                  ? "WRAP UP"
                  : `POINT ${String(idx).padStart(2, "0")}`,
                title: String(item.title || `Slide ${idx + 1}`),
                body: String(item.content || ""),
                emojiBadge: "",
                emojis: isFirst
                  ? [{ id: createEmojiItemId(), emoji: "🚀", x: 80, y: 22, size: 44 }]
                  : [],
                backgroundColor: palette.backgroundColor,
                backgroundGradientTo: palette.backgroundGradientTo,
                textColor: palette.textColor,
                accentColor: palette.accentColor,
                imagePlacement: "card",
                overlay: {
                  enabled: false,
                  style: "gradient-bottom",
                  color: palette.overlayColor,
                  opacity: 55,
                },
                textAlign: isLast ? "center" : "left",
                showAuthor: true,
              };
            })
          : createBlankDeck(defaultAuthorName, defaultAuthorHandle).slides;

      const generatedDeck: CarouselDeck = {
        id: createDeckId(),
        title: cleanTopic.slice(0, 64),
        aspect: "4:5",
        headingFont: "Montserrat",
        bodyFont: "Plus Jakarta Sans",
        fontScale: "standard",
        showSlideNumbers: true,
        showSwipeHint: true,
        author: {
          name: defaultAuthorName,
          handle: defaultAuthorHandle,
          showHandle: true,
          showAvatar: true,
        },
        slides,
        updatedAt: new Date().toISOString(),
      };

      setQuickTopic("");
      openDeckInStudio(generatedDeck, true);
      toast.success(`Created ${slides.length} slides — customize them in Studio`);
    } catch (err) {
      console.error("Failed to generate carousel:", err);
      toast.error("Could not generate slides right now.");
    } finally {
      setIsGeneratingStarter(false);
    }
  };

  const handleSaveCurrentDeck = () => {
    if (!activeDeck) return;
    const updated = upsertSavedDeck(activeDeck);
    setSavedDecks(updated);
    setHasUnsavedChanges(false);
    toast.success(`Saved "${activeDeck.title || "Untitled Carousel"}"`);
  };

  const handleDuplicateSavedDeck = (deck: CarouselDeck) => {
    const duplicate: CarouselDeck = {
      ...deck,
      id: createDeckId(),
      title: `${deck.title} (Copy)`,
      updatedAt: new Date().toISOString(),
      slides: deck.slides.map((s) => ({
        ...s,
        id: createSlideId(),
        overlay: { ...s.overlay },
        emojis: s.emojis
          ? s.emojis.map((em) => ({ ...em, id: createEmojiItemId() }))
          : [],
        bullets: s.bullets ? [...s.bullets] : undefined,
      })),
    };
    const updated = upsertSavedDeck(duplicate);
    setSavedDecks(updated);
    toast.success("Carousel duplicated");
  };

  const handleDeleteSavedDeck = (deckId: string) => {
    const updated = deleteSavedDeck(deckId);
    setSavedDecks(updated);
    toast.success("Carousel deleted");
  };

  const handleBackToHub = () => {
    if (activeDeck && hasUnsavedChanges) {
      const updated = upsertSavedDeck(activeDeck);
      setSavedDecks(updated);
      setHasUnsavedChanges(false);
      toast.success("Auto-saved your carousel before returning");
    }
    setViewMode("hub");
  };

  const scheduleContentPreview = activeDeck
    ? [
        `${activeDeck.title}`,
        "",
        ...activeDeck.slides.map(
          (s, idx) => `${idx + 1}. ${s.title}${s.body ? ` — ${s.body}` : ""}`
        ),
        activeDeck.author.handle ? `\nCreated by ${activeDeck.author.handle}` : "",
      ]
        .filter(Boolean)
        .join("\n")
    : "";

  // SCREEN 2: Dedicated Canva.com-Style Studio
  if (viewMode === "studio" && activeDeck) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Navbar />
        <div className="pt-[61px] flex-1 flex flex-col">
          <CarouselStudioEditor
            deck={activeDeck}
            onChangeDeck={(updater) => {
              setActiveDeck((prev) => (prev ? updater(prev) : prev));
              setHasUnsavedChanges(true);
            }}
            onSaveDeck={handleSaveCurrentDeck}
            onBackToHub={handleBackToHub}
            onScheduleDeck={() => setIsScheduleOpen(true)}
            hasUnsavedChanges={hasUnsavedChanges}
          />
        </div>

        <GuidedScheduleModal
          isOpen={isScheduleOpen}
          onClose={() => setIsScheduleOpen(false)}
          initialPlatform="linkedin"
          initialTitle={activeDeck.title}
          initialContent={scheduleContentPreview}
          initialStep={2}
        />
      </div>
    );
  }

  // SCREEN 1: Clean, Easy-to-Use Carousel Hub
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />

      <main className="flex-1 container mx-auto px-4 pt-24 pb-16 max-w-6xl space-y-12">
        {/* Clean Hero + Primary "Create New Carousel" CTA */}
        <section className="rounded-2xl border border-border bg-card p-6 md:p-8 flex flex-col gap-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#5A54F9]">
                <Layout className="w-4 h-4" />
                <span>Carousel Studio</span>
              </div>
              <h1 className="font-heading font-bold text-3xl md:text-4xl text-foreground tracking-tight">
                Create scroll-stopping carousels in minutes
              </h1>
              <p className="text-sm md:text-base text-muted-foreground">
                Start from a blank canvas, customize any starter template, upload photos with contrast overlays, choose fonts, add emojis & your @handle, and export multi-page PDFs.
              </p>
            </div>

            <button
              type="button"
              onClick={handleCreateNewCarousel}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#5A54F9] hover:bg-[#5A54F9]/90 text-white font-bold text-sm shadow-md shadow-[#5A54F9]/20 transition-all whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Create New Carousel</span>
            </button>
          </div>

          {/* Simple AI Quick-Start Bar */}
          <form
            onSubmit={handleQuickGenerateAndOpen}
            className="pt-5 border-t border-border flex flex-col sm:flex-row gap-3"
          >
            <div className="relative flex-1">
              <Sparkles className="w-4 h-4 text-[#5A54F9] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={quickTopic}
                onChange={(e) => setQuickTopic(e.target.value)}
                placeholder="Or enter a topic (e.g. '5 mistakes in B2B onboarding') to draft slides in Studio..."
                className="w-full h-11 pl-10 pr-4 rounded-xl bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-[#5A54F9]/40"
              />
            </div>
            <button
              type="submit"
              disabled={isGeneratingStarter || !quickTopic.trim()}
              className="h-11 px-5 rounded-xl border border-border bg-background hover:bg-muted font-semibold text-sm text-foreground inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {isGeneratingStarter ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Drafting Slides...</span>
                </>
              ) : (
                <>
                  <span>Draft with AI</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </section>

        {/* Starter Templates Grid */}
        <section className="space-y-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h2 className="font-heading font-bold text-xl text-foreground">
                Starter Templates
              </h2>
              <p className="text-sm text-muted-foreground">
                Choose a distinct layout style to customize directly in the Studio editor.
              </p>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {TEMPLATE_CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    selectedCategory === category
                      ? "bg-[#5A54F9] text-white"
                      : "bg-card border border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {STARTER_TEMPLATES.filter(
              (tpl) => selectedCategory === "All" || tpl.category === selectedCategory
            ).map((template) => (
              <div
                key={template.id}
                className="group rounded-xl border border-border bg-card overflow-hidden flex flex-col hover:border-[#5A54F9]/60 transition-colors"
              >
                <div
                  onClick={() => handleUseTemplate(template)}
                  className="bg-muted/40 p-4 flex items-center justify-center cursor-pointer relative"
                >
                  <div className="rounded-lg overflow-hidden shadow-md transition-transform duration-200 group-hover:scale-[1.02]">
                    <SlideCanvasCard
                      deck={{
                        ...template.deck,
                        id: template.id,
                        updatedAt: "",
                      }}
                      slide={template.deck.slides[0]}
                      slideIndex={0}
                      widthPx={205}
                    />
                  </div>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3 border-t border-border">
                  <div>
                    <div className="text-xs font-medium text-muted-foreground">
                      {template.category} · {template.deck.slides.length} slides · {template.deck.aspect}
                    </div>
                    <h3 className="font-bold text-sm text-foreground mt-1">
                      {template.name}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                      {template.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleUseTemplate(template)}
                    className="w-full py-2 rounded-lg bg-background border border-border hover:bg-[#5A54F9] hover:text-white hover:border-[#5A54F9] text-xs font-semibold transition-colors"
                  >
                    Customize Template
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Saved Carousels Section */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-heading font-bold text-xl text-foreground">
                Saved Designs
              </h2>
              <p className="text-sm text-muted-foreground">
                Re-open any saved carousel to keep editing or export an updated PDF.
              </p>
            </div>
            <span className="text-xs font-semibold text-muted-foreground tabular-nums">
              {savedDecks.length} {savedDecks.length === 1 ? "design" : "designs"}
            </span>
          </div>

          {savedDecks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-card/50 p-8 text-center space-y-3">
              <div className="w-10 h-10 rounded-full bg-muted mx-auto flex items-center justify-center text-muted-foreground">
                <FolderOpen className="w-5 h-5" />
              </div>
              <div className="text-sm font-semibold text-foreground">
                No saved carousels yet
              </div>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Click "Create New Carousel" above, customize your slides, and hit Save in the Studio to keep your designs here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {savedDecks.map((deck) => (
                <div
                  key={deck.id}
                  className="rounded-xl border border-border bg-card overflow-hidden flex flex-col hover:border-[#5A54F9]/50 transition-colors"
                >
                  <div
                    onClick={() => openDeckInStudio(deck, false)}
                    className="bg-muted/40 p-4 flex items-center justify-center cursor-pointer"
                  >
                    <div className="rounded-lg overflow-hidden shadow-md">
                      {deck.slides[0] && (
                        <SlideCanvasCard
                          deck={deck}
                          slide={deck.slides[0]}
                          slideIndex={0}
                          widthPx={195}
                        />
                      )}
                    </div>
                  </div>

                  <div className="p-4 border-t border-border flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <div className="text-xs text-muted-foreground tabular-nums">
                        {deck.slides.length} slides · {deck.aspect} ·{" "}
                        {new Date(deck.updatedAt).toLocaleDateString()}
                      </div>
                      <h3 className="font-bold text-sm text-foreground mt-1 truncate">
                        {deck.title || "Untitled Carousel"}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openDeckInStudio(deck, false)}
                        className="flex-1 py-1.5 px-3 rounded-lg bg-[#5A54F9] text-white text-xs font-semibold hover:bg-[#5A54F9]/90 transition-colors"
                      >
                        Open
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicateSavedDeck(deck)}
                        aria-label="Duplicate saved carousel"
                        className="p-1.5 rounded-lg border border-border hover:bg-muted transition-colors"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSavedDeck(deck.id)}
                        aria-label="Delete saved carousel"
                        className="p-1.5 rounded-lg border border-border text-rose-500 hover:bg-rose-500/10 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default CarouselMaker;
