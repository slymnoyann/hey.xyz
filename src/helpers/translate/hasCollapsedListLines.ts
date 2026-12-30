/**
 * Mirrors `unwrapSoftLineBreaks` in the translation cores. A cached translation
 * that joined these lines is discarded so the post is translated again.
 * Keep the marker list identical to `STRUCTURAL_LINE_REGEX` there.
 */
const STRUCTURAL_LINE_REGEX = /^\s*(?:[-*+•–—‒―−⁃>|]|\d+[.)]|#|@|\\|```)/;

const endsWithHardBreak = (line: string): boolean =>
  /\s{2,}$/.test(line) || line.endsWith("\\");

/** Mirrors `LINK_LINE_REGEX` in the translation cores. */
const LINK_LINE_REGEX =
  /^\s*(?:https?:\/\/|www\.|\S+\.\p{L}{2,}(?:[/?#]|\s|$))/iu;

const SOFT_WRAP_MIN_LENGTH = 48;

const continuesWrappedSentence = (line: string): boolean =>
  /^\s*\p{Ll}/u.test(line);

const unwrapSoftLineBreaks = (value: string): string => {
  if (!value.includes("\n")) {
    return value;
  }

  const lines = value.split("\n");
  let result = lines[0];

  for (let index = 1; index < lines.length; index += 1) {
    const previousLine = lines[index - 1];
    const nextLine = lines[index];
    const keepsBreak =
      endsWithHardBreak(previousLine) ||
      !nextLine.trim() ||
      STRUCTURAL_LINE_REGEX.test(nextLine) ||
      LINK_LINE_REGEX.test(nextLine) ||
      previousLine.trim().length < SOFT_WRAP_MIN_LENGTH ||
      !continuesWrappedSentence(nextLine);

    result += keepsBreak ? `\n${nextLine}` : ` ${nextLine.trimStart()}`;
  }

  return result;
};

const countInternalNewlines = (value: string): number =>
  (value.match(/\n/g) ?? []).length;

export const hasCollapsedListLines = (
  translated: string,
  source: string
): boolean => {
  if (!source.includes("\n")) {
    return false;
  }

  return (
    countInternalNewlines(unwrapSoftLineBreaks(source)) >
    countInternalNewlines(translated)
  );
};
