import { Regex } from "@/data/regex";
import { localHandleFromAccountMention } from "@/helpers/resolvePostMentionLookup";
import type { PostMentionFragment } from "@/indexer/generated";

const replaceAllLiterals = (text: string, from: string, to: string): string => {
  if (!from || from === to) {
    return text;
  }

  return text.split(from).join(to);
};

export const normalizeMentionsForShare = (
  text: string,
  mentions?: readonly PostMentionFragment[]
): string => {
  let result = text;

  if (mentions?.length) {
    for (const mention of mentions) {
      if (mention.__typename === "AccountMention") {
        const from = mention.replace.from;
        const displayMention = `@${localHandleFromAccountMention(mention)}`;

        result = replaceAllLiterals(result, from, displayMention);

        if (!from.startsWith("@")) {
          result = replaceAllLiterals(result, `@${from}`, displayMention);
        }

        continue;
      }

      if (mention.__typename === "GroupMention") {
        const from = mention.replace.from;
        const displayGroup = `#${mention.replace.to}`;

        result = replaceAllLiterals(result, from, displayGroup);

        if (!from.startsWith("#")) {
          result = replaceAllLiterals(result, `#${from}`, displayGroup);
        }
      }
    }
  }

  result = result.replace(Regex.accountMention, (match) => {
    const localHandle = match.slice(match.lastIndexOf("/") + 1);
    return `@${localHandle}`;
  });

  return result;
};
