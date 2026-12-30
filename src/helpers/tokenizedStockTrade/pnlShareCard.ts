/**
 * The stock PnL card a user shares on Hey, drawn straight onto a canvas.
 *
 * The page's DOM-to-PNG helper only paints text, marks and photos, so a card
 * with gradients, tiles and a QR code would not survive it. Drawing the card
 * here makes the preview and the shared PNG the same pixels.
 *
 * Loaded only from the share dialog (it pulls in `qrcode`), never on the cold
 * path (docs/perf-js.md).
 */
import QRCode from "qrcode";
import {
  canvasToPng,
  fitFont,
  fontFamily,
  fontsReady,
  loadImage,
  roundRect,
  themeColor,
  withAlpha
} from "@/helpers/shareCardCanvas";

/** Landscape, so it previews well in a feed. */
export const PNL_CARD_WIDTH = 1200;
export const PNL_CARD_HEIGHT = 720;

export interface StockPnlCardTile {
  label: string;
  value: string;
  /** Small line under the value, e.g. the percentage or a symbol. */
  caption?: string;
  /** Colours the value green or red; neutral when omitted. */
  tone?: "negative" | "neutral" | "positive";
}

/**
 * Everything the card prints, already formatted. The card is always English:
 * it is shared to a feed read in every language.
 */
export interface StockPnlCardData {
  /**
   * The account's profile picture. Drawn only when its host allows CORS; one
   * that would taint the canvas is replaced by the handle's initial.
   */
  avatarUrl: string | null;
  /** Same-origin premium seal (`/premium/*.png`), or null when not premium. */
  badgeUrl: string | null;
  dateLabel: string;
  /** Small line above the headline, e.g. "Total return". */
  eyebrow: string;
  /** The big number: the return, e.g. "+12.4%", or "+$13.45" without one. */
  headline: string;
  headlineTone: "negative" | "neutral" | "positive";
  /** Under the headline, e.g. "+$13.45 PnL · Portfolio $48.21". Null hides it. */
  subline: string | null;
  tiles: [StockPnlCardTile, StockPnlCardTile, StockPnlCardTile];
  /** Printed after "hey.xyz" in the header, e.g. "Tokenized stocks on Base". */
  title: string;
  /** What the QR code opens. */
  url: string;
  /** Printed under the brand, e.g. "@grace". */
  handle: string | null;
}

const resolvePalette = () => ({
  brand: themeColor("brand-500", "crimson"),
  brandDeep: themeColor("brand-700", "darkred"),
  brandSoft: themeColor("brand-400", "lightcoral"),
  ink: themeColor("brand-950", "black"),
  negative: themeColor("danger-600", "firebrick"),
  positive: themeColor("success-600", "seagreen"),
  positiveSoft: themeColor("success-400", "mediumseagreen")
});

type Palette = ReturnType<typeof resolvePalette>;

/** Secondary text: the ink colour at reduced strength. */
const MUTED_ALPHA = 0.58;

const toneColor = (palette: Palette, tone: StockPnlCardTile["tone"]) =>
  tone === "positive"
    ? palette.positive
    : tone === "negative"
      ? palette.negative
      : palette.ink;

/**
 * Soft contour lines in the brand colour: the card's texture, drawn rather
 * than loaded so the canvas never depends on (or is tainted by) an image.
 */
const drawContours = (
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  palette: Palette
) => {
  withAlpha(context, 0.08, () => {
    context.strokeStyle = palette.brand;
    context.lineWidth = 2;

    for (let ring = 0; ring < 14; ring++) {
      context.beginPath();

      for (let step = 0; step <= 120; step++) {
        const angle = (step / 120) * Math.PI * 2;
        const wobble =
          1 +
          0.08 * Math.sin(angle * 3 + ring * 0.6) +
          0.05 * Math.cos(angle * 5 - ring * 0.4);
        const radius = (120 + ring * 52) * wobble;
        const x = width * 0.86 + Math.cos(angle) * radius;
        const y = height * 0.28 + Math.sin(angle) * radius * 0.8;

        if (step === 0) {
          context.moveTo(x, y);
        } else {
          context.lineTo(x, y);
        }
      }

      context.stroke();
    }
  });
};

