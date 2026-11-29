import { jsPDF } from "jspdf";
import {
  CarouselDeck,
  CarouselSlide,
  getFontCssFamily,
  getSlideComputedSizes,
} from "./carouselTypes";

const EXPORT_WIDTH = 1080;

function getExportDimensions(aspect: CarouselDeck["aspect"]): { width: number; height: number } {
  return {
    width: EXPORT_WIDTH,
    height: aspect === "4:5" ? 1350 : 1080,
  };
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

function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number
) {
  const scale = Math.max(dw / img.width, dh / img.height);
  const sw = dw / scale;
  const sh = dh / scale;
  const sx = (img.width - sw) / 2;
  const sy = (img.height - sh) / 2;
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split("\n");
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines.push("");
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = "";
    for (const word of words) {
      const testLine = current ? `${current} ${word}` : word;
      if (ctx.measureText(testLine).width <= maxWidth) {
        current = testLine;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

export async function renderSlideToCanvas(
  deck: CarouselDeck,
  slide: CarouselSlide,
  slideIndex: number
): Promise<HTMLCanvasElement> {
  if (typeof document !== "undefined" && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const { width, height } = getExportDimensions(deck.aspect);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const templateStyle = slide.templateStyle || "standard";

  // 1. Background solid or gradient
  if (slide.backgroundGradientTo) {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, slide.backgroundColor);
    grad.addColorStop(1, slide.backgroundGradientTo);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = slide.backgroundColor;
  }
  ctx.fillRect(0, 0, width, height);

  // 2. Background Image (if placement === 'background')
  if (slide.imageUrl && slide.imagePlacement === "background") {
    const bgImg = await loadImageElement(slide.imageUrl);
    if (bgImg) {
      drawCoverImage(ctx, bgImg, 0, 0, width, height);
    }
  }

  // 3. Overlay Scrim
  if (slide.overlay.enabled && slide.overlay.style !== "none") {
    const alpha = slide.overlay.opacity / 100;
    if (slide.overlay.style === "solid") {
      ctx.fillStyle = hexToRgba(slide.overlay.color, alpha);
      ctx.fillRect(0, 0, width, height);
    } else if (slide.overlay.style === "gradient-bottom") {
      const grad = ctx.createLinearGradient(0, height * 0.15, 0, height);
      grad.addColorStop(0, hexToRgba(slide.overlay.color, Math.max(0.05, alpha * 0.18)));
      grad.addColorStop(0.55, hexToRgba(slide.overlay.color, alpha * 0.72));
      grad.addColorStop(1, hexToRgba(slide.overlay.color, Math.min(0.95, alpha * 1.05)));
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    } else if (slide.overlay.style === "gradient-top") {
      const grad = ctx.createLinearGradient(0, 0, 0, height * 0.85);
      grad.addColorStop(0, hexToRgba(slide.overlay.color, Math.min(0.95, alpha * 1.05)));
      grad.addColorStop(0.5, hexToRgba(slide.overlay.color, alpha * 0.65));
      grad.addColorStop(1, hexToRgba(slide.overlay.color, Math.max(0.05, alpha * 0.15)));
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }
  }

  // 4. Template Architectural Frames
  if (templateStyle === "split-duo") {
    ctx.fillStyle = hexToRgba(slide.accentColor, 0.2);
    ctx.fillRect(0, 0, width, 210);
  } else if (templateStyle === "magazine-frame") {
    ctx.save();
    ctx.strokeStyle = hexToRgba(slide.accentColor, 0.45);
    ctx.lineWidth = 3;
    ctx.strokeRect(35, 35, width - 70, height - 70);
    ctx.restore();
  } else if (templateStyle === "swiss-editorial" || templateStyle === "terminal-code") {
    ctx.fillStyle = slide.accentColor;
    ctx.fillRect(0, 0, width, 8);
  } else {
    ctx.fillStyle = slide.accentColor;
    ctx.fillRect(0, 0, width, 14);
  }

  const padX = 88;
  const innerWidth = width - padX * 2;
  const headingFamily = getFontCssFamily(deck.headingFont);
  const bodyFamily = getFontCssFamily(deck.bodyFont);

  // 5. Header row (Eyebrow & Slide Number)
  const topY = 92;
  ctx.textBaseline = "middle";
  let eyebrowX = padX;

  if (templateStyle === "terminal-code") {
    const dotColors = ["#F43F5E", "#FBBF24", "#34D399"];
    dotColors.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(padX + i * 24 + 8, topY, 8, 0, Math.PI * 2);
      ctx.fill();
    });
    eyebrowX += 84;
  }

  if (slide.eyebrow.trim()) {
    ctx.font = `700 26px ${bodyFamily}`;
    ctx.fillStyle = slide.accentColor;
    ctx.textAlign = "left";
    ctx.fillText(slide.eyebrow.toUpperCase(), eyebrowX, topY);
  }

  if (deck.showSlideNumbers) {
    ctx.font = `700 24px ${bodyFamily}`;
    ctx.fillStyle = hexToRgba(slide.textColor, 0.7);
    ctx.textAlign = "right";
    ctx.fillText(
      `${String(slideIndex + 1).padStart(2, "0")} / ${String(deck.slides.length).padStart(2, "0")}`,
      width - padX,
      topY
    );
  }

  if (templateStyle === "swiss-editorial" || templateStyle === "terminal-code") {
    ctx.strokeStyle = hexToRgba(slide.textColor, 0.16);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padX, 134);
    ctx.lineTo(width - padX, 134);
    ctx.stroke();
  }

  // 6. Optional Frosted Card Overlay behind text
  const footerReserve = 160;
  const contentTop = 160;
  const contentBottom = height - footerReserve;

  if (slide.overlay.enabled && slide.overlay.style === "card") {
    ctx.save();
    drawRoundedRect(ctx, padX - 24, contentTop, innerWidth + 48, contentBottom - contentTop, 28);
    ctx.fillStyle = hexToRgba(slide.overlay.color, slide.overlay.opacity / 100);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = hexToRgba(slide.textColor, 0.14);
    ctx.stroke();
    ctx.restore();
  }

  // 7. Framed Media Card (if imageUrl and imagePlacement === 'card')
  const scaleMultiplier =
    deck.fontScale === "compact" ? 0.86 : deck.fontScale === "bold" ? 1.12 : 1;
  let textStartY =
    templateStyle === "metric-hero"
      ? height * 0.23
      : slide.layout === "cover"
      ? height * 0.28
      : contentTop + 44;

  const hasFreeformEmojis = (slide.emojis?.length ?? 0) > 0;

  if (slide.imageUrl && slide.imagePlacement === "card") {
    const cardImg = await loadImageElement(slide.imageUrl);
    if (cardImg) {
      const boxH = deck.aspect === "4:5" ? 370 : 280;
      const boxY = contentTop + 18;
      ctx.save();
      drawRoundedRect(ctx, padX, boxY, innerWidth, boxH, 24);
      ctx.clip();
      drawCoverImage(ctx, cardImg, padX, boxY, innerWidth, boxH);
      ctx.restore();

      ctx.save();
      drawRoundedRect(ctx, padX, boxY, innerWidth, boxH, 24);
      ctx.lineWidth = 2;
      ctx.strokeStyle = hexToRgba(slide.textColor, 0.16);
      ctx.stroke();
      ctx.restore();

      textStartY = boxY + boxH + 54;
    }
  } else if (!hasFreeformEmojis && slide.emojiBadge.trim()) {
    ctx.textAlign = slide.textAlign;
    const emojiX = slide.textAlign === "center" ? width / 2 : padX;
    ctx.font = `70px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
    ctx.fillText(slide.emojiBadge, emojiX, textStartY);
    textStartY += 86;
  }

  const indentExportPx = Math.round((slide.textIndent ?? 0) * 2.5);
  const contentXPad =
    templateStyle === "split-duo" && !(slide.overlay.enabled && slide.overlay.style === "card")
      ? padX + 26
      : padX;
  const textX =
    slide.textAlign === "center"
      ? width / 2
      : slide.textAlign === "right"
      ? width - padX - indentExportPx
      : contentXPad + indentExportPx;
  const baseMaxW =
    slide.overlay.enabled && slide.overlay.style === "card"
      ? innerWidth - 40
      : templateStyle === "split-duo"
      ? innerWidth - 26
      : innerWidth;
  const textMaxW = Math.max(260, baseMaxW - indentExportPx);

  let cursorY = textStartY;
  const blockStartY = cursorY;

  // Metric hero callout
  if (templateStyle === "metric-hero" && slide.metricValue) {
    const metricSize = Math.round(145 * scaleMultiplier);
    ctx.textAlign = slide.textAlign;
    ctx.textBaseline = "top";
    ctx.font = `800 ${metricSize}px ${headingFamily}`;
    ctx.fillStyle = slide.accentColor;
    ctx.fillText(slide.metricValue, textX, cursorY);
    cursorY += metricSize + 10;

    if (slide.metricLabel) {
      ctx.font = `700 26px ${bodyFamily}`;
      ctx.fillStyle = hexToRgba(slide.textColor, 0.72);
      ctx.fillText(slide.metricLabel.toUpperCase(), textX, cursorY);
      cursorY += 62;
    }
  }

  // 8. Headline & Body Typography
  const { titleSize: baseTitle432, bodySize: baseBody432 } = getSlideComputedSizes(deck, slide);
  const titleFontSize = Math.round(baseTitle432 * 2.5);
  const titleLineMult = slide.lineHeight ? Math.max(0.95, slide.lineHeight - 0.15) : 1.15;
  const titleLineHeight = Math.round(titleFontSize * titleLineMult);
  const bodyFontSize = Math.round(baseBody432 * 2.5);
  const bodyLineMult = slide.lineHeight ?? 1.42;
  const bodyLineHeight = Math.round(bodyFontSize * bodyLineMult);

  const ctxWithSpacing = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
  const letterSpacingExport = Math.round((slide.letterSpacing ?? 0) * 2.5);

  ctx.textAlign = slide.textAlign;
  ctx.textBaseline = "top";

  // Quote decoration line
  if (slide.layout === "quote" || templateStyle === "minimal-quote") {
    ctx.fillStyle = slide.accentColor;
    const barW = 92;
    const barX =
      slide.textAlign === "center"
        ? width / 2 - barW / 2
        : slide.textAlign === "right"
        ? width - padX - indentExportPx - barW
        : contentXPad + indentExportPx;
    ctx.fillRect(barX, cursorY - 22, barW, 5);
  }

  const drawTextUnderline = (textLine: string, x: number, y: number, fontSizePx: number, color: string) => {
    const lineW = ctx.measureText(textLine).width;
    const startX =
      slide.textAlign === "center"
        ? x - lineW / 2
        : slide.textAlign === "right"
        ? x - lineW
        : x;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2, Math.round(fontSizePx * 0.06));
    ctx.beginPath();
    ctx.moveTo(startX, y + fontSizePx * 1.04);
    ctx.lineTo(startX + lineW, y + fontSizePx * 1.04);
    ctx.stroke();
    ctx.restore();
  };

  if ("letterSpacing" in ctxWithSpacing) {
    ctxWithSpacing.letterSpacing = `${letterSpacingExport}px`;
  }

  const titleWeight = (slide.titleBold ?? true) ? "800" : "500";
  const titleStylePrefix = slide.titleItalic ? "italic " : "";
  ctx.font = `${titleStylePrefix}${titleWeight} ${titleFontSize}px ${headingFamily}`;
  ctx.fillStyle = slide.textColor;
  const rawTitle = slide.title || "Add a headline";
  const displayTitle = slide.titleUppercase ? rawTitle.toUpperCase() : rawTitle;
  const titleLines = wrapTextLines(ctx, displayTitle, textMaxW);
  for (const line of titleLines.slice(0, 6)) {
    if (cursorY + titleLineHeight > contentBottom - 80) break;
    ctx.fillText(line, textX, cursorY);
    if (slide.titleUnderline) {
      drawTextUnderline(line, textX, cursorY, titleFontSize, slide.textColor);
    }
    cursorY += titleLineHeight;
  }

  cursorY += 26;
  if (slide.body.trim()) {
    const bodyWeight = slide.bodyBold ? "700" : "500";
    const bodyStylePrefix = slide.bodyItalic ? "italic " : "";
    const bodyColor = hexToRgba(slide.textColor, 0.86);
    ctx.font = `${bodyStylePrefix}${bodyWeight} ${bodyFontSize}px ${bodyFamily}`;
    ctx.fillStyle = bodyColor;

    const rawBody =
      slide.listStyle && slide.listStyle !== "none"
        ? slide.body
            .split("\n")
            .map((l, lIdx) => {
              const t = l.trim();
              if (!t) return "";
              return slide.listStyle === "number" ? `${lIdx + 1}. ${t}` : `• ${t}`;
            })
            .join("\n")
        : slide.body;
    const displayBody = slide.bodyUppercase ? rawBody.toUpperCase() : rawBody;
    const bodyLines = wrapTextLines(ctx, displayBody, textMaxW);
    for (const line of bodyLines.slice(0, 7)) {
      if (cursorY + bodyLineHeight > contentBottom) break;
      ctx.fillText(line, textX, cursorY);
      if (slide.bodyUnderline) {
        drawTextUnderline(line, textX, cursorY, bodyFontSize, bodyColor);
      }
      cursorY += bodyLineHeight;
    }
    cursorY += 18;
  }

  if ("letterSpacing" in ctxWithSpacing) {
    ctxWithSpacing.letterSpacing = "0px";
  }

  // Checklist / Terminal bullets
  if (slide.bullets && slide.bullets.length > 0) {
    const bulletList = slide.bullets.slice(0, 4);
    if (templateStyle === "terminal-code") {
      const boxH = bulletList.length * 54 + 34;
      ctx.save();
      drawRoundedRect(ctx, contentXPad, cursorY, textMaxW, boxH, 18);
      ctx.fillStyle = hexToRgba(slide.textColor, 0.04);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = hexToRgba(slide.textColor, 0.14);
      ctx.stroke();
      ctx.restore();
      cursorY += 24;
    }

    for (const item of bulletList) {
      if (cursorY + 46 > contentBottom) break;
      const itemX = templateStyle === "terminal-code" ? contentXPad + 24 : contentXPad;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      if (templateStyle === "terminal-code") {
        ctx.font = `700 28px 'JetBrains Mono', monospace`;
        ctx.fillStyle = slide.accentColor;
        ctx.fillText(">", itemX, cursorY);
        ctx.font = `500 28px 'JetBrains Mono', monospace`;
        ctx.fillStyle = hexToRgba(slide.textColor, 0.9);
        ctx.fillText(item, itemX + 34, cursorY);
      } else {
        ctx.fillStyle = hexToRgba(slide.accentColor, 0.16);
        drawRoundedRect(ctx, itemX, cursorY + 2, 32, 32, 8);
        ctx.fill();
        ctx.font = `700 22px ${bodyFamily}`;
        ctx.fillStyle = slide.accentColor;
        ctx.fillText("✓", itemX + 7, cursorY + 5);

        ctx.font = `500 29px ${bodyFamily}`;
        ctx.fillStyle = hexToRgba(slide.textColor, 0.9);
        ctx.fillText(item, itemX + 48, cursorY + 2);
      }
      cursorY += 50;
    }
  }

  if (templateStyle === "split-duo" && !(slide.overlay.enabled && slide.overlay.style === "card")) {
    ctx.fillStyle = slide.accentColor;
    ctx.fillRect(padX, blockStartY, 7, Math.max(120, cursorY - blockStartY));
  }

  // 9. Footer Author Handle & Swipe Hint
  const footerLineY = height - 126;
  ctx.strokeStyle = hexToRgba(slide.textColor, 0.18);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padX, footerLineY);
  ctx.lineTo(width - padX, footerLineY);
  ctx.stroke();

  const footerContentY = height - 74;

  if (slide.showAuthor && (deck.author.showAvatar || deck.author.showHandle)) {
    let nameStartX = padX;

    if (deck.author.showAvatar) {
      const radius = 26;
      const cx = padX + radius;
      const cy = footerContentY;
      const avatarImg = deck.author.avatarUrl
        ? await loadImageElement(deck.author.avatarUrl)
        : null;

      if (avatarImg) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        drawCoverImage(ctx, avatarImg, cx - radius, cy - radius, radius * 2, radius * 2);
        ctx.restore();
      } else {
        ctx.fillStyle = slide.accentColor;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#FFFFFF";
        ctx.font = `700 22px ${bodyFamily}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const initials = (deck.author.name || "A")
          .split(" ")
          .map((part) => part.charAt(0))
          .join("")
          .slice(0, 2)
          .toUpperCase();
        ctx.fillText(initials, cx, cy + 1);
      }
      nameStartX += radius * 2 + 18;
    }

    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    if (deck.author.name.trim()) {
      ctx.font = `700 24px ${bodyFamily}`;
      ctx.fillStyle = slide.textColor;
      ctx.fillText(
        deck.author.name,
        nameStartX,
        deck.author.showHandle && deck.author.handle.trim() ? footerContentY - 12 : footerContentY
      );
    }

    if (deck.author.showHandle && deck.author.handle.trim()) {
      const normalizedHandle = deck.author.handle.startsWith("@")
        ? deck.author.handle
        : `@${deck.author.handle}`;
      ctx.font = `500 22px ${bodyFamily}`;
      ctx.fillStyle = hexToRgba(slide.textColor, 0.74);
      ctx.fillText(
        normalizedHandle,
        nameStartX,
        deck.author.name.trim() ? footerContentY + 14 : footerContentY
      );
    }
  }

  if (deck.showSwipeHint) {
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.font = `700 22px ${bodyFamily}`;
    ctx.fillStyle = slide.accentColor;
    const isLast = slideIndex === deck.slides.length - 1;
    ctx.fillText(isLast ? "Save & Share" : "Swipe ->", width - padX, footerContentY);
  }

  // 10. Freeform Positioned Emoji Stickers
  if (slide.emojis && slide.emojis.length > 0) {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const em of slide.emojis) {
      const px = (em.x / 100) * width;
      const py = (em.y / 100) * height;
      const exportSize = Math.round(em.size * 2.5);
      const rad = ((em.rotation ?? 0) * Math.PI) / 180;
      ctx.save();
      ctx.translate(px, py);
      if (rad !== 0) {
        ctx.rotate(rad);
      }
      ctx.font = `${exportSize}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
      ctx.fillText(em.emoji, 0, 0);
      ctx.restore();
    }
  }

  return canvas;
}

function sanitizeFilename(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "carousel"
  );
}

export async function exportSlideToPng(deck: CarouselDeck, slideIndex: number): Promise<void> {
  const slide = deck.slides[slideIndex];
  if (!slide) return;
  const canvas = await renderSlideToCanvas(deck, slide, slideIndex);
  const dataUrl = canvas.toDataURL("image/png");
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = `${sanitizeFilename(deck.title)}-slide-${slideIndex + 1}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function exportCarouselToPdf(deck: CarouselDeck): Promise<void> {
  if (deck.slides.length === 0) return;
  const { width, height } = getExportDimensions(deck.aspect);
  const pdf = new jsPDF({
    orientation: height > width ? "portrait" : "landscape",
    unit: "px",
    format: [width, height],
    hotfixes: ["px_scaling"],
  });

  for (let i = 0; i < deck.slides.length; i++) {
    const canvas = await renderSlideToCanvas(deck, deck.slides[i], i);
    const imgData = canvas.toDataURL("image/jpeg", 0.94);
    if (i > 0) {
      pdf.addPage([width, height], height > width ? "portrait" : "landscape");
    }
    pdf.addImage(imgData, "JPEG", 0, 0, width, height);
  }

  pdf.save(`${sanitizeFilename(deck.title)}.pdf`);
}
