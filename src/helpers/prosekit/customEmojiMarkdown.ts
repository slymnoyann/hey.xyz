import {
  CUSTOM_EMOJI_SHORTCODE_PATTERN,
  getCustomEmojiByAlias,
  mayContainCustomEmoji,
  normalizeCustomEmojiContent
} from "@/helpers/emojis/customEmojis";

const escapeHtml = (text: string): string =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const replaceShortcodesWithComposerHtml = (text: string): string => {
  const normalized = normalizeCustomEmojiContent(text);

  if (!normalized.includes(":")) {
    return normalized;
  }

  return normalized.replace(CUSTOM_EMOJI_SHORTCODE_PATTERN, (match, alias) => {
    const emoji = getCustomEmojiByAlias(alias as string);

    if (!emoji?.url) {
      return match;
    }

    return buildCustomEmojiComposerHtml(alias as string);
  });
};

export const formatCustomEmojiMarkdown = (alias: string): string =>
  `:${alias}:`;

const buildCustomEmojiComposerHtml = (alias: string): string => {
  const emoji = getCustomEmojiByAlias(alias);

  if (!emoji?.url) {
    return formatCustomEmojiMarkdown(alias);
  }

  const safeAlias = escapeHtml(alias);
  const safeSrc = escapeHtml(emoji.url);
  const safeAlt = escapeHtml(emoji.description);

  return `<span contenteditable="false" data-custom-emoji="${safeAlias}" class="inline-flex align-middle"><img alt="${safeAlt}" class="inline-block size-[1.25em] max-w-none align-[-0.2em] object-contain" draggable="false" src="${safeSrc}" /></span>`;
};

/** Replace `:alias:` shortcodes in HTML text nodes (between tags). */
export const embedCustomEmojisInHtml = (html: string): string => {
  if (!mayContainCustomEmoji(html)) {
    return html;
  }

  return html.replace(/(^|>)([^<]*)/g, (full, prefix: string, text: string) => {
    if (!mayContainCustomEmoji(text)) {
      return full;
    }

    return `${prefix}${replaceShortcodesWithComposerHtml(text)}`;
  });
};
