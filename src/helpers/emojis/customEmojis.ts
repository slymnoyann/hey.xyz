import type { Emoji } from "@/types/misc";

/** Local custom emoji assets shown in the picker (Discord-style stickers). */
const CUSTOM_EMOJIS: Emoji[] = [
  {
    aliases: ["pink_blossom", "pink_flower", "blossom_pink"],
    category: "Smileys & Emotion",
    categoryKey: "smileysEmotion",
    description: "pink blossom",
    emoji: ":pink_blossom:",
    tags: ["flower", "pink", "cute", "blossom", "kawaii"],
    url: "/emojis/custom/pink-blossom.webp"
  }
];

const CUSTOM_EMOJI_BY_SHORTCODE = new Map(
  CUSTOM_EMOJIS.map((emoji) => [emoji.emoji, emoji])
);

const CUSTOM_EMOJI_BY_ALIAS = new Map(
  CUSTOM_EMOJIS.flatMap((emoji) =>
    emoji.aliases.map((alias) => [alias, emoji] as const)
  )
);

export const CUSTOM_EMOJI_SHORTCODE_PATTERN = /:([a-z0-9_]+):/g;

/** The rendered image's alt text: `pink_blossom` → `pink-blossom`. */
const toAltText = (alias: string): string => alias.replace(/_/g, "-");

/**
 * Copying a rendered post copies each sticker's alt text, so posts were
 * published with a bare `pink-blossom` where the logo should be. Those words
 * turn back into the shortcode so they render as the logo again. A path
 * (`/pink-blossom.webp`), an image alt (`[pink-blossom]`) or a longer slug
 * (`pink-blossom-shop`) is left alone.
 */
const CUSTOM_EMOJI_ALT_TEXT_PATTERN = new RegExp(
  `(?<![/\\[\\-_])(${CUSTOM_EMOJIS.map((emoji) =>
    toAltText(emoji.aliases[0] ?? "")
  )
    .filter(Boolean)
    .join("|")})(?!\\.[a-z0-9]|[\\]\\-_/])`,
  "gi"
);

const hasCustomEmojiAltText = (content: string): boolean =>
  CUSTOM_EMOJIS.some((emoji) =>
    content.toLowerCase().includes(toAltText(emoji.aliases[0] ?? "\u0000"))
  );

/** Turn pasted alt text (`pink-blossom`) back into `:pink_blossom:`. */
export const restoreCustomEmojiAltText = (content: string): string =>
  hasCustomEmojiAltText(content)
    ? content.replace(
        CUSTOM_EMOJI_ALT_TEXT_PATTERN,
        (match) => `:${match.toLowerCase().replace(/-/g, "_")}:`
      )
    : content;

/** True when the text may hold a sticker, as a shortcode or as pasted alt. */
export const mayContainCustomEmoji = (content: string): boolean =>
  content.includes(":") ||
  content.includes("\uFF1A") ||
  hasCustomEmojiAltText(content);

/** The shortcode a rendered sticker image stands for, for its alt text. */
export const getCustomEmojiShortcodeForSrc = (
  src: string
): string | undefined => {
  let pathname = src;

  try {
    pathname = new URL(src, "https://hey.local").pathname;
  } catch {
    // keep the raw value
  }

  return CUSTOM_EMOJIS.find((emoji) => emoji.url === pathname)?.emoji;
};

export const getCustomEmojiByShortcode = (
  shortcode: string
): Emoji | undefined => CUSTOM_EMOJI_BY_SHORTCODE.get(shortcode);

export const getCustomEmojiByAlias = (alias: string): Emoji | undefined =>
  CUSTOM_EMOJI_BY_ALIAS.get(alias);

export const isCustomEmojiSrc = (src: string): boolean => {
  if (!src) {
    return false;
  }

  if (src.startsWith("/emojis/custom/")) {
    return true;
  }

  try {
    const pathname = new URL(src, "https://hey.local").pathname;
    return pathname.startsWith("/emojis/custom/");
  } catch {
    return false;
  }
};

/** Normalize Lens/remark escaping so `:pink\_blossom:` still matches. */
export const normalizeCustomEmojiContent = (content: string): string =>
  restoreCustomEmojiAltText(content)
    // remark/Lens may escape underscores in shortcodes
    .replace(/\\_/g, "_")
    // fullwidth colon variants
    .replace(/\uFF1A/g, ":")
    // Strip zero-width / bidi marks that break shortcode matching
    .replace(/[\u200B-\u200D\uFEFF\u2060]/g, "");

/** Expand `:name:` shortcodes to markdown images for Markup rendering. */
export const expandCustomEmojiShortcodes = (content: string): string => {
  if (!mayContainCustomEmoji(content)) {
    return content;
  }

  const normalized = normalizeCustomEmojiContent(content);

  return normalized.replace(CUSTOM_EMOJI_SHORTCODE_PATTERN, (match, alias) => {
    const emoji = getCustomEmojiByAlias(alias as string);

    if (!emoji?.url) {
      return match;
    }

    // Avoid underscores in alt so emphasis parsers never split the image token
    // when it sits inside **bold** / _italic_ runs.
    const safeAlt = (emoji.aliases[0] ?? "emoji").replace(/_/g, "-");
    return `![${safeAlt}](${emoji.url})`;
  });
};

export const mergeCustomEmojis = (emojis: Emoji[]): Emoji[] => {
  if (CUSTOM_EMOJIS.length === 0) {
    return emojis;
  }

  const seen = new Set(CUSTOM_EMOJIS.map((emoji) => emoji.emoji));
  const rest = emojis.filter((emoji) => !seen.has(emoji.emoji));

  return [...CUSTOM_EMOJIS, ...rest];
};
