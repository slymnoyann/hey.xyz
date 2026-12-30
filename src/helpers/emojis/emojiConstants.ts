export const EMOJI_QUERY_STALE_MS = Number.POSITIVE_INFINITY;

export const EMOJI_COMPOSER_AUTOCOMPLETE_LIMIT = 24;

export const EMOJI_PICKER_PAGE_SIZE = 72;

export const EMOJI_PICKER_SEARCH_LIMIT = 100;

export const EMOJI_GRID_COLUMNS = 8;

/** Cross-platform color emoji stack for picker cells. */
export const EMOJI_FONT_CLASSNAME =
  'font-["Apple_Color_Emoji","Segoe_UI_Emoji","Noto_Color_Emoji",emoji]';

/**
 * Default “recent” fallback — current popular Unicode set (incl. 14–15.1).
 * Shown when the user has no locally stored recent emojis yet.
 */
export const POPULAR_EMOJI_CHARS = [
  "😂",
  "😭",
  "💀",
  "🔥",
  "✨",
  "❤️",
  "🫶",
  "🥰",
  "😍",
  "🥹",
  "😊",
  "😘",
  "😉",
  "😎",
  "🫡",
  "🤔",
  "🫠",
  "😶‍🌫️",
  "🙄",
  "😤",
  "😡",
  "😱",
  "🤯",
  "😈",
  "👻",
  "👀",
  "🙈",
  "👍",
  "👎",
  "👏",
  "🙏",
  "🤝",
  "💪",
  "🎉",
  "💯",
  "✅",
  "❌",
  "🚀",
  "⭐",
  "💖",
  "💔",
  "🌹",
  "🌸",
  ":pink_blossom:",
  "🍕",
  "☕",
  "🎂",
  "🌙",
  "☀️",
  "🦋",
  "🐦‍🔥"
] as const;
