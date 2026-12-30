import {
  isHeicImageBuffer,
  shouldAttemptHeicConversion
} from "@/helpers/isHeicImage";

const JPEG_QUALITY = 0.82;
const UPLOAD_JPEG_QUALITY = 0.92;
const MAX_DISPLAY_EDGE_PX = 2000;
const MAX_UPLOAD_EDGE_PX = 6000;

const convertedSrcCache = new Map<string, string>();
const inflight = new Map<string, Promise<string | null>>();

/**
 * HEIC support costs a ~750 KB gzip decoder chunk, loaded only when an image
 * fails to decode. Before changing that path (server-side conversion, dropping
 * the fallback) we need to know whether it ever runs in the field, and whether
 * the browser handled the file natively. One event per page load keeps this
 * from flooding analytics during a scroll full of HEIC tiles.
 */
let reportedDisplayConversion = false;

type HeicOutcome = "converted" | "failed" | "native";

const reportHeicConversion = (
  source: "display" | "upload",
  outcome: HeicOutcome,
  startedAt: number,
  bytes: number
): void => {
  if (source === "display") {
    if (reportedDisplayConversion) {
      return;
    }

    reportedDisplayConversion = true;
  }

  if (typeof umami === "undefined") {
    return;
  }

  try {
    umami.track("media_heic", {
      bytes,
      mode: source,
      ms: Math.round(performance.now() - startedAt),
      outcome
    });
  } catch {
    //
  }
};

export const resetHeicTelemetryForTests = (): void => {
  reportedDisplayConversion = false;
};

/**
 * `heic-to` and `heic-to/csp` ship the same converter (identical string and
 * numeric constants) compiled with a different minifier seed. The app runs a
 * strict CSP, so bind to the CSP entry directly and stop bundling ~3 MB twice.
 */
const loadHeicTo = () => import("heic-to/csp");

const replaceFileExtension = (name: string, extension: string): string => {
  if (!name || name.startsWith(".")) {
    return `image.${extension}`;
  }

  return name.replace(/\.[^.]+$/, `.${extension}`);
};

const probeObjectUrl = (url: string): Promise<boolean> =>
  new Promise((resolve) => {
    if (typeof Image === "undefined") {
      resolve(false);
      return;
    }

    const image = new Image();
    image.onload = () => {
      resolve(image.naturalWidth > 0);
    };
    image.onerror = () => {
      resolve(false);
    };
    image.src = url;
  });

const canvasToJpegBlob = async (
  width: number,
  height: number,
  draw: (context: CanvasRenderingContext2D) => void,
  quality: number
): Promise<Blob | null> => {
  if (typeof OffscreenCanvas === "function") {
    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext("2d");

    if (!context) {
      return null;
    }

    draw(context as unknown as CanvasRenderingContext2D);
    return canvas.convertToBlob({ quality, type: "image/jpeg" });
  }

  if (typeof document === "undefined") {
    return null;
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");

  if (!context) {
    return null;
  }

  draw(context);

  return await new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/jpeg", quality);
  });
};

