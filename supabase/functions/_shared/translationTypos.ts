/**
 * Source typos whose literal reading is a different, wrong meaning.
 *
 * A misspelling that is not a word ("recieve", "definately") needs no help: the
 * model reads it and translates the word behind it. The trap is a typo that
 * happens to spell a real word, because then nothing signals the mistake and
 * the model translates the wrong word honestly. "BIG BRAKING NEWS" became
 * "BÜYÜK FREN HABERİ" — vehicle brakes in a headline — because `braking` is a
 * perfectly good English word.
 *
 * Only an unambiguous phrase belongs here: it fires with the neighbouring word
 * that makes the intended reading the only one, so a post that really is about
 * brakes never matches. An entry that could be read two ways is a bug, not a
 * hint.
 */
export interface SourceTypoHint {
  /** The text as it appears in the source, so the model can locate it. */
  found: string;
  /** The reading the author meant, which is what the translation must carry. */
  intended: string;
}

interface SourceTypoRule {
  found: string;
  intended: string;
}

const TYPO_RULES: readonly SourceTypoRule[] = [
  // Headlines: the one that started this list.
  { found: "braking news", intended: "breaking news" },
  { found: "breaking new", intended: "breaking news" },
  // Wrong word for a well-known phrase.
  { found: "sneak peak", intended: "sneak peek" },
  { found: "mute point", intended: "moot point" },
  { found: "free reign", intended: "free rein" },
  { found: "case and point", intended: "case in point" },
  { found: "deep seeded", intended: "deep-seated" },
  { found: "escape goat", intended: "scapegoat" },
  { found: "baited breath", intended: "bated breath" },
  { found: "beckon call", intended: "beck and call" },
  { found: "one in the same", intended: "one and the same" },
  { found: "nip it in the butt", intended: "nip it in the bud" },
  { found: "peaked my interest", intended: "piqued my interest" },
  { found: "wet your appetite", intended: "whet your appetite" },
  { found: "intensive purposes", intended: "intents and purposes" },
  { found: "expresso", intended: "espresso" },
  // Modal verbs written phonetically.
  { found: "could of", intended: "could have" },
  { found: "should of", intended: "should have" },
  { found: "would of", intended: "would have" }
];

/** A hint is re-sent with every call, so a post pays only for its own typos. */
export const MAX_TYPO_HINTS = 3;

const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Words are joined so any run of whitespace matches, and spacing around an
 * apostrophe or hyphen is allowed to drift: the source may write "breaking
 * new's" or "deep seeded" with a double space.
 */
const buildTypoRegex = (phrase: string): RegExp =>
  new RegExp(
    `(?<![\\p{L}\\p{N}])(?:${phrase
      .split(" ")
      .map(escapeRegExp)
      .join("[\\s'’-]+")})(?![\\p{L}\\p{N}])`,
    "iu"
  );

const TYPO_MATCHERS = TYPO_RULES.map((rule) => ({
  regex: buildTypoRegex(rule.found),
  rule
}));

/**
 * The typos this text contains, paired with the reading it meant.
 *
 * Matching is case-insensitive so a headline written in capitals is still
 * caught; `found` returns the text as the author wrote it, because the model
 * locates the phrase by what it can see in the segment.
 */
export const collectSourceTypos = (content: string): SourceTypoHint[] => {
  const hints: SourceTypoHint[] = [];

  for (const { regex, rule } of TYPO_MATCHERS) {
    if (hints.length >= MAX_TYPO_HINTS) {
      break;
    }

    const match = regex.exec(content);

    if (!match) {
      continue;
    }

    hints.push({ found: match[0], intended: rule.intended });
  }

  return hints;
};
