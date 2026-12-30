const loadImage = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("render"));
    image.src = src;
  });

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

const drawSvg = async (
  context: CanvasRenderingContext2D,
  svg: SVGSVGElement,
  origin: DOMRect
) => {
  const box = svg.getBoundingClientRect();
  const clone = svg.cloneNode(true) as SVGSVGElement;
  const color = getComputedStyle(svg).color;

  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(box.width));
  clone.setAttribute("height", String(box.height));
  clone.setAttribute("color", color);
  clone.style.color = color;

  const markup = new XMLSerializer().serializeToString(clone);
  const url = URL.createObjectURL(
    new Blob([markup], { type: "image/svg+xml;charset=utf-8" })
  );

  try {
    const image = await loadImage(url);
    context.drawImage(
      image,
      box.left - origin.left,
      box.top - origin.top,
      box.width,
      box.height
    );
  } finally {
    URL.revokeObjectURL(url);
  }
};

/**
 * `style.font` is empty as soon as a longhand the shorthand cannot hold is set
 * (`tabular-nums` is one), and the canvas then falls back to its own typeface.
 */
const canvasFont = (style: CSSStyleDeclaration): string =>
  `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;

/**
 * Chips and the marks inside them. They opt in with `data-shot-pill`, whose
 * value, when set, is the colour of the outline around the pill. The letter in
 * `data-shot-letter` stands in for a logo whose host allows no cross-origin
 * read; a logo that can be read is drawn over it.
 */
const drawPills = (
  context: CanvasRenderingContext2D,
  element: HTMLElement,
  origin: DOMRect
) => {
  for (const node of element.querySelectorAll<HTMLElement>(
    "[data-shot-pill]"
  )) {
    const box = node.getBoundingClientRect();

    if (box.width < 2) {
      continue;
    }

    const radius = box.height / 2;
    const left = box.left - origin.left;
    const centerY = box.top - origin.top + radius;

    context.beginPath();
    context.arc(left + radius, centerY, radius, Math.PI / 2, Math.PI * 1.5);
    context.arc(
      left + box.width - radius,
      centerY,
      radius,
      -Math.PI / 2,
      Math.PI / 2
    );
    context.closePath();

    if (node.dataset.shotPill) {
      context.lineWidth = 3;
      context.strokeStyle = node.dataset.shotPill;
      context.stroke();
    }

    const style = getComputedStyle(node);
    context.fillStyle = style.backgroundColor;
    context.fill();

    if (node.dataset.shotLetter) {
      context.save();
      context.font = canvasFont(style);
      context.fillStyle = style.color;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(
        node.dataset.shotLetter,
        left + box.width / 2,
        centerY + 0.5
      );
      context.restore();
    }
  }
};

const drawAccent = (
  context: CanvasRenderingContext2D,
  element: HTMLElement,
  origin: DOMRect
) => {
  for (const node of element.querySelectorAll("*")) {
    if (!(node instanceof HTMLElement)) {
      continue;
    }

    const style = getComputedStyle(node);
    const width = Number.parseFloat(style.borderLeftWidth);

    if (!(width >= 2) || isTransparent(style.borderLeftColor)) {
      continue;
    }

    const box = node.getBoundingClientRect();
    context.fillStyle = style.borderLeftColor;
    context.fillRect(
      box.left - origin.left,
      box.top - origin.top,
      width,
      box.height
    );
  }
};

const drawText = (
  context: CanvasRenderingContext2D,
  element: HTMLElement,
  origin: DOMRect
) => {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);

  while (walker.nextNode()) {
    const node = walker.currentNode;
    const text = node.textContent ?? "";

    if (!text.trim() || !(node.parentElement instanceof HTMLElement)) {
      continue;
    }

    const parent = node.parentElement;
    const style = getComputedStyle(parent);
    const range = document.createRange();
    range.selectNodeContents(node);
    const box = range.getBoundingClientRect();
    const parentBox = parent.getBoundingClientRect();

    context.save();
    context.font = canvasFont(style);
    context.fillStyle = style.color;
    context.textBaseline = "top";

    if ("letterSpacing" in context) {
      context.letterSpacing = style.letterSpacing;
    }

    const overflows =
      parent.scrollWidth > parent.clientWidth + 1 ||
      parent.scrollHeight > parent.clientHeight + 1;

    if (overflows) {
      context.beginPath();
      context.rect(
        parentBox.left - origin.left,
        parentBox.top - origin.top,
        parentBox.width,
        parentBox.height
      );
      context.clip();
    }

    context.fillText(text, box.left - origin.left, box.top - origin.top);
    context.restore();
  }
};

/** A slow host must not hold the share up; its picture is left out instead. */
const PHOTO_TIMEOUT_MS = 8000;

const COINBASE_LOGO_PATTERN =
  /^https:\/\/api\.coinbase\.com\/v1\/tokenized-stocks\/images\/([A-Za-z0-9.-]{1,16})\.png$/;

/**
 * Coinbase lets only its own site read its logos, so a canvas has to take them
 * from this origin (`public/stock-logo.php`).
 */
export const readableImageUrl = (src: string): string => {
  const symbol = src.match(COINBASE_LOGO_PATTERN)?.[1];

  return symbol ? `/stock-logo/${symbol}.png` : src;
};

const drawPhotos = async (
  context: CanvasRenderingContext2D,
  element: HTMLElement,
  origin: DOMRect
) => {
  const images = [...element.querySelectorAll("img")];
  // The ring and the list show the same logos; each is fetched once, together.
  const bitmaps = new Map<string, Promise<ImageBitmap | null>>();
  const load = async (src: string): Promise<ImageBitmap | null> => {
    try {
      const response = await fetch(readableImageUrl(src), {
        mode: "cors",
        signal: AbortSignal.timeout(PHOTO_TIMEOUT_MS)
      });

      return response.ok
        ? await createImageBitmap(await response.blob())
        : null;
    } catch {
      return null;
    }
  };

  for (const image of images) {
    const src = image.currentSrc || image.src;

    if (src && !bitmaps.has(src)) {
      bitmaps.set(src, load(src));
    }
  }

  for (const image of images) {
    const box = image.getBoundingClientRect();
    const src = image.currentSrc || image.src;

    if (!src || box.width < 2) {
      continue;
    }

    try {
      const bitmap = await bitmaps.get(src);

      if (!bitmap) {
        continue;
      }

      const x = box.left - origin.left;
      const y = box.top - origin.top;
      const radius = Math.min(box.width, box.height) / 2;

      context.save();
      context.beginPath();
      context.arc(x + radius, y + radius, radius, 0, Math.PI * 2);
      context.clip();

      // A logo can be transparent: cover the letter that stood in for it.
      const mark = image.closest<HTMLElement>("[data-shot-letter]");
      if (mark) {
        context.fillStyle = getComputedStyle(mark).backgroundColor;
        context.fillRect(x, y, box.width, box.height);
      }

      context.drawImage(bitmap, x, y, box.width, box.height);
      context.restore();
    } catch {}
  }
};

export const renderElementToPngBlob = async (
  element: HTMLElement
): Promise<Blob> => {
  const origin = element.getBoundingClientRect();
  const width = Math.max(1, Math.round(origin.width));
  const height = Math.max(1, Math.round(origin.height));
  const scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("render");
  }

  context.scale(scale, scale);
  context.fillStyle = resolveBackground(element);
  context.fillRect(0, 0, width, height);
  drawAccent(context, element, origin);

  const svg = element.querySelector("svg");

  if (svg) {
    await drawSvg(context, svg, origin);
  }

  drawPills(context, element, origin);
  await drawPhotos(context, element, origin);
  drawText(context, element, origin);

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

const copyElementAsPng = async (element: HTMLElement): Promise<void> => {
  if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
    throw new Error("clipboard");
  }

  const blobPromise = renderElementToPngBlob(element);

  try {
    await navigator.clipboard.write([
      new ClipboardItem({ "image/png": blobPromise })
    ]);
  } catch {
    const blob = await blobPromise;

    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
  }
};

export default copyElementAsPng;
