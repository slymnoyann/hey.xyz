import type { PostMentionFragment } from "@/indexer/generated";

/** Local handle from `@hey` / `hey` / `@lens/hey`. Usernames are case-insensitive. */
export const mentionLocalSlug = (phrase: string): string =>
  (
    phrase.replace(/^@/, "").split("/").filter(Boolean).pop() ?? ""
  ).toLowerCase();

export const findPostMentionForTitle = (
  mentions: readonly PostMentionFragment[] | undefined,
  title: string
): PostMentionFragment | undefined => {
  if (!mentions?.length || !title) {
    return undefined;
  }

  const exact = mentions.find((entry) => entry.replace.from === title);
  if (exact) {
    return exact;
  }

  const prefixed = title.startsWith("@") ? title : `@${title}`;
  const prefixedMatch = mentions.find(
    (entry) => entry.replace.from === prefixed
  );
  if (prefixedMatch) {
    return prefixedMatch;
  }

  // Usernames are case-insensitive: `@Lens/Hey` is the same tag as `@lens/hey`.
  const prefixedLower = prefixed.toLowerCase();
  const caseInsensitiveMatch = mentions.find(
    (entry) => entry.replace.from.toLowerCase() === prefixedLower
  );
  if (caseInsensitiveMatch) {
    return caseInsensitiveMatch;
  }

  const isShortDisplayed = prefixed.includes("/") === false;
  const targetLocal = mentionLocalSlug(prefixed).toLowerCase();
  if (!isShortDisplayed || !targetLocal.length) {
    return undefined;
  }

  return mentions.find((entry) => {
    if (entry.__typename !== "AccountMention") {
      return false;
    }
    return mentionLocalSlug(entry.replace.from).toLowerCase() === targetLocal;
  });
};

export const localHandleFromAccountMention = (mention: {
  replace: { from: string };
}): string => mentionLocalSlug(mention.replace.from);
