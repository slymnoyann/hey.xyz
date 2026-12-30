import regexLookbehindAvailable from "@/data/utils/regexLookbehindAvailable";

const MATCH_BEHIND = regexLookbehindAvailable ? "(?<=^|\\s)" : "";
const MENTION_BODY = "([\\dA-Za-z]\\w{1,25})";
const MENTION_PATTERN_SOURCE = `${MATCH_BEHIND}@(\\w+)\\/${MENTION_BODY}`;

export const accountMentionMarkdownPattern = new RegExp(
  MENTION_PATTERN_SOURCE,
  "g"
);

export const createAccountMentionMarkdownPattern = (): RegExp =>
  new RegExp(MENTION_PATTERN_SOURCE, "g");
