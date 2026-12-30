import regexLookbehindAvailable from "./utils/regexLookbehindAvailable";

const RESTRICTED_SYMBOLS = "☑️✓✔✅";

/** Missing-glyph placeholders often saved instead of emoji (e.g. U+25F1 ◱). */
const PLACEHOLDER_GLYPHS =
  "\\uFFFD|[\\u25A0-\\u25A3\\u25F0-\\u25F7\\u25FB-\\u25FE]";

// Mentions stay whitespace-bounded so `user@host` is not linkified.
const MATCH_BEHIND = regexLookbehindAvailable ? "(?<=^|\\s)" : "";
// Hashtags also match after punctuation so translator glue like `anlatıyor.#tag`
// still linkifies. Exclude `/` so URL fragments (`example.com/#id`) stay intact.
const HASHTAG_MATCH_BEHIND = regexLookbehindAvailable
  ? "(?<=^|\\s|[^\\w/#])"
  : "";

const MENTION_NAMESPACE = "\\w+\\/";
const MENTION_BODY = "([\\dA-Za-z]\\w{1,25})";
const EDITOR_MENTION = "([\\dA-Za-z]\\w*)"; // This will start searching for mentions after the first character
// Match `@localName` without a namespace (distinct from `@ns/name`).

const MENTION_TAIL = "(?=$|\\s|[^\\w/])";
/** Local handle after `@` or `#` in the composer (optional for `@` alone while typing). */
const EDITOR_MENTION_TAIL = "(?:[\\dA-Za-z]\\w*)";

export const Regex = {
  // Match string like @lens/someone.
  accountMention: new RegExp(
    `${MATCH_BEHIND}@${MENTION_NAMESPACE}${MENTION_BODY}`,
    "g"
  ),
  /** Match `@handle` such that `@ns/handle` is not swallowed as `@ns` alone. */
  accountMentionShort: new RegExp(
    `${MATCH_BEHIND}@${MENTION_BODY}${MENTION_TAIL}`,
    "g"
  ),
  // Match string like @someone.
  accountNameFilter: new RegExp(
    `[${RESTRICTED_SYMBOLS}]|${PLACEHOLDER_GLYPHS}`,
    "gu"
  ),
  accountNamePlaceholderGlyphs: new RegExp(PLACEHOLDER_GLYPHS, "u"),
  accountNameValidator: new RegExp(`^[^${RESTRICTED_SYMBOLS}]+$`),
  /**
   * Cashtags like `$BASE` / `$eth`. Starts with a letter so amounts like `$100`
   * are not linkified.
   */
  cashtag: new RegExp(`${MATCH_BEHIND}\\$([A-Za-z][A-Za-z0-9]{0,49})`, "g"),
  evmAddress: /^(0x)?[\da-f]{40}$/i,
  groupMention: /#(0x[a-fA-F0-9]{40})/g,
  /** Lens group metadata: alphanumeric + hyphens only (@lens-protocol/metadata group()) */
  groupNameLens: /^[a-zA-Z\d-]+$/,
  /**
   * Topic hashtags like `#robot`. Excludes Lens group address form `#0x…`.
   * Must run after `groupMention` in Markup linkify order.
   */
  /**
   * Letters of every script, so `#arkadaşlar`, `#шифр` and `#えきみた` link as
   * one tag. The ASCII class linked `#arkada` and left "şlar" as plain text.
   */
  hashtag: new RegExp(
    `${HASHTAG_MATCH_BEHIND}#(?!0x[a-fA-F0-9]{40}\\b)([\\p{L}\\p{N}][\\p{L}\\p{N}\\p{M}_]{0,49})`,
    "gu"
  ),
  /** Lens `@lens/` signup handles — matches USERNAME_LENGTH min 5 / max 26. */
  lensUsername: /^[\dA-Za-z]\w{4,25}$/,
  // modified version of https://stackoverflow.com/a/6041965/961254 to support unicode international characters
  url: /\b(http|https):\/\/([\p{L}\p{N}_-]+(?:(?:\.[\p{L}\p{N}_-]+)+))([\p{L}\p{N}_.,@?^=%&:/~+#-]*[\p{L}\p{N}_@?^=%&/~+#-])/gu,
  username: /^[\dA-Za-z]\w{1,25}$/
};

export const EditorRegex = {
  accountMention: new RegExp(`${MATCH_BEHIND}@${EDITOR_MENTION_TAIL}?$`, "g"),
  emoji: new RegExp(`${MATCH_BEHIND}:\\w*$`, "g"),
  groupMention: new RegExp(`${MATCH_BEHIND}#${EDITOR_MENTION}$`, "g")
};