const rasterizeBitmapToJpeg = async (
  bitmap: ImageBitmap,
  maxEdgePx: number,
  quality: number
): Promise<Blob | null> => {
  const scale = Math.min(1, maxEdgePx / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  try {
    return await canvasToJpegBlob(
      width,
      height,
      (context) => {
        context.drawImage(bitmap, 0, 0, width, height);
      },
      quality
    );
  } finally {
    bitmap.close();
  }
};

const convertHeicBlobToJpeg = async (
  blob: Blob,
  options?: { maxEdgePx?: number; quality?: number }
): Promise<Blob | null> => {
  const quality = options?.quality ?? JPEG_QUALITY;
  const maxEdgePx = options?.maxEdgePx ?? MAX_DISPLAY_EDGE_PX;

  try {
    const { heicTo } = await loadHeicTo();

    try {
      const bitmap = await heicTo({ blob, type: "bitmap" });
      const rasterized = await rasterizeBitmapToJpeg(
        bitmap,
        maxEdgePx,
        quality
      );

      if (rasterized) {
        return rasterized;
      }
    } catch {
      // Fall through to the library's JPEG encoder.
    }

    return await heicTo({
      blob,
      quality,
      type: "image/jpeg"
    });
  } catch {
    // Conversion is unavailable in this browser — the caller keeps the
    // original source so the post still renders.
    return null;
  }
};

export const peekConvertedImageSrc = (
  src: string | undefined | null
): string | undefined => {
  if (!src) {
    return undefined;
  }

  return convertedSrcCache.get(src);
};

export const resetConvertedImageSrcCache = (): void => {
  convertedSrcCache.clear();
  inflight.clear();
};

const readHeaderBytes = async (src: string): Promise<Uint8Array | null> => {
  // Ask for the ftyp box only. Servers that ignore Range still stream the
  // whole file, so read one chunk and cancel instead of buffering it.
  const response = await fetch(src, { headers: { Range: "bytes=0-15" } });

  if (!response.ok) {
    return null;
  }

  const body = response.body;

  if (!body) {
    const buffer = await response.arrayBuffer();

    return new Uint8Array(buffer.slice(0, 16));
  }

  const reader = body.getReader();

  try {
    const { value } = await reader.read();

    return value ? value.slice(0, 16) : null;
  } finally {
    void reader.cancel().catch(() => undefined);
  }
};

/**
 * HEIC conversion decodes a multi-megabyte image, so run one at a time instead
 * of letting every broken tile start work during a scroll.
 */
const MAX_CONCURRENT_CONVERSIONS = 1;
let activeConversions = 0;
const conversionWaiters: Array<() => void> = [];

const acquireConversionSlot = async (): Promise<void> => {
  if (activeConversions >= MAX_CONCURRENT_CONVERSIONS) {
    await new Promise<void>((resolve) => {
      conversionWaiters.push(resolve);
    });
  }

  activeConversions += 1;
};

const releaseConversionSlot = (): void => {
  activeConversions -= 1;
  conversionWaiters.shift()?.();
};

const convertHeicSrc = async (src: string): Promise<string | null> => {
  if (!shouldAttemptHeicConversion(src)) {
    return null;
  }

  const startedAt = performance.now();
  const header = await readHeaderBytes(src);

  if (!header || !isHeicImageBuffer(header)) {
    return null;
  }

  await acquireConversionSlot();

  try {
    return await convertHeicSrcBytes(src, startedAt);
  } finally {
    releaseConversionSlot();
  }
};

const convertHeicSrcBytes = async (
  src: string,
  startedAt: number
): Promise<string | null> => {
  const response = await fetch(src);

  if (!response.ok) {
    reportHeicConversion("display", "failed", startedAt, 0);
    return null;
  }

  const blob = await response.blob();

  const typedBlob = blob.slice(0, blob.size, "image/heic");
  const typedUrl = URL.createObjectURL(typedBlob);

  if (await probeObjectUrl(typedUrl)) {
    // Safari decodes HEIC natively; the decoder chunk is never fetched.
    reportHeicConversion("display", "native", startedAt, blob.size);
    convertedSrcCache.set(src, typedUrl);
    return typedUrl;
  }

  URL.revokeObjectURL(typedUrl);

  const jpeg = await convertHeicBlobToJpeg(blob);

  if (!jpeg) {
    reportHeicConversion("display", "failed", startedAt, blob.size);
    return null;
  }

  reportHeicConversion("display", "converted", startedAt, blob.size);

  const jpegUrl = URL.createObjectURL(jpeg);
  convertedSrcCache.set(src, jpegUrl);
  return jpegUrl;
};

export const resolveBrowserDisplayableImageSrc = async (
  src: string
): Promise<string | null> => {
  const cached = convertedSrcCache.get(src);

  if (cached) {
    return cached;
  }

  const pending = inflight.get(src);

  if (pending) {
    return pending;
  }

  const task = convertHeicSrc(src).catch(() => null);
  inflight.set(src, task);

  try {
    return await task;
  } finally {
    inflight.delete(src);
  }
};

export const convertHeicFileIfNeeded = async (file: File): Promise<File> => {
  const startedAt = performance.now();
  const header = new Uint8Array(await file.slice(0, 16).arrayBuffer());

  if (!isHeicImageBuffer(header)) {
    return file;
  }

  const jpeg = await convertHeicBlobToJpeg(file, {
    maxEdgePx: MAX_UPLOAD_EDGE_PX,
    quality: UPLOAD_JPEG_QUALITY
  });

  if (!jpeg) {
    reportHeicConversion("upload", "failed", startedAt, file.size);
    throw new Error("HEIC_CONVERT_FAILED");
  }

  reportHeicConversion("upload", "converted", startedAt, file.size);

  return new File([jpeg], replaceFileExtension(file.name, "jpg"), {
    lastModified: file.lastModified,
    type: "image/jpeg"
  });
};
