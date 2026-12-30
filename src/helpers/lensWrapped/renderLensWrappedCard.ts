/**
 * The Lens Wrapped card as a PNG, drawn straight onto a canvas so the shared
 * image carries the gradients the DOM-to-PNG helper cannot paint.
 *
 * It is the page's card, whole: every size and offset below is the desktop
 * `components/LensWrapped/LensWrappedCard.tsx` in CSS pixels, scaled up so the
 * image stays sharp. Change one, change the other.
 *
 * Loaded only when the reader copies or shares, never on the cold path.
 */
import { LENS_WRAPPED_CLOUD_STILL } from "@/data/lensWrapped";
import { appendCorsCacheBuster } from "@/helpers/captureElementPng";
import type {
  LensWrappedCardData,
  LensWrappedSection
} from "@/helpers/lensWrapped/lensWrappedCardData";

/** The desktop card in CSS pixels, border included. */
const DESIGN_WIDTH = 631;
const DESIGN_HEIGHT = 519;

export const LENS_WRAPPED_CARD_WIDTH = 1600;
const SCALE = LENS_WRAPPED_CARD_WIDTH / DESIGN_WIDTH;
export const LENS_WRAPPED_CARD_HEIGHT = Math.round(DESIGN_HEIGHT * SCALE);

/** `border` + `sm:p-6`. */
const INSET = 25;
const RIGHT = DESIGN_WIDTH - INSET;
const INNER_WIDTH = RIGHT - INSET;

const SECTION_TOPS = [89, 277] as const;
const CHIP_HEIGHT = 20;
const COLUMNS = 4;
const COLUMN_GAP = 16;
/** `dt` 16 + `mt-0.5` 2 + `dd` 22.7 + `gap-y-2.5` 10. */
const ROW_PITCH = 50.7;
const VALUE_HEIGHT = 22.7;
const FOOTER_TOP = 465;
const FOOTER_LINE_Y = 486;

const themeColor = (token: string, fallback: string): string =>
  getComputedStyle(document.documentElement)
    .getPropertyValue(`--color-${token}`)
    .trim() || fallback;

const resolvePalette = () => ({
  brand: themeColor("brand-500", "crimson"),
  brandSoft: themeColor("brand-300", "pink"),
  forest: themeColor("lens-forest", "darkgreen"),
  lime: themeColor("lens-lime", "greenyellow"),
  night: themeColor("lens-night", "black")
});

type Palette = ReturnType<typeof resolvePalette>;

/**
 * `color` at `alpha`. Gradients fade to the same color at zero alpha, the way
 * CSS does, instead of to transparent black, which greys the middle.
 */
const withColorAlpha = (
  context: CanvasRenderingContext2D,
  color: string,
  alpha: number
): string => {
  // An unparsable color leaves fillStyle as it was; reset it first.
  context.fillStyle = "black";
  context.fillStyle = color;
  const normalized = String(context.fillStyle);
  const hex = /^#([0-9a-f]{6})$/i.exec(normalized)?.[1];

  if (!hex) {
    return alpha === 0 ? "transparent" : color;
  }

  const channel = (offset: number) =>
    Number.parseInt(hex.slice(offset, offset + 2), 16);

  return `rgba(${channel(0)}, ${channel(2)}, ${channel(4)}, ${alpha})`;
};

const fontFamily = (): string =>
  getComputedStyle(document.body).fontFamily || "system-ui, sans-serif";

const roundRect = (
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) => {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
};

const withAlpha = (
  context: CanvasRenderingContext2D,
  alpha: number,
  draw: () => void
) => {
  context.save();
  context.globalAlpha = alpha;
  draw();
  context.restore();
};

const setSpacing = (context: CanvasRenderingContext2D, spacing: string) => {
  if ("letterSpacing" in context) {
    context.letterSpacing = spacing;
  }
};

