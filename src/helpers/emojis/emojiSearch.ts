import type { Emoji } from "@/types/misc";

export const normalizeEmojiChar = (value: string): string =>
  value.replace(/\uFE0F/g, "");

export const buildEmojiSearchText = (emoji: Emoji): string => {
  if (emoji.search) {
    return emoji.search;
  }

  return `${emoji.description} ${emoji.aliases.join(" ")} ${emoji.tags.join(" ")}`.toLowerCase();
};

export const filterEmojisByQuery = (
  emojis: Emoji[],
  query: string,
  limit?: number
): Emoji[] => {
  const lowercaseQuery = query.toLowerCase().trim();

  if (!lowercaseQuery) {
    return limit === undefined ? emojis : emojis.slice(0, limit);
  }

  const matches: Emoji[] = [];

  for (const emoji of emojis) {
    if (!buildEmojiSearchText(emoji).includes(lowercaseQuery)) {
      continue;
    }

    matches.push(emoji);

    if (limit !== undefined && matches.length >= limit) {
      break;
    }
  }

  return matches;
};

export const pickPopularEmojis = (
  emojis: Emoji[],
  popularChars: readonly string[],
  limit: number
): Emoji[] => {
  const emojiByChar = new Map<string, Emoji>();

  for (const emoji of emojis) {
    emojiByChar.set(emoji.emoji, emoji);
    emojiByChar.set(normalizeEmojiChar(emoji.emoji), emoji);
  }

  const popular: Emoji[] = [];
  const seen = new Set<string>();

  for (const char of popularChars) {
    const emoji =
      emojiByChar.get(char) ?? emojiByChar.get(normalizeEmojiChar(char));

    if (!emoji || seen.has(emoji.emoji)) {
      continue;
    }

    seen.add(emoji.emoji);
    popular.push(emoji);

    if (popular.length >= limit) {
      break;
    }
  }

  return popular;
};
