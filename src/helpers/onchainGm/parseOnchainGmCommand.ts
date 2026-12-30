import {
  ONCHAIN_GM_PARSE_CATALOG,
  type OnchainGmParseEntry
} from "@/data/onchainGmParseCatalog";
import { createAccountMentionMarkdownPattern } from "@/helpers/accountMentionPattern";

export interface ParsedOnchainGmCommand {
  command: string;
  networkId: string;
}

interface OnchainGmIdentifierMatch {
  entry: OnchainGmParseEntry;
  identifier: string;
}

const GM_COMMAND_PREFIX_REGEX = /\bgm:/i;

const ONCHAIN_GM_IDENTIFIERS: OnchainGmIdentifierMatch[] =
  ONCHAIN_GM_PARSE_CATALOG.flatMap((entry) => {
    const identifiers = new Set<string>([entry.id, ...entry.keywords]);

    return [...identifiers].map((identifier) => ({ entry, identifier }));
  });

ONCHAIN_GM_IDENTIFIERS.sort(
  (left, right) => right.identifier.length - left.identifier.length
);

const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const stripAccountMentions = (content: string): string =>
  content
    .replace(createAccountMentionMarkdownPattern(), " ")
    .replace(/\s+/g, " ")
    .trim();

const hasIdentifierBoundary = (
  content: string,
  matchedLength: number
): boolean => {
  const nextChar = content[matchedLength];

  if (nextChar === undefined) {
    return true;
  }

  return !/[a-z0-9]/i.test(nextChar);
};

const resolveOnchainGmCommandMatch = (
  content: string
): { command: string; networkId: string } | null => {
  const prefixMatch = content.match(GM_COMMAND_PREFIX_REGEX);

  if (!prefixMatch || prefixMatch.index === undefined) {
    return null;
  }

  const afterPrefix = content.slice(prefixMatch.index + prefixMatch[0].length);

  for (const { entry, identifier } of ONCHAIN_GM_IDENTIFIERS) {
    const identifierMatch = afterPrefix.match(
      new RegExp(`^${escapeRegExp(identifier)}`, "i")
    );

    if (!identifierMatch?.[0]) {
      continue;
    }

    if (!hasIdentifierBoundary(afterPrefix, identifierMatch[0].length)) {
      continue;
    }

    const command = content.slice(
      prefixMatch.index,
      prefixMatch.index + prefixMatch[0].length + identifierMatch[0].length
    );

    return { command, networkId: entry.id };
  }

  return null;
};

export const formatOnchainGmCommand = (networkId: string): string =>
  `gm:${networkId}`;

export const parseOnchainGmCommand = (
  content?: string | null
): ParsedOnchainGmCommand | null => {
  if (!content) {
    return null;
  }

  const match = resolveOnchainGmCommandMatch(stripAccountMentions(content));

  if (!match) {
    return null;
  }

  return match;
};

export const removeOnchainGmCommand = (content?: string | null): string => {
  if (!content) {
    return "";
  }

  const match = resolveOnchainGmCommandMatch(stripAccountMentions(content));

  if (!match) {
    return content.replace(/\s+/g, " ").trim();
  }

  return content
    .replace(new RegExp(escapeRegExp(match.command), "i"), " ")
    .replace(/\s+/g, " ")
    .trim();
};

/** True when content is only a GM card command (optional mentions), no other prose. */
export const isOnchainGmOnlyContent = (content?: string | null): boolean => {
  if (!parseOnchainGmCommand(content)) {
    return false;
  }

  return stripAccountMentions(removeOnchainGmCommand(content)) === "";
};