/** Cuts `text` with an ellipsis so it fits `maxWidth` in the current font. */
const ellipsize = (
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string => {
  if (context.measureText(text).width <= maxWidth) {
    return text;
  }

  let cut = text;

  while (cut.length > 1 && context.measureText(`${cut}…`).width > maxWidth) {
    cut = cut.slice(0, -1);
  }

  return `${cut}…`;
};

const loadImage = (
  src: string,
  crossOrigin?: "anonymous"
): Promise<HTMLImageElement | null> =>
  new Promise((resolve) => {
    const image = new Image();

    if (crossOrigin) {
      image.crossOrigin = crossOrigin;
    }

    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = crossOrigin ? appendCorsCacheBuster(src) : src;
  });

/** CSS `radial-gradient(rx ry at x y, color alpha, transparent stop)`. */
const drawBloom = (
  context: CanvasRenderingContext2D,
  {
    alpha,
    color,
    radiusX,
    radiusY,
    stop,
    x,
    y
  }: {
    alpha: number;
    color: string;
    radiusX: number;
    radiusY: number;
    stop: number;
    x: number;
    y: number;
  }
) => {
  const stretch = radiusX / radiusY;
  const glow = context.createRadialGradient(0, 0, 0, 0, 0, radiusY);
  glow.addColorStop(0, withColorAlpha(context, color, alpha));
  glow.addColorStop(stop, withColorAlpha(context, color, 0));
  glow.addColorStop(1, withColorAlpha(context, color, 0));

  context.save();
  context.translate(x, y);
  context.scale(stretch, 1);
  context.fillStyle = glow;
  context.fillRect(-x / stretch, -y, DESIGN_WIDTH / stretch, DESIGN_HEIGHT);
  context.restore();
};

/** Mirrors `LENS_WRAPPED_CARD_BACKGROUND`, bottom layer first. */
const drawBackground = (
  context: CanvasRenderingContext2D,
  palette: Palette
) => {
  const width = DESIGN_WIDTH;
  const height = DESIGN_HEIGHT;

  // linear-gradient(160deg, forest, night 55%)
  const angle = (160 * Math.PI) / 180;
  const dx = Math.sin(angle);
  const dy = -Math.cos(angle);
  const half =
    (Math.abs(width * Math.sin(angle)) + Math.abs(height * Math.cos(angle))) /
    2;
  const base = context.createLinearGradient(
    width / 2 - dx * half,
    height / 2 - dy * half,
    width / 2 + dx * half,
    height / 2 + dy * half
  );
  base.addColorStop(0, palette.forest);
  base.addColorStop(0.55, palette.night);
  base.addColorStop(1, palette.night);
  context.fillStyle = base;
  context.fillRect(0, 0, width, height);

  drawBloom(context, {
    alpha: 0.18,
    color: palette.brand,
    radiusX: width * 0.9,
    radiusY: height * 0.6,
    stop: 0.65,
    x: 0,
    y: height
  });
  drawBloom(context, {
    alpha: 0.22,
    color: palette.lime,
    radiusX: width * 1.2,
    radiusY: height * 0.7,
    stop: 0.6,
    x: width,
    y: 0
  });
};

const drawAvatar = (
  context: CanvasRenderingContext2D,
  palette: Palette,
  avatar: HTMLImageElement | null,
  name: string,
  family: string
) => {
  const size = 48;
  // `rounded-avatar` is 28%.
  const radius = size * 0.28;

  context.save();
  roundRect(context, INSET, INSET, size, size, radius);
  context.clip();

  if (avatar) {
    context.drawImage(avatar, INSET, INSET, size, size);
  } else {
    context.fillStyle = "rgba(255, 255, 255, 0.1)";
    context.fillRect(INSET, INSET, size, size);
    context.fillStyle = palette.lime;
    context.font = `700 20px ${family}`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(
      name.trim().charAt(0).toUpperCase() || "?",
      INSET + size / 2,
      INSET + size / 2
    );
  }

  context.restore();

  // `ring-2 ring-lens-lime/70`, drawn outside the box like a box-shadow ring.
  withAlpha(context, 0.7, () => {
    context.strokeStyle = palette.lime;
    context.lineWidth = 2;
    roundRect(context, INSET - 1, INSET - 1, size + 2, size + 2, radius + 1);
    context.stroke();
  });
};

const drawHeader = (
  context: CanvasRenderingContext2D,
  palette: Palette,
  family: string,
  data: LensWrappedCardData,
  images: {
    avatar: HTMLImageElement | null;
    badge: HTMLImageElement | null;
    cloud: HTMLImageElement | null;
    logo: HTMLImageElement | null;
  }
) => {
  drawAvatar(context, palette, images.avatar, data.name, family);

  // Lockup, right (`gap-1.5`): Hey flower × Lens cloud; the eyebrow below.
  const cloudX = RIGHT - 36;
  const timesWidth = 5.7;
  const timesX = cloudX - 6 - timesWidth / 2;
  const logoX = cloudX - 6 - timesWidth - 6 - 24;

  if (images.cloud) {
    context.drawImage(images.cloud, cloudX, INSET, 36, 24);
  }

  withAlpha(context, 0.4, () => {
    context.fillStyle = "white";
    context.font = `700 12px ${family}`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText("×", timesX, INSET + 12);
  });

  if (images.logo) {
    context.drawImage(images.logo, logoX, INSET, 24, 24);
  }

  const eyebrow = `LENS WRAPPED ${data.year}`;
  context.fillStyle = palette.lime;
  context.font = `700 12px ${family}`;
  context.textAlign = "right";
  context.textBaseline = "middle";
  setSpacing(context, "0.3px");
  // Spacing trails the last letter; nudge it back onto the edge.
  context.fillText(eyebrow, RIGHT + 0.3, 63);
  const eyebrowLeft = RIGHT - context.measureText(eyebrow).width;
  setSpacing(context, "0px");

  // Name, badge and handle, clear of the lockup column (`gap-3`).
  const textX = INSET + 48 + 12;
  const textMaxWidth = Math.min(logoX, eyebrowLeft) - 12 - textX;
  context.textAlign = "left";
  context.fillStyle = "white";
  context.font = `700 15px ${family}`;
  const name = ellipsize(
    context,
    data.name,
    textMaxWidth - (images.badge ? 22 : 0)
  );
  context.fillText(name, textX, INSET + 10.5);

  if (images.badge) {
    const nameWidth = context.measureText(name).width;
    context.drawImage(images.badge, textX + nameWidth + 6, 27.5, 16, 16);
  }

  if (data.handle) {
    withAlpha(context, 0.6, () => {
      context.fillStyle = "white";
      context.font = `400 13px ${family}`;
      context.fillText(
        ellipsize(context, `@${data.handle}`, textMaxWidth),
        textX,
        55
      );
    });
  }
};

const drawSection = (
  context: CanvasRenderingContext2D,
  palette: Palette,
  family: string,
  section: LensWrappedSection,
  top: number
) => {
  const isPrimary = section.emphasis === "primary";

  // Chip (`px-2.5`), then a `bg-white/20` hairline (`gap-3`) to the edge.
  const chipText = section.title.toUpperCase();
  context.font = `700 12px ${family}`;
  setSpacing(context, "0.3px");
  const chipWidth = context.measureText(chipText).width + 20;

  if (isPrimary) {
    context.fillStyle = palette.lime;
    roundRect(context, INSET, top, chipWidth, CHIP_HEIGHT, CHIP_HEIGHT / 2);
    context.fill();
  } else {
    withAlpha(context, 0.6, () => {
      context.strokeStyle = palette.lime;
      context.lineWidth = 1;
      roundRect(
        context,
        INSET + 0.5,
        top + 0.5,
        chipWidth - 1,
        CHIP_HEIGHT - 1,
        CHIP_HEIGHT / 2
      );
      context.stroke();
    });
  }

  context.fillStyle = isPrimary ? palette.night : palette.lime;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(chipText, INSET + chipWidth / 2 + 0.15, top + 10);
  setSpacing(context, "0px");

  const lineX = INSET + chipWidth + 12;
  withAlpha(context, 0.2, () => {
    context.fillStyle = "white";
    context.fillRect(lineX, top + 9.5, RIGHT - lineX, 1);
  });

  // `grid-cols-4 gap-x-4`, rows `gap-y-2.5`.
  const columnWidth = (INNER_WIDTH - COLUMN_GAP * (COLUMNS - 1)) / COLUMNS;
  const gridTop = top + CHIP_HEIGHT + 10;
  context.textAlign = "left";

  section.tiles.forEach((tile, index) => {
    const x = INSET + (index % COLUMNS) * (columnWidth + COLUMN_GAP);
    const labelTop = gridTop + Math.floor(index / COLUMNS) * ROW_PITCH;
    const valueTop = labelTop + 18;

    withAlpha(context, 0.55, () => {
      context.fillStyle = "white";
      context.font = `600 12px ${family}`;
      setSpacing(context, "0.3px");
      context.fillText(
        ellipsize(context, tile.label.toUpperCase(), columnWidth),
        x,
        labelTop + 8
      );
      setSpacing(context, "0px");
    });

    context.font = `700 17px ${family}`;
    const padding = tile.highlight ? 6 : 0;
    const value = ellipsize(context, tile.value, columnWidth - padding * 2);
    const valueY = valueTop + VALUE_HEIGHT / 2;

    if (tile.highlight) {
      // `rounded-icon bg-lens-lime px-1.5`
      const pillWidth = context.measureText(value).width + padding * 2;
      context.fillStyle = palette.lime;
      roundRect(context, x, valueTop, pillWidth, VALUE_HEIGHT, 8);
      context.fill();
      context.fillStyle = palette.night;
      context.fillText(value, x + padding, valueY);
    } else {
      context.fillStyle = "white";
      context.fillText(value, x, valueY);
    }
  });
};

const drawFooter = (
  context: CanvasRenderingContext2D,
  palette: Palette,
  family: string,
  data: LensWrappedCardData
) => {
  withAlpha(context, 0.2, () => {
    context.fillStyle = "white";
    context.fillRect(INSET, FOOTER_TOP, INNER_WIDTH, 1);
  });

  const credit = "Made with Hey · Built on Lens";
  context.textBaseline = "middle";
  context.font = `600 12px ${family}`;
  const creditWidth = context.measureText(credit).width;

  context.textAlign = "right";
  withAlpha(context, 0.6, () => {
    context.fillStyle = "white";
    context.fillText(credit, RIGHT, FOOTER_LINE_Y);
  });

  context.textAlign = "left";
  context.font = `400 12px ${family}`;
  const lead = "Get yours at ";
  withAlpha(context, 0.6, () => {
    context.fillStyle = "white";
    context.fillText(lead, INSET, FOOTER_LINE_Y);
  });

  const leadWidth = context.measureText(lead).width;
  context.fillStyle = palette.brandSoft;
  context.font = `600 12px ${family}`;
  context.fillText(
    ellipsize(
      context,
      data.shareLabel,
      INNER_WIDTH - leadWidth - creditWidth - 16
    ),
    INSET + leadWidth,
    FOOTER_LINE_Y
  );
};

export const drawLensWrappedCard = async (
  canvas: HTMLCanvasElement,
  data: LensWrappedCardData
): Promise<void> => {
  canvas.width = LENS_WRAPPED_CARD_WIDTH;
  canvas.height = LENS_WRAPPED_CARD_HEIGHT;
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("canvas");
  }

  const family = fontFamily();
  const palette = resolvePalette();
  // Fonts load lazily; a card drawn before Sofia Pro arrives would fall back.
  await document.fonts?.ready.catch(() => undefined);
  const [logo, cloud, avatar, badge] = await Promise.all([
    loadImage("/logo-nav.png"),
    loadImage(LENS_WRAPPED_CLOUD_STILL),
    data.avatarUrl ? loadImage(data.avatarUrl, "anonymous") : null,
    data.badgeUrl ? loadImage(data.badgeUrl) : null
  ]);

  // Everything below is in the card's own CSS pixels.
  context.scale(SCALE, SCALE);
  context.imageSmoothingQuality = "high";

  drawBackground(context, palette);
  drawHeader(context, palette, family, data, { avatar, badge, cloud, logo });
  drawSection(context, palette, family, data.sections[0], SECTION_TOPS[0]);
  drawSection(context, palette, family, data.sections[1], SECTION_TOPS[1]);
  drawFooter(context, palette, family, data);
};

export const renderLensWrappedCard = async (
  data: LensWrappedCardData
): Promise<Blob> => {
  const canvas = document.createElement("canvas");
  await drawLensWrappedCard(canvas, data);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png")
  );

  if (!blob) {
    throw new Error("render");
  }

  return blob;
};
