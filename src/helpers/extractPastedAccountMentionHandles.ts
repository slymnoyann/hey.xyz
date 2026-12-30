import { Regex } from "@/data/regex";
import { normalizeAccountMentionHandle } from "@/helpers/prosekit/mentionMarkdown";

interface AccountMentionTextToken {
  index: number;
  length: number;
  localName: string;
}

const cloneGlobalRegex = (regex: RegExp): RegExp =>
  new RegExp(regex.source, regex.flags);

const overlaps = (
  left: AccountMentionTextToken,
  right: AccountMentionTextToken
): boolean =>
  left.index < right.index + right.length &&
  right.index < left.index + left.length;

const collectTokens = (
  text: string,
  regex: RegExp,
  localNameFromMatch: (match: string) => string
): AccountMentionTextToken[] => {
  const tokens: AccountMentionTextToken[] = [];
  const matcher = cloneGlobalRegex(regex);
  let match = matcher.exec(text);

  while (match) {
    const value = match[0];
    const localName = normalizeAccountMentionHandle(localNameFromMatch(value));

    if (localName) {
      tokens.push({
        index: match.index,
        length: value.length,
        localName
      });
    }

    match = matcher.exec(text);
  }

  return tokens;
};

/** Namespaced `@lens/handle` plus short `@handle` tokens in composer/plain text. */
export const extractAccountMentionTextTokens = (
  text: string
): AccountMentionTextToken[] => {
  if (!text.includes("@")) {
    return [];
  }

  const namespaced = collectTokens(text, Regex.accountMention, (value) =>
    value.slice(value.lastIndexOf("/") + 1)
  );
  const short = collectTokens(text, Regex.accountMentionShort, (value) =>
    value.replace(/^@/, "")
  ).filter(
    (token) => !namespaced.some((existing) => overlaps(existing, token))
  );

  return [...namespaced, ...short].sort(
    (left, right) => left.index - right.index
  );
};

export const textMayContainAccountMention = (text: string): boolean =>
  /(?:^|\s)@[\dA-Za-z]/.test(text);