const drawQr = (
  context: CanvasRenderingContext2D,
  palette: Palette,
  url: string,
  x: number,
  y: number,
  size: number
) => {
  const qr = QRCode.create(url, { errorCorrectionLevel: "M" });
  const count = qr.modules.size;
  const padding = 20;
  const cell = (size - padding * 2) / count;

  context.fillStyle = "white";
  roundRect(context, x, y, size, size, 28);
  context.fill();
  context.fillStyle = palette.ink;

  for (let row = 0; row < count; row++) {
    for (let column = 0; column < count; column++) {
      if (qr.modules.get(row, column)) {
        context.fillRect(
          x + padding + column * cell,
          y + padding + row * cell,
          Math.ceil(cell),
          Math.ceil(cell)
        );
      }
    }
  }
};

const drawMutedText = (
  context: CanvasRenderingContext2D,
  palette: Palette,
  font: string,
  text: string,
  x: number,
  y: number,
  maxWidth?: number
) =>
  withAlpha(context, MUTED_ALPHA, () => {
    context.fillStyle = palette.ink;
    context.font = font;
    context.fillText(text, x, y, maxWidth);
  });

export const drawStockPnlShareCard = async (
  canvas: HTMLCanvasElement,
  data: StockPnlCardData
): Promise<void> => {
  const width = PNL_CARD_WIDTH;
  const height = PNL_CARD_HEIGHT;
  const margin = 64;
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("canvas");
  }

  const family = fontFamily();
  const palette = resolvePalette();
  // Fonts load lazily; a card drawn before Sofia Pro arrives would fall back.
  await fontsReady(family);
  const [logo, badge, avatar] = await Promise.all([
    loadImage("/logo-nav.png"),
    data.badgeUrl ? loadImage(data.badgeUrl) : Promise.resolve(null),
    data.avatarUrl ? loadImage(data.avatarUrl, true) : Promise.resolve(null)
  ]);

  // Background: white with a faint brand wash and contours on the right.
  context.fillStyle = "white";
  context.fillRect(0, 0, width, height);
  withAlpha(context, 0.07, () => {
    const wash = context.createLinearGradient(0, 0, width, height);
    wash.addColorStop(0, palette.brand);
    wash.addColorStop(0.7, "white");
    context.fillStyle = wash;
    context.fillRect(0, 0, width, height);
  });
  drawContours(context, width, height, palette);

  // Header: the sharer first, as on a profile. Date on the right.
  context.textBaseline = "middle";
  context.textAlign = "left";
  const headerY = 88;
  const avatarSize = 76;
  let cursor = margin;

  context.save();
  context.beginPath();
  context.arc(margin + avatarSize / 2, headerY, avatarSize / 2, 0, Math.PI * 2);
  context.closePath();
  context.clip();
  if (avatar) {
    context.drawImage(
      avatar,
      margin,
      headerY - avatarSize / 2,
      avatarSize,
      avatarSize
    );
  } else {
    context.fillStyle = palette.brand;
    context.fillRect(margin, headerY - avatarSize / 2, avatarSize, avatarSize);
    context.fillStyle = "white";
    context.textAlign = "center";
    context.font = `700 34px ${family}`;
    context.fillText(
      (data.handle ?? "hey").replace(/^@/, "").charAt(0).toUpperCase(),
      margin + avatarSize / 2,
      headerY + 2
    );
    context.textAlign = "left";
  }
  context.restore();
  withAlpha(context, 0.1, () => {
    context.strokeStyle = palette.ink;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(
      margin + avatarSize / 2,
      headerY,
      avatarSize / 2,
      0,
      Math.PI * 2
    );
    context.stroke();
  });
  cursor += avatarSize + 18;

  if (data.handle) {
    context.fillStyle = palette.ink;
    context.font = `700 36px ${family}`;
    context.fillText(data.handle, cursor, headerY + 2, 640);

    if (badge) {
      const handleWidth = Math.min(context.measureText(data.handle).width, 640);
      context.drawImage(badge, cursor + handleWidth + 10, headerY - 17, 34, 34);
    }
  }

  context.textAlign = "right";
  drawMutedText(
    context,
    palette,
    `500 28px ${family}`,
    data.dateLabel,
    width - margin,
    headerY + 2
  );
  context.textAlign = "left";

  // Eyebrow, headline, subline.
  drawMutedText(
    context,
    palette,
    `600 36px ${family}`,
    data.eyebrow,
    margin,
    196
  );

  const headlineSize = fitFont(
    context,
    data.headline,
    800,
    160,
    width - margin * 2 - 260,
    family
  );
  const headlineTop = 216;
  const headlineGradient = context.createLinearGradient(
    0,
    headlineTop,
    0,
    headlineTop + headlineSize
  );

  if (data.headlineTone === "negative") {
    headlineGradient.addColorStop(0, palette.brandSoft);
    headlineGradient.addColorStop(1, palette.brandDeep);
  } else if (data.headlineTone === "positive") {
    headlineGradient.addColorStop(0, palette.positiveSoft);
    headlineGradient.addColorStop(1, palette.positive);
  } else {
    headlineGradient.addColorStop(0, palette.ink);
    headlineGradient.addColorStop(1, palette.ink);
  }

  context.fillStyle = headlineGradient;
  context.font = `800 ${headlineSize}px ${family}`;
  context.fillText(data.headline, margin - 6, headlineTop + headlineSize / 2);

  if (data.subline) {
    drawMutedText(
      context,
      palette,
      `500 32px ${family}`,
      data.subline,
      margin,
      headlineTop + headlineSize + 30,
      width - margin * 2 - 260
    );
  }

  // Three tiles along the bottom left.
  const tileTop = 446;
  const tileHeight = 172;
  const gap = 24;
  const tileWidth = 236;
  context.textAlign = "center";

  data.tiles.forEach((tile, index) => {
    const x = margin + index * (tileWidth + gap);

    context.save();
    context.shadowColor = "rgba(0, 0, 0, 0.08)";
    context.shadowBlur = 28;
    context.shadowOffsetY = 8;
    context.fillStyle = "white";
    roundRect(context, x, tileTop, tileWidth, tileHeight, 32);
    context.fill();
    context.restore();

    withAlpha(context, 0.08, () => {
      context.strokeStyle = palette.ink;
      context.lineWidth = 2;
      roundRect(context, x, tileTop, tileWidth, tileHeight, 32);
      context.stroke();
    });

    drawMutedText(
      context,
      palette,
      `500 28px ${family}`,
      tile.label,
      x + tileWidth / 2,
      tileTop + 44,
      tileWidth - 24
    );

    const valueSize = fitFont(
      context,
      tile.value,
      700,
      48,
      tileWidth - 32,
      family
    );
    context.fillStyle = toneColor(palette, tile.tone);
    context.font = `700 ${valueSize}px ${family}`;
    context.fillText(
      tile.value,
      x + tileWidth / 2,
      tile.caption ? tileTop + 96 : tileTop + 106
    );

    if (tile.caption) {
      drawMutedText(
        context,
        palette,
        `600 26px ${family}`,
        tile.caption,
        x + tileWidth / 2,
        tileTop + 140,
        tileWidth - 24
      );
    }
  });

  // QR code with its address underneath, bottom right.
  const qrSize = 168;
  const qrX = width - margin - qrSize;
  const qrY = tileTop - 4;
  drawQr(context, palette, data.url, qrX, qrY, qrSize);
  context.fillStyle = palette.brand;
  context.font = `600 22px ${family}`;
  context.fillText(
    data.url.replace(/^https?:\/\//, ""),
    qrX + qrSize / 2,
    qrY + qrSize + 28,
    qrSize + 60
  );

  drawBrandFooter(
    context,
    palette,
    logo,
    data.title,
    family,
    margin,
    height - 44
  );
};

/** "hey.xyz · Tokenized stocks on Base" with the logo, along the bottom. */
const drawBrandFooter = (
  context: CanvasRenderingContext2D,
  palette: Palette,
  logo: HTMLImageElement | null,
  title: string,
  family: string,
  x: number,
  y: number
) => {
  context.textAlign = "left";
  context.textBaseline = "middle";
  let cursor = x;

  if (logo) {
    context.drawImage(logo, cursor, y - 18, 36, 36);
    cursor += 46;
  }

  context.fillStyle = palette.ink;
  context.font = `700 28px ${family}`;
  context.fillText("hey.xyz", cursor, y);
  cursor += context.measureText("hey.xyz").width;

  const titleFont = `500 26px ${family}`;
  drawMutedText(context, palette, titleFont, `  ·  ${title}`, cursor, y + 1);
};

export const renderStockPnlShareCard = async (
  data: StockPnlCardData
): Promise<Blob> => {
  const canvas = document.createElement("canvas");
  await drawStockPnlShareCard(canvas, data);

  return canvasToPng(canvas);
};
