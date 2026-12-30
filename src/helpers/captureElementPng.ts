/**
 * Raster of the element as it is on screen: fills, borders, rings, photos,
 * icons and the text the browser already wrapped. Used so a share attachment
 * is a picture of the finished screen.
 */

interface SceneBox {
  background: string | null;
  border: { color: string; width: number } | null;
  dividerTop: { color: string; width: number } | null;
  height: number;
  radii: [number, number, number, number];
  rings: BoxShadow[];
  shadows: BoxShadow[];
  width: number;
  x: number;
  y: number;
}

interface SceneTextLine {
  text: string;
  x: number;
  y: number;
}

interface SceneText {
  color: string;
  font: string;
  letterSpacing: string;
  lines: SceneTextLine[];
}

interface SceneSvg {
  height: number;
  markup: string;
  width: number;
  x: number;
  y: number;
}

interface SceneImage {
  fallbackBg: string | null;
  fallbackLabel: string | null;
  height: number;
  objectFit: string;
  radii: [number, number, number, number];
  src: string;
  width: number;
  x: number;
  y: number;
}

interface BoxShadow {
  blur: number;
  color: string;
  spread: number;
  x: number;
  y: number;
}

interface Scene {
  background: string;
  boxes: SceneBox[];
  height: number;
  images: SceneImage[];
  padding: number;
  svgs: SceneSvg[];
  texts: SceneText[];
  width: number;
}

const PADDING = 32;
const SCALE = 2;

const SHADOW_PATTERN =
  /(rgba?\([^)]+\)|hsla?\([^)]+\))\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+(-?[\d.]+)px(?:\s+(-?[\d.]+)px)?/g;

export const parseBoxShadows = (value: string): BoxShadow[] => {
  if (!value || value === "none") {
    return [];
  }

  const shadows: BoxShadow[] = [];

  for (const match of value.matchAll(SHADOW_PATTERN)) {
    shadows.push({
      blur: Number(match[4]),
      color: match[1] ?? "transparent",
      spread: Number(match[5] ?? 0),
      x: Number(match[2]),
      y: Number(match[3])
    });
  }

  return shadows;
};

const isTransparent = (color: string): boolean =>
  color === "transparent" ||
  color === "rgba(0, 0, 0, 0)" ||
  color === "rgba(0,0,0,0)";

const resolveBackground = (element: HTMLElement): string => {
  let current: HTMLElement | null = element;

  while (current) {
    const color = getComputedStyle(current).backgroundColor;

    if (!isTransparent(color)) {
      return color;
    }

    current = current.parentElement;
  }

  return "rgb(255, 255, 255)";
};

