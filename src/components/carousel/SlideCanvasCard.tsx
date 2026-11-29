import React from "react";
import { ArrowRight, Check, Maximize2, RotateCw, X } from "lucide-react";
import {
  CarouselDeck,
  CarouselSlide,
  SlideEmojiItem,
  getFontCssFamily,
  getSlideComputedSizes,
} from "./carouselTypes";

export type CanvasFocusTarget = "eyebrow" | "title" | "body" | "image" | "author";

interface SlideCanvasCardProps {
  deck: CarouselDeck;
  slide: CarouselSlide;
  slideIndex: number;
  widthPx: number;
  interactive?: boolean;
  activeTextTarget?: "title" | "body" | null;
  selectedEmojiId?: string | null;
  onFocusElement?: (target: CanvasFocusTarget) => void;
  onSelectEmoji?: (id: string | null) => void;
  onUpdateEmoji?: (id: string, patch: Partial<SlideEmojiItem>) => void;
  onRemoveEmoji?: (id: string) => void;
}

function hexToRgba(hex: string, alpha01: number): string {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.padEnd(6, "0").slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha01))})`;
}

// Base coordinate space matches 1080px export scaled down by 2.5x -> 432px wide
const BASE_WIDTH = 432;

export const SlideCanvasCard: React.FC<SlideCanvasCardProps> = ({
  deck,
  slide,
  slideIndex,
  widthPx,
  interactive = false,
  activeTextTarget = null,
  selectedEmojiId = null,
  onFocusElement,
  onSelectEmoji,
  onUpdateEmoji,
  onRemoveEmoji,
}) => {
  const baseHeight = deck.aspect === "4:5" ? 540 : 432;
  const scale = widthPx / BASE_WIDTH;
  const scaledHeight = Math.round(baseHeight * scale);
  const templateStyle = slide.templateStyle || "standard";

  const headingFamily = getFontCssFamily(deck.headingFont);
  const bodyFamily = getFontCssFamily(deck.bodyFont);

  const fontMultiplier =
    deck.fontScale === "compact" ? 0.86 : deck.fontScale === "bold" ? 1.12 : 1;

  const { titleSize: titleFontSize, bodySize: bodyFontSize } = getSlideComputedSizes(deck, slide);
  const titleLineHeight = slide.lineHeight ? Math.max(0.95, slide.lineHeight - 0.15) : 1.14;
  const bodyLineHeight = slide.lineHeight ?? 1.45;
  const letterSpacingPx = slide.letterSpacing ?? 0;
  const indentPx = slide.textIndent ?? 0;
  const isTitleBold = slide.titleBold ?? true;
  const isBodyBold = slide.bodyBold ?? false;

  const backgroundStyle = slide.backgroundGradientTo
    ? `linear-gradient(135deg, ${slide.backgroundColor} 0%, ${slide.backgroundGradientTo} 100%)`
    : slide.backgroundColor;

  const renderOverlayBackground = () => {
    if (!slide.overlay.enabled || slide.overlay.style === "none" || slide.overlay.style === "card") {
      return null;
    }
    const alpha = slide.overlay.opacity / 100;
    let bg = hexToRgba(slide.overlay.color, alpha);
    if (slide.overlay.style === "gradient-bottom") {
      bg = `linear-gradient(180deg, ${hexToRgba(slide.overlay.color, Math.max(0.05, alpha * 0.18))} 15%, ${hexToRgba(slide.overlay.color, alpha * 0.72)} 55%, ${hexToRgba(slide.overlay.color, Math.min(0.95, alpha * 1.05))} 100%)`;
    } else if (slide.overlay.style === "gradient-top") {
      bg = `linear-gradient(180deg, ${hexToRgba(slide.overlay.color, Math.min(0.95, alpha * 1.05))} 0%, ${hexToRgba(slide.overlay.color, alpha * 0.65)} 50%, ${hexToRgba(slide.overlay.color, Math.max(0.05, alpha * 0.15))} 85%)`;
    }
    return <div className="absolute inset-0 pointer-events-none" style={{ background: bg }} />;
  };

  const handleStartEmojiDrag = (e: React.PointerEvent, item: SlideEmojiItem) => {
    if (!interactive) return;
    e.stopPropagation();
    e.preventDefault();
    onSelectEmoji?.(item.id);

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const origX = item.x;
    const origY = item.y;

    const handleMove = (moveEvt: PointerEvent) => {
      const dxBase = (moveEvt.clientX - startClientX) / scale;
      const dyBase = (moveEvt.clientY - startClientY) / scale;
      const nextX = Math.max(6, Math.min(94, Math.round((origX + (dxBase / BASE_WIDTH) * 100) * 10) / 10));
      const nextY = Math.max(6, Math.min(94, Math.round((origY + (dyBase / baseHeight) * 100) * 10) / 10));
      onUpdateEmoji?.(item.id, { x: nextX, y: nextY });
    };

    const handleUp = () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
  };

  const handleStartEmojiResize = (e: React.PointerEvent, item: SlideEmojiItem) => {
    if (!interactive) return;
    e.stopPropagation();
    e.preventDefault();
    onSelectEmoji?.(item.id);

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const origSize = item.size;

    const handleMove = (moveEvt: PointerEvent) => {
      const dxBase = (moveEvt.clientX - startClientX) / scale;
      const dyBase = (moveEvt.clientY - startClientY) / scale;
      const deltaSize = dxBase + dyBase;
      const nextSize = Math.round(Math.max(20, Math.min(130, origSize + deltaSize)));
      onUpdateEmoji?.(item.id, { size: nextSize });
    };

    const handleUp = () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
  };

  const handleStartEmojiRotate = (e: React.PointerEvent, item: SlideEmojiItem) => {
    if (!interactive) return;
    e.stopPropagation();
    e.preventDefault();
    onSelectEmoji?.(item.id);

    const parentRect = (e.currentTarget.parentElement as HTMLElement | null)?.getBoundingClientRect();
    if (!parentRect) return;

    const cx = parentRect.left + parentRect.width / 2;
    const cy = parentRect.top + parentRect.height / 2;
    const startAngle = (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI;
    const origRotation = item.rotation ?? 0;

    const handleMove = (moveEvt: PointerEvent) => {
      const currentAngle = (Math.atan2(moveEvt.clientY - cy, moveEvt.clientX - cx) * 180) / Math.PI;
      let nextRotation = Math.round(origRotation + (currentAngle - startAngle));
      while (nextRotation > 180) nextRotation -= 360;
      while (nextRotation < -180) nextRotation += 360;
      onUpdateEmoji?.(item.id, { rotation: nextRotation });
    };

    const handleUp = () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
  };

  const normalizedHandle = deck.author.handle.trim()
    ? deck.author.handle.startsWith("@")
      ? deck.author.handle.trim()
      : `@${deck.author.handle.trim()}`
    : "";

  const initials = (deck.author.name || "A")
    .split(" ")
    .filter(Boolean)
    .map((part) => part.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const cardOverlayActive = slide.overlay.enabled && slide.overlay.style === "card";
  const emojisList = slide.emojis || [];

  return (
    <div
      className="relative overflow-hidden select-none shrink-0"
      style={{
        width: `${widthPx}px`,
        height: `${scaledHeight}px`,
      }}
      onClick={() => {
        if (interactive) onSelectEmoji?.(null);
      }}
    >
      <div
        className="origin-top-left relative flex flex-col justify-between overflow-hidden"
        style={{
          width: `${BASE_WIDTH}px`,
          height: `${baseHeight}px`,
          transform: `scale(${scale})`,
          background: backgroundStyle,
          color: slide.textColor,
          fontFamily: bodyFamily,
        }}
      >
        {/* Background Photo */}
        {slide.imageUrl && slide.imagePlacement === "background" && (
          <img
            src={slide.imageUrl}
            alt="Slide backdrop"
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          />
        )}

        {/* Full/Gradient Overlay Scrim */}
        {renderOverlayBackground()}

        {/* Template Architectural Accents */}
        {templateStyle === "swiss-editorial" ? (
          <div
            className="absolute top-0 left-0 right-0 h-[3px] z-10"
            style={{ backgroundColor: slide.accentColor }}
          />
        ) : templateStyle === "magazine-frame" ? (
          <div
            className="absolute inset-[14px] pointer-events-none border z-10"
            style={{ borderColor: hexToRgba(slide.accentColor, 0.45) }}
          />
        ) : templateStyle === "split-duo" ? (
          <div
            className="absolute top-0 left-0 right-0 h-[84px] pointer-events-none z-0"
            style={{ backgroundColor: hexToRgba(slide.accentColor, 0.2) }}
          />
        ) : templateStyle === "terminal-code" ? (
          <div
            className="absolute top-0 left-0 right-0 h-[3px] z-10"
            style={{ backgroundColor: slide.accentColor }}
          />
        ) : (
          <div
            className="absolute top-0 left-0 right-0 h-[6px] z-10"
            style={{ backgroundColor: slide.accentColor }}
          />
        )}

        {/* Slide Inner Frame */}
        <div className="relative z-10 flex-1 flex flex-col px-9 pt-8 pb-5 justify-between">
          {/* Top Header */}
          <div
            className={`flex items-center justify-between min-h-[20px] ${
              templateStyle === "swiss-editorial" || templateStyle === "terminal-code"
                ? "pb-2.5 border-b"
                : ""
            }`}
            style={
              templateStyle === "swiss-editorial" || templateStyle === "terminal-code"
                ? { borderColor: hexToRgba(slide.textColor, 0.16) }
                : undefined
            }
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {templateStyle === "terminal-code" && (
                <div className="flex items-center gap-1 shrink-0">
                  <span className="w-2 h-2 rounded-full bg-rose-500/85" />
                  <span className="w-2 h-2 rounded-full bg-amber-400/85" />
                  <span className="w-2 h-2 rounded-full bg-emerald-400/85" />
                </div>
              )}
              <div
                role={interactive ? "button" : undefined}
                tabIndex={interactive ? 0 : undefined}
                onClick={(e) => {
                  if (!interactive) return;
                  e.stopPropagation();
                  onSelectEmoji?.(null);
                  onFocusElement?.("eyebrow");
                }}
                onKeyDown={(e) => {
                  if (interactive && (e.key === "Enter" || e.key === " ")) {
                    e.preventDefault();
                    onFocusElement?.("eyebrow");
                  }
                }}
                className={`text-left text-[11px] font-bold uppercase tracking-[0.14em] truncate max-w-[230px] ${
                  interactive ? "hover:opacity-80 cursor-pointer" : "cursor-default"
                }`}
                style={{ color: slide.accentColor, fontFamily: bodyFamily }}
              >
                {slide.eyebrow}
              </div>
            </div>

            {deck.showSlideNumbers && (
              <span
                className="text-[10px] font-bold tabular-nums tracking-wider shrink-0"
                style={{ color: hexToRgba(slide.textColor, 0.7), fontFamily: bodyFamily }}
              >
                {String(slideIndex + 1).padStart(2, "0")} / {String(deck.slides.length).padStart(2, "0")}
              </span>
            )}
          </div>

          {/* Center Body Container */}
          <div
            className={`my-auto py-3 flex flex-col ${
              slide.textAlign === "center"
                ? "items-center text-center"
                : slide.textAlign === "right"
                ? "items-end text-right"
                : "items-start text-left"
            } ${cardOverlayActive ? "px-5 py-5 rounded-xl border" : ""} ${
              templateStyle === "split-duo" && !cardOverlayActive ? "border-l-[3px] pl-4" : ""
            }`}
            style={{
              ...(cardOverlayActive
                ? {
                    backgroundColor: hexToRgba(slide.overlay.color, slide.overlay.opacity / 100),
                    borderColor: hexToRgba(slide.textColor, 0.16),
                  }
                : {}),
              ...(templateStyle === "split-duo" && !cardOverlayActive
                ? { borderColor: slide.accentColor }
                : {}),
            }}
          >
            {/* Framed Media Image Card */}
            {slide.imageUrl && slide.imagePlacement === "card" && (
              <div
                onClick={(e) => {
                  if (!interactive) return;
                  e.stopPropagation();
                  onSelectEmoji?.(null);
                  onFocusElement?.("image");
                }}
                className={`w-full overflow-hidden rounded-xl mb-4 border ${
                  interactive ? "cursor-pointer hover:ring-2 hover:ring-white/40" : ""
                }`}
                style={{
                  height: deck.aspect === "4:5" ? "150px" : "114px",
                  borderColor: hexToRgba(slide.textColor, 0.16),
                }}
              >
                <img
                  src={slide.imageUrl}
                  alt="Slide visual"
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            {/* Legacy single emojiAccentBadge fallback */}
            {!(slide.imageUrl && slide.imagePlacement === "card") &&
              emojisList.length === 0 &&
              slide.emojiBadge.trim() && (
                <div className="text-[30px] leading-none mb-3">{slide.emojiBadge}</div>
              )}

            {/* Metric Hero Stat Block */}
            {templateStyle === "metric-hero" && slide.metricValue && (
              <div className="mb-3.5">
                <div
                  className="font-extrabold tracking-tight leading-none tabular-nums"
                  style={{
                    fontFamily: headingFamily,
                    fontSize: `${Math.round(58 * fontMultiplier)}px`,
                    color: slide.accentColor,
                  }}
                >
                  {slide.metricValue}
                </div>
                {slide.metricLabel && (
                  <div
                    className="text-[10.5px] font-bold uppercase tracking-[0.12em] mt-1.5"
                    style={{ color: hexToRgba(slide.textColor, 0.72), fontFamily: bodyFamily }}
                  >
                    {slide.metricLabel}
                  </div>
                )}
              </div>
            )}

            {/* Quote or Minimal Ornament */}
            {(slide.layout === "quote" || templateStyle === "minimal-quote") && (
              <div
                className="w-10 h-[2px] mb-3.5 rounded-full"
                style={{ backgroundColor: slide.accentColor }}
              />
            )}

            {/* Headline */}
            <div
              onClick={(e) => {
                if (!interactive) return;
                e.stopPropagation();
                onSelectEmoji?.(null);
                onFocusElement?.("title");
              }}
              className={`tracking-tight break-words w-full ${
                interactive
                  ? activeTextTarget === "title"
                    ? "cursor-pointer rounded px-1.5 -mx-1.5 py-0.5 outline outline-1 outline-white/70 bg-white/5"
                    : "cursor-pointer rounded px-1.5 -mx-1.5 py-0.5 hover:outline hover:outline-1 hover:outline-white/40"
                  : ""
              }`}
              style={{
                fontFamily: headingFamily,
                fontSize: `${titleFontSize}px`,
                fontWeight: isTitleBold ? 800 : 500,
                fontStyle: slide.titleItalic ? "italic" : "normal",
                textDecoration: slide.titleUnderline ? "underline" : "none",
                textTransform: slide.titleUppercase ? "uppercase" : "none",
                lineHeight: titleLineHeight,
                letterSpacing: letterSpacingPx ? `${letterSpacingPx}px` : undefined,
                paddingLeft:
                  indentPx > 0 && slide.textAlign !== "right" ? `${indentPx}px` : undefined,
                paddingRight:
                  indentPx > 0 && slide.textAlign === "right" ? `${indentPx}px` : undefined,
                color: slide.textColor,
              }}
            >
              {slide.title || "Add a bold headline"}
            </div>

            {/* Body Copy */}
            {slide.body.trim() && (
              <div
                onClick={(e) => {
                  if (!interactive) return;
                  e.stopPropagation();
                  onSelectEmoji?.(null);
                  onFocusElement?.("body");
                }}
                className={`mt-3 whitespace-pre-line break-words w-full ${
                  interactive
                    ? activeTextTarget === "body"
                      ? "cursor-pointer rounded px-1.5 -mx-1.5 py-0.5 outline outline-1 outline-white/70 bg-white/5"
                      : "cursor-pointer rounded px-1.5 -mx-1.5 py-0.5 hover:outline hover:outline-1 hover:outline-white/40"
                    : ""
                }`}
                style={{
                  fontFamily: bodyFamily,
                  fontSize: `${bodyFontSize}px`,
                  fontWeight: isBodyBold ? 700 : 500,
                  fontStyle: slide.bodyItalic ? "italic" : "normal",
                  textDecoration: slide.bodyUnderline ? "underline" : "none",
                  textTransform: slide.bodyUppercase ? "uppercase" : "none",
                  lineHeight: bodyLineHeight,
                  letterSpacing: letterSpacingPx ? `${letterSpacingPx}px` : undefined,
                  paddingLeft:
                    indentPx > 0 && slide.textAlign !== "right" ? `${indentPx}px` : undefined,
                  paddingRight:
                    indentPx > 0 && slide.textAlign === "right" ? `${indentPx}px` : undefined,
                  color: hexToRgba(slide.textColor, 0.86),
                }}
              >
                {slide.listStyle && slide.listStyle !== "none"
                  ? slide.body
                      .split("\n")
                      .map((line, lineIdx) => {
                        const trimmed = line.trim();
                        if (!trimmed) return "";
                        return slide.listStyle === "number"
                          ? `${lineIdx + 1}. ${trimmed}`
                          : `• ${trimmed}`;
                      })
                      .join("\n")
                  : slide.body}
              </div>
            )}

            {/* Checklist / Terminal Bullet Rows */}
            {slide.bullets && slide.bullets.length > 0 && (
              <div
                className={`mt-4 w-full space-y-2 ${
                  templateStyle === "terminal-code"
                    ? "rounded-lg border p-3"
                    : ""
                }`}
                style={
                  templateStyle === "terminal-code"
                    ? {
                        backgroundColor: hexToRgba(slide.textColor, 0.04),
                        borderColor: hexToRgba(slide.textColor, 0.14),
                      }
                    : undefined
                }
              >
                {slide.bullets.slice(0, 4).map((bullet, bIdx) => (
                  <div
                    key={bIdx}
                    className={`flex items-start gap-2 text-left ${
                      slide.textAlign === "center" ? "justify-center" : ""
                    }`}
                  >
                    {templateStyle === "terminal-code" ? (
                      <span
                        className="text-[11px] font-bold mt-[2px] shrink-0"
                        style={{ color: slide.accentColor, fontFamily: "'JetBrains Mono', monospace" }}
                      >
                        &gt;
                      </span>
                    ) : (
                      <span
                        className="w-4 h-4 rounded-[4px] flex items-center justify-center shrink-0 mt-[2px]"
                        style={{
                          backgroundColor: hexToRgba(slide.accentColor, 0.16),
                          color: slide.accentColor,
                        }}
                      >
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}
                    <span
                      className="text-[12px] font-medium leading-snug"
                      style={{
                        color: hexToRgba(slide.textColor, 0.9),
                        fontFamily:
                          templateStyle === "terminal-code"
                            ? "'JetBrains Mono', monospace"
                            : bodyFamily,
                      }}
                    >
                      {bullet}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer: Author Name, @handle & Swipe Indicator */}
          <div
            className="pt-3 border-t flex items-center justify-between gap-3"
            style={{ borderColor: hexToRgba(slide.textColor, 0.18) }}
          >
            {slide.showAuthor && (deck.author.showAvatar || deck.author.showHandle || deck.author.name) ? (
              <div
                role={interactive ? "button" : undefined}
                tabIndex={interactive ? 0 : undefined}
                onClick={(e) => {
                  if (!interactive) return;
                  e.stopPropagation();
                  onSelectEmoji?.(null);
                  onFocusElement?.("author");
                }}
                onKeyDown={(e) => {
                  if (interactive && (e.key === "Enter" || e.key === " ")) {
                    e.preventDefault();
                    onFocusElement?.("author");
                  }
                }}
                className={`flex items-center gap-2.5 min-w-0 text-left ${
                  interactive ? "cursor-pointer hover:opacity-85" : "cursor-default"
                }`}
              >
                {deck.author.showAvatar && (
                  <div
                    className="w-7 h-7 rounded-full overflow-hidden flex items-center justify-center shrink-0 text-[10px] font-bold text-white"
                    style={{ backgroundColor: slide.accentColor }}
                  >
                    {deck.author.avatarUrl ? (
                      <img
                        src={deck.author.avatarUrl}
                        alt={deck.author.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      initials
                    )}
                  </div>
                )}

                <div className="min-w-0 leading-tight">
                  {deck.author.name.trim() && (
                    <div
                      className="text-[11px] font-bold truncate"
                      style={{ color: slide.textColor, fontFamily: bodyFamily }}
                    >
                      {deck.author.name}
                    </div>
                  )}
                  {deck.author.showHandle && normalizedHandle && (
                    <div
                      className="text-[10px] font-medium truncate"
                      style={{ color: hexToRgba(slide.textColor, 0.74), fontFamily: bodyFamily }}
                    >
                      {normalizedHandle}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div />
            )}

            {deck.showSwipeHint && (
              <div
                className="flex items-center gap-1 text-[10px] font-bold shrink-0"
                style={{ color: slide.accentColor, fontFamily: bodyFamily }}
              >
                <span>{slideIndex === deck.slides.length - 1 ? "Save & Share" : "Swipe"}</span>
                {slideIndex < deck.slides.length - 1 && <ArrowRight className="w-3 h-3" />}
              </div>
            )}
          </div>
        </div>

        {/* Freeform Interactive Emoji Sticker Layer */}
        {emojisList.map((item) => {
          const isSelected = interactive && selectedEmojiId === item.id;
          return (
            <div
              key={item.id}
              onPointerDown={(e) => handleStartEmojiDrag(e, item)}
              onClick={(e) => {
                if (!interactive) return;
                e.stopPropagation();
                onSelectEmoji?.(item.id);
              }}
              style={{
                position: "absolute",
                left: `${item.x}%`,
                top: `${item.y}%`,
                transform: "translate(-50%, -50%)",
                zIndex: 25,
                touchAction: "none",
              }}
              className={`leading-none ${
                interactive
                  ? isSelected
                    ? "cursor-grab active:cursor-grabbing p-2 rounded-lg outline outline-[1.5px] outline-dashed outline-white shadow-[0_0_0_1px_rgba(0,0,0,0.35)] bg-black/10"
                    : "cursor-grab active:cursor-grabbing p-2 rounded-lg hover:outline hover:outline-1 hover:outline-dashed hover:outline-white/80"
                  : "pointer-events-none"
              }`}
            >
              <span
                className="block leading-none select-none"
                style={{
                  fontSize: `${item.size}px`,
                  transform: `rotate(${item.rotation ?? 0}deg)`,
                }}
              >
                {item.emoji}
              </span>

              {isSelected && (
                <>
                  {/* Top-right Close / Delete button (non-<button> element for strict HTML nesting safety) */}
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label="Remove emoji"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveEmoji?.(item.id);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onRemoveEmoji?.(item.id);
                      }
                    }}
                    className="absolute -top-2.5 -right-2.5 w-5 h-5 rounded-full bg-zinc-900/95 hover:bg-rose-600 border-[1.5px] border-white text-white shadow-md flex items-center justify-center cursor-pointer transition-colors"
                    title="Remove emoji"
                  >
                    <X className="w-3 h-3 stroke-[2.5]" />
                  </div>

                  {/* Bottom-left Tilt / Rotate handle */}
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label="Rotate emoji"
                    onPointerDown={(e) => handleStartEmojiRotate(e, item)}
                    onClick={(e) => e.stopPropagation()}
                    className="absolute -bottom-2.5 -left-2.5 w-5 h-5 rounded-full bg-zinc-900/95 hover:bg-[#5A54F9] border-[1.5px] border-white text-white shadow-md flex items-center justify-center cursor-grab active:cursor-grabbing transition-colors"
                    title="Drag to tilt & rotate"
                  >
                    <RotateCw className="w-2.5 h-2.5 stroke-[2.5]" />
                  </div>

                  {/* Bottom-right Resize handle */}
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label="Resize emoji"
                    onPointerDown={(e) => handleStartEmojiResize(e, item)}
                    onClick={(e) => e.stopPropagation()}
                    className="absolute -bottom-2.5 -right-2.5 w-5 h-5 rounded-full bg-zinc-900/95 hover:bg-[#5A54F9] border-[1.5px] border-white text-white shadow-md flex items-center justify-center cursor-nwse-resize transition-colors"
                    title="Drag to resize"
                  >
                    <Maximize2 className="w-2.5 h-2.5 stroke-[2.5] rotate-90" />
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
