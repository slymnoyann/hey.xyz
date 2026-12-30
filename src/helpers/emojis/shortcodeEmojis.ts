import type { Emoji } from "@/types/misc";

/**
 * Compact autocomplete payload: `[emoji, description, aliases]` per row.
 * `public/emojis/shortcodes/<locale>.json` stores only what `:shortcode:`
 * matching and the popover label need — no category, tags, or search string.
 */
export type EmojiShortcodeRow = [
  emoji: string,
  description: string,
  aliases: string[]
];

export const parseShortcodeEmojis = (rows: unknown): Emoji[] => {
  if (!Array.isArray(rows)) {
    return [];
  }

  const emojis: Emoji[] = [];

  for (const row of rows) {
    if (!Array.isArray(row) || typeof row[0] !== "string") {
      continue;
    }

    const [char, description, aliases] = row as EmojiShortcodeRow;

    emojis.push({
      aliases: Array.isArray(aliases) ? aliases : [],
      category: "",
      description: typeof description === "string" ? description : char,
      emoji: char,
      tags: []
    });
  }

  return emojis;
};
