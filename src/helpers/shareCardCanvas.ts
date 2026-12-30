/** Drawing helpers for the images shared from the stock pages. */

/**
 * Theme colours read from the page at draw time, so the card follows the
 * palette in styles.css. Ask only for tokens that are the same in both themes: a
 * card looks the same whatever mode the reader is in.
 */
export const themeColor = (token: string, fallback: string): string =>
  (typeof document === "undefined"
    ? ""
    : getComputedStyle(document.documentElement)
        .getPropertyValue(`--color-${token}`)
        .trim()) || fallback;

export const withAlpha = (
  context: CanvasRenderingContext2D,
  alpha: number,
  draw: () => void
) => {
  context.save();
  context.globalAlpha = alpha;
  draw();
  context.restore();
};

export const fontFamily = (): string => {
  const family =
    typeof document === "undefined"
      ? ""
      : getComputedStyle(document.body).fontFamily;

  return family || "system-ui, sans-serif";
};

/**
 * A canvas does not wait for a font: a weight nothing on the page had used yet
 * was drawn in the system's own. Asks for the ones the cards are written in, and
 * only for the typeface itself: with its stand-ins named too, the first of them
 * a device does not have ends the wait.
 */
export const fontsReady = async (family: string): Promise<void> => {
  const [typeface] = family.split(",");

  await Promise.allSettled(
    [500, 700].map((weight) =>
      document.fonts?.load(`${weight} 40px ${typeface}`)
    )
  );
};

export const roundRect = (
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) => {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
};

/** Shrinks a font until `text` fits `maxWidth`. */
export const fitFont = (
  context: CanvasRenderingContext2D,
  text: string,
  weight: number,
  size: number,
  maxWidth: number,
  family: string
): number => {
  let next = size;
  context.font = `${weight} ${next}px ${family}`;

  while (next > 12 && context.measureText(text).width > maxWidth) {
    next -= 4;
    context.font = `${weight} ${next}px ${family}`;
  }

  return next;
};

export const loadImage = (
  src: string,
  crossOrigin = false
): Promise<HTMLImageElement | null> =>
  new Promise((resolve) => {
    const image = new Image();
    if (crossOrigin) {
      image.crossOrigin = "anonymous";
    }
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });

export const canvasToPng = async (canvas: HTMLCanvasElement): Promise<Blob> => {
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png")
  );

  if (!blob) {
    throw new Error("render");
  }

  return blob;
};
