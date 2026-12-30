import { MAX_CHAT_ATTACHMENT_BYTES } from "./chatClient";

/** Image types the inbox makes a thumbnail for and Hey draws inline. */
const INLINE_IMAGE_TYPES: Record<string, string> = {
  gif: "image/gif",
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp"
};
const INLINE_IMAGE_MIME = new Set(Object.values(INLINE_IMAGE_TYPES));

/**
 * The inbox caps a thumbnail at 12,500 characters, and the thumbnail,
 * caption and file name share 13,000 bytes of the native message. Aim well
 * below so an ordinary caption still fits.
 */
const PREVIEW_TARGET_CHARS = 6000;
const PREVIEW_MAX_CHARS = 12_500;
const PREVIEW_ENVELOPE_BYTES = 13_000;
const PREVIEW_SIZES = [160, 128, 96, 72] as const;
const PREVIEW_QUALITIES = [0.7, 0.5, 0.35] as const;
const MAX_FILE_NAME_BYTES = 255;

export interface ChatAttachmentDraft {
  file: File;
  fileName: string;
  /** A `data:image/jpeg;base64` thumbnail sent with an image. */
  imagePreview?: string;
  isImage: boolean;
  /** An object URL for the sender's own preview; revoke when done. */
  localUrl?: string;
}

export type ChatAttachmentProblem = "empty" | "tooLarge";

const encoder = new TextEncoder();
const byteLength = (value: string) => encoder.encode(value).length;

/** The inbox allows at most 255 bytes; keep the extension when trimming. */
export const chatFileNameOf = (name: string): string => {
  const clean =
    Array.from(name, (char) => {
      const code = char.codePointAt(0) ?? 0;

      return char === "/" || char === "\\" || code < 32 || code === 127
        ? "_"
        : char;
    })
      .join("")
      .trim() || "file";

  if (byteLength(clean) <= MAX_FILE_NAME_BYTES) {
    return clean;
  }

  const dot = clean.lastIndexOf(".");
  const extension = dot > 0 && clean.length - dot <= 10 ? clean.slice(dot) : "";
  let stem = clean.slice(0, clean.length - extension.length);

  while (stem && byteLength(stem + extension) > MAX_FILE_NAME_BYTES) {
    stem = Array.from(stem).slice(0, -1).join("");
  }

  return stem + extension;
};

const extensionOf = (name: string) =>
  name.slice(name.lastIndexOf(".") + 1).toLowerCase();

/** Only plain raster images are drawn inline; everything else downloads. */
export const isInlineChatImage = (name: string, type?: string): boolean =>
  type ? INLINE_IMAGE_MIME.has(type) : extensionOf(name) in INLINE_IMAGE_TYPES;

/** The type to give downloaded bytes, so an image can be shown — never SVG or HTML. */
export const chatImageMimeOf = (name: string): null | string =>
  INLINE_IMAGE_TYPES[extensionOf(name)] ?? null;

export const chatAttachmentProblemOf = (
  file: Blob
): ChatAttachmentProblem | null =>
  file.size === 0
    ? "empty"
    : file.size > MAX_CHAT_ATTACHMENT_BYTES
      ? "tooLarge"
      : null;

const drawThumbnail = async (file: File): Promise<string | undefined> => {
  if (typeof createImageBitmap !== "function") {
    return undefined;
  }

  const bitmap = await createImageBitmap(file);

  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");

    if (!context) {
      return undefined;
    }

    let fallback: string | undefined;

    for (const size of PREVIEW_SIZES) {
      const scale = Math.min(1, size / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      // JPEG has no alpha: paint transparent images on white.
      context.fillStyle = "white";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

      for (const quality of PREVIEW_QUALITIES) {
        const url = canvas.toDataURL("image/jpeg", quality);

        if (url.length <= PREVIEW_TARGET_CHARS) {
          return url;
        }

        if (url.length <= PREVIEW_MAX_CHARS) {
          fallback ??= url;
        }
      }
    }

    return fallback;
  } finally {
    bitmap.close();
  }
};

export const createChatAttachmentDraft = async (
  file: File
): Promise<ChatAttachmentDraft> => {
  const isImage = isInlineChatImage(file.name, file.type);
  const imagePreview = isImage
    ? await drawThumbnail(file).catch(() => undefined)
    : undefined;

  return {
    file,
    fileName: chatFileNameOf(file.name),
    imagePreview,
    isImage,
    ...(isImage ? { localUrl: URL.createObjectURL(file) } : {})
  };
};

export const revokeChatAttachmentDraft = (
  draft: ChatAttachmentDraft | null | undefined
): void => {
  if (draft?.localUrl) {
    URL.revokeObjectURL(draft.localUrl);
  }
};

/**
 * The thumbnail if it still fits beside this caption and name; otherwise the
 * file goes without one rather than being refused.
 */
export const chatPreviewThatFits = (
  preview: string | undefined,
  caption: string,
  fileName: string
): string | undefined =>
  preview &&
  preview.length <= PREVIEW_MAX_CHARS &&
  preview.length +
    byteLength(JSON.stringify(caption)) +
    byteLength(JSON.stringify(fileName)) <=
    PREVIEW_ENVELOPE_BYTES
    ? preview
    : undefined;

/** Only a well-formed raster `data:` thumbnail is ever put in an `<img>`. */
export const isSafeChatPreview = (value: unknown): value is string =>
  typeof value === "string" &&
  value.length <= PREVIEW_MAX_CHARS &&
  /^data:image\/(?:gif|jpeg|png|webp);base64,[a-zA-Z0-9+/=]+$/.test(value);

export const formatChatFileSize = (bytes: number, locale?: string): string => {
  const format = (value: number, unit: string) =>
    `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value)} ${unit}`;

  if (bytes < 1024) {
    return format(bytes, "B");
  }

  if (bytes < 1024 * 1024) {
    return format(Math.ceil(bytes / 1024), "KB");
  }

  return format(bytes / (1024 * 1024), "MB");
};