/** Canvas rejects the line-height that `getComputedStyle().font` includes. */
const canvasFont = (style: CSSStyleDeclaration): string =>
  `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;

const px = (value: string): number => {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const radiiOf = (
  style: CSSStyleDeclaration
): [number, number, number, number] => [
  px(style.borderTopLeftRadius),
  px(style.borderTopRightRadius),
  px(style.borderBottomRightRadius),
  px(style.borderBottomLeftRadius)
];

const isHidden = (element: Element, style: CSSStyleDeclaration): boolean =>
  style.display === "none" ||
  style.visibility === "hidden" ||
  Number.parseFloat(style.opacity) === 0 ||
  element.classList.contains("sr-only");

const readBoxes = (root: HTMLElement, origin: DOMRect): SceneBox[] => {
  const boxes: SceneBox[] = [];
  const nodes = [root, ...root.querySelectorAll("*")];

  for (const node of nodes) {
    if (!(node instanceof HTMLElement)) {
      continue;
    }

    const style = getComputedStyle(node);

    if (isHidden(node, style)) {
      continue;
    }

    const rect = node.getBoundingClientRect();

    if (rect.width < 1 || rect.height < 1) {
      continue;
    }

    const background = isTransparent(style.backgroundColor)
      ? null
      : style.backgroundColor;
    const sides = [
      px(style.borderTopWidth),
      px(style.borderRightWidth),
      px(style.borderBottomWidth),
      px(style.borderLeftWidth)
    ];
    const uniform =
      sides.every((side) => side === sides[0]) && (sides[0] ?? 0) >= 0.5;
    const topOnly =
      !uniform && sides[0] >= 0.5 && sides.slice(1).every((side) => side < 0.5);
    const shadows = parseBoxShadows(style.boxShadow);

    if (!background && !uniform && !topOnly && shadows.length === 0) {
      continue;
    }

    boxes.push({
      background,
      border: uniform
        ? { color: style.borderTopColor, width: sides[0] ?? 0 }
        : null,
      dividerTop: topOnly
        ? { color: style.borderTopColor, width: sides[0] ?? 0 }
        : null,
      height: rect.height,
      radii: radiiOf(style),
      rings: shadows.filter(
        (shadow) =>
          shadow.blur === 0 &&
          shadow.x === 0 &&
          shadow.y === 0 &&
          shadow.spread > 0
      ),
      shadows: shadows.filter(
        (shadow) => !(shadow.blur === 0 && shadow.x === 0 && shadow.y === 0)
      ),
      width: rect.width,
      x: rect.left - origin.left,
      y: rect.top - origin.top
    });
  }

  return boxes;
};

const readTexts = (
  root: HTMLElement,
  origin: DOMRect,
  context: CanvasRenderingContext2D
): SceneText[] => {
  const texts: SceneText[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);

  while (walker.nextNode()) {
    const node = walker.currentNode;
    const text = node.textContent ?? "";
    const parent = node.parentElement;

    if (
      !text.trim() ||
      !(parent instanceof HTMLElement) ||
      parent.closest("svg")
    ) {
      continue;
    }

    const style = getComputedStyle(parent);

    if (isHidden(parent, style)) {
      continue;
    }

    const range = document.createRange();
    range.selectNodeContents(node);
    const rects = [...range.getClientRects()].filter(
      (rect) => rect.width > 0 && rect.height > 0
    );

    if (rects.length === 0) {
      continue;
    }

    context.font = canvasFont(style);

    if ("letterSpacing" in context) {
      context.letterSpacing = style.letterSpacing;
    }

    const lines =
      rects.length === 1
        ? [
            {
              text,
              x: (rects[0]?.left ?? 0) - origin.left,
              y: (rects[0]?.top ?? 0) - origin.top + (rects[0]?.height ?? 0) / 2
            }
          ]
        : layoutWrappedLines(context, text, rects, origin);

    if (lines.length === 0) {
      continue;
    }

    texts.push({
      color: style.color,
      font: canvasFont(style),
      letterSpacing: style.letterSpacing,
      lines
    });
  }

  return texts;
};

const layoutWrappedLines = (
  context: CanvasRenderingContext2D,
  text: string,
  rects: DOMRect[],
  origin: DOMRect
): SceneTextLine[] => {
  let rest = text;
  const lines: SceneTextLine[] = [];

  rects.forEach((rect, index) => {
    if (!rest) {
      return;
    }

    const isLast = index === rects.length - 1;
    let count = rest.length;

    if (!isLast) {
      while (
        count > 1 &&
        context.measureText(rest.slice(0, count)).width > rect.width + 0.5
      ) {
        count -= 1;
      }
    }

    lines.push({
      text: rest.slice(0, count),
      x: rect.left - origin.left,
      y: rect.top - origin.top + rect.height / 2
    });
    rest = rest.slice(count);
  });

  return lines;
};

const concretizeSvg = (live: Element, clone: Element) => {
  if (
    live instanceof SVGElement &&
    clone instanceof SVGElement &&
    live.tagName.toLowerCase() !== "svg"
  ) {
    const style = getComputedStyle(live);
    const painted = clone as SVGElement;
    painted.style.animation = "none";
    painted.style.fill = style.fill;
    painted.style.stroke = style.stroke;
    painted.style.strokeWidth = style.strokeWidth;
    painted.style.strokeLinecap = style.strokeLinecap;
    painted.style.strokeLinejoin = style.strokeLinejoin;
    painted.style.strokeDasharray = style.strokeDasharray;
    painted.style.strokeDashoffset = style.strokeDashoffset;
  }

  const liveChildren = [...live.children];
  const cloneChildren = [...clone.children];

  liveChildren.forEach((child, index) => {
    const next = cloneChildren[index];

    if (next) {
      concretizeSvg(child, next);
    }
  });
};

const readSvgs = (root: HTMLElement, origin: DOMRect): SceneSvg[] => {
  const svgs: SceneSvg[] = [];

  for (const svg of root.querySelectorAll("svg")) {
    const style = getComputedStyle(svg);

    if (isHidden(svg, style)) {
      continue;
    }

    const rect = svg.getBoundingClientRect();

    if (rect.width < 1 || rect.height < 1) {
      continue;
    }

    const clone = svg.cloneNode(true) as SVGSVGElement;
    concretizeSvg(svg, clone);
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.setAttribute("width", String(rect.width));
    clone.setAttribute("height", String(rect.height));
    clone.setAttribute("color", style.color);
    clone.style.color = style.color;

    svgs.push({
      height: rect.height,
      markup: new XMLSerializer().serializeToString(clone),
      width: rect.width,
      x: rect.left - origin.left,
      y: rect.top - origin.top
    });
  }

  return svgs;
};

const readImages = (root: HTMLElement, origin: DOMRect): SceneImage[] => {
  const images: SceneImage[] = [];

  for (const image of root.querySelectorAll("img")) {
    const style = getComputedStyle(image);
    const src = image.currentSrc || image.src;

    if (!src || isHidden(image, style)) {
      continue;
    }

    const rect = image.getBoundingClientRect();

    if (rect.width < 1 || rect.height < 1) {
      continue;
    }

    images.push({
      fallbackBg: image.dataset.captureFallbackBg ?? null,
      fallbackLabel: image.dataset.captureFallbackLabel ?? null,
      height: rect.height,
      objectFit: style.objectFit,
      radii: radiiOf(style),
      src,
      width: rect.width,
      x: rect.left - origin.left,
      y: rect.top - origin.top
    });
  }

  return images;
};

const readScene = (element: HTMLElement): Scene => {
  const origin = element.getBoundingClientRect();
  const width = Math.max(1, Math.round(origin.width));
  const height = Math.max(1, Math.round(origin.height));
  const measure = document.createElement("canvas").getContext("2d");

  if (!measure) {
    throw new Error("render");
  }

  return {
    background: resolveBackground(element),
    boxes: readBoxes(element, origin),
    height,
    images: readImages(element, origin),
    padding: PADDING,
    svgs: readSvgs(element, origin),
    texts: readTexts(element, origin, measure),
    width
  };
};

const traceRoundRect = (
  context: CanvasRenderingContext2D,
  box: Pick<SceneBox, "height" | "radii" | "width" | "x" | "y">,
  inset: number
) => {
  const radii = box.radii.map((radius) => Math.max(0, radius - inset));
  context.beginPath();
  context.roundRect(
    box.x + inset,
    box.y + inset,
    Math.max(0, box.width - inset * 2),
    Math.max(0, box.height - inset * 2),
    radii
  );
};

const paintBoxes = (context: CanvasRenderingContext2D, boxes: SceneBox[]) => {
  for (const box of boxes) {
    if (box.background) {
      context.save();
      const shadow = box.shadows[0];

      if (shadow) {
        context.shadowColor = shadow.color;
        context.shadowBlur = shadow.blur;
        context.shadowOffsetX = shadow.x;
        context.shadowOffsetY = shadow.y;
      }

      traceRoundRect(context, box, 0);
      context.fillStyle = box.background;
      context.fill();
      context.restore();
    }

    for (const ring of box.rings) {
      traceRoundRect(context, box, ring.spread / 2);
      context.strokeStyle = ring.color;
      context.lineWidth = ring.spread;
      context.stroke();
    }

    if (box.border) {
      traceRoundRect(context, box, box.border.width / 2);
      context.strokeStyle = box.border.color;
      context.lineWidth = box.border.width;
      context.stroke();
    }

    if (box.dividerTop) {
      context.fillStyle = box.dividerTop.color;
      context.fillRect(box.x, box.y, box.width, box.dividerTop.width);
    }
  }
};

const loadImage = (
  src: string,
  crossOrigin?: "anonymous"
): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    if (crossOrigin) {
      image.crossOrigin = crossOrigin;
    }
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("render"));
    image.src = src;
  });

const isHttpUrl = (src: string): boolean => /^https?:\/\//i.test(src);

/**
 * Adds a cache-busting query parameter for cross-origin CORS retries: when a
 * live `<img>` previously cached a response without `crossorigin="anonymous"`,
 * browsers can reject a subsequent CORS `<img>` read of the exact same URL.
 */
export const appendCorsCacheBuster = (src: string): string => {
  if (!isHttpUrl(src)) {
    return src;
  }

  try {
    const url = new URL(src);
    url.searchParams.set("hey_cors", "1");
    return url.toString();
  } catch {
    return src;
  }
};

const isCrossOriginHttp = (src: string): boolean => {
  if (!isHttpUrl(src) || typeof window === "undefined") {
    return false;
  }

  try {
    return new URL(src).origin !== window.location.origin;
  } catch {
    return false;
  }
};

/**
 * Loads an image without tainting the canvas.
 *
 * Uses `<img crossorigin="anonymous">` first because it is governed by CSP
 * `img-src` (`https:`), whereas `fetch(..., { mode: "cors" })` is blocked by
 * `connect-src` for third-party icon hosts like `raw.githubusercontent.com`.
 */
const loadCanvasSafeImage = async (
  src: string
): Promise<{ bitmap: HTMLImageElement; revoke?: () => void } | null> => {
  const crossOrigin = isCrossOriginHttp(src) ? "anonymous" : undefined;

  try {
    const bitmap = await loadImage(src, crossOrigin);
    if (bitmap.naturalWidth >= 1 && bitmap.naturalHeight >= 1) {
      return { bitmap };
    }
  } catch {
    // Retry cross-origin URLs with a cache buster in case the live `<img>`
    // populated the HTTP cache with a non-CORS response.
    if (crossOrigin) {
      const busted = appendCorsCacheBuster(src);
      if (busted !== src) {
        try {
          const bitmap = await loadImage(busted, "anonymous");
          if (bitmap.naturalWidth >= 1 && bitmap.naturalHeight >= 1) {
            return { bitmap };
          }
        } catch {
          // Fall through to fetch fallback.
        }
      }
    }
  }

  try {
    const response = await fetch(src, { mode: "cors" });

    if (!response.ok) {
      return null;
    }

    let blob = await response.blob();
    if (
      /\.svg(\?|$)/i.test(src) &&
      blob.type &&
      !blob.type.includes("image/svg+xml")
    ) {
      blob = new Blob([blob], { type: "image/svg+xml" });
    }

    const url = URL.createObjectURL(blob);

    try {
      const bitmap = await loadImage(url);
      if (bitmap.naturalWidth < 1 || bitmap.naturalHeight < 1) {
        URL.revokeObjectURL(url);
        return null;
      }

      return { bitmap, revoke: () => URL.revokeObjectURL(url) };
    } catch {
      URL.revokeObjectURL(url);
      return null;
    }
  } catch {
    return null;
  }
};

const paintFallbackBadge = (
  context: CanvasRenderingContext2D,
  sceneImage: SceneImage
) => {
  if (!sceneImage.fallbackBg || !sceneImage.fallbackLabel) {
    return;
  }

  context.save();
  traceRoundRect(
    context,
    {
      height: sceneImage.height,
      radii: sceneImage.radii,
      width: sceneImage.width,
      x: sceneImage.x,
      y: sceneImage.y
    },
    0
  );
  context.fillStyle = sceneImage.fallbackBg;
  context.fill();
  context.fillStyle = "rgb(255, 255, 255)";
  context.font = `600 ${Math.max(8, Math.round(sceneImage.height * 0.56))}px system-ui, -apple-system, sans-serif`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(
    sceneImage.fallbackLabel,
    sceneImage.x + sceneImage.width / 2,
    sceneImage.y + sceneImage.height / 2 + 0.5
  );
  context.restore();
};

const paintSvgs = async (
  context: CanvasRenderingContext2D,
  svgs: SceneSvg[]
) => {
  for (const svg of svgs) {
    const url = URL.createObjectURL(
      new Blob([svg.markup], { type: "image/svg+xml;charset=utf-8" })
    );

    try {
      const image = await loadImage(url);
      context.drawImage(image, svg.x, svg.y, svg.width, svg.height);
    } catch {
      // A missing icon should not drop the rest of the receipt.
    } finally {
      URL.revokeObjectURL(url);
    }
  }
};

const paintImages = async (
  context: CanvasRenderingContext2D,
  images: SceneImage[]
) => {
  for (const sceneImage of images) {
    const loaded = await loadCanvasSafeImage(sceneImage.src);

    if (!loaded) {
      paintFallbackBadge(context, sceneImage);
      continue;
    }

    try {
      const { bitmap } = loaded;
      const scale =
        sceneImage.objectFit === "contain"
          ? Math.min(
              sceneImage.width / bitmap.naturalWidth,
              sceneImage.height / bitmap.naturalHeight
            )
          : Math.max(
              sceneImage.width / bitmap.naturalWidth,
              sceneImage.height / bitmap.naturalHeight
            );
      const drawWidth = bitmap.naturalWidth * scale;
      const drawHeight = bitmap.naturalHeight * scale;

      context.save();
      traceRoundRect(
        context,
        {
          height: sceneImage.height,
          radii: sceneImage.radii,
          width: sceneImage.width,
          x: sceneImage.x,
          y: sceneImage.y
        },
        0
      );
      context.clip();
      context.drawImage(
        bitmap,
        sceneImage.x + (sceneImage.width - drawWidth) / 2,
        sceneImage.y + (sceneImage.height - drawHeight) / 2,
        drawWidth,
        drawHeight
      );
      context.restore();
    } catch {
      paintFallbackBadge(context, sceneImage);
    } finally {
      loaded.revoke?.();
    }
  }
};

const paintTexts = (context: CanvasRenderingContext2D, texts: SceneText[]) => {
  for (const block of texts) {
    context.save();
    context.font = block.font;
    context.fillStyle = block.color;
    context.textAlign = "left";
    context.textBaseline = "middle";

    if ("letterSpacing" in context) {
      context.letterSpacing = block.letterSpacing;
    }

    for (const line of block.lines) {
      context.fillText(line.text, line.x, line.y);
    }

    context.restore();
  }
};

const paintScene = async (scene: Scene): Promise<Blob> => {
  const fullWidth = scene.width + scene.padding * 2;
  const fullHeight = scene.height + scene.padding * 2;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(fullWidth * SCALE);
  canvas.height = Math.round(fullHeight * SCALE);
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("render");
  }

  context.scale(SCALE, SCALE);
  context.fillStyle = scene.background;
  context.fillRect(0, 0, fullWidth, fullHeight);
  context.translate(scene.padding, scene.padding);
  paintBoxes(context, scene.boxes);
  await paintImages(context, scene.images);
  await paintSvgs(context, scene.svgs);
  paintTexts(context, scene.texts);

  const blob = await new Promise<Blob | null>((resolve, reject) => {
    try {
      canvas.toBlob((next) => resolve(next), "image/png");
    } catch (error) {
      reject(error);
    }
  });

  if (!blob) {
    throw new Error("render");
  }

  return blob;
};

/** Reads layout immediately, then paints. Safe to call before a loading state repaints the screen. */
export const captureElementPng = (element: HTMLElement): Promise<Blob> => {
  const scene = readScene(element);
  return paintScene(scene);
};
