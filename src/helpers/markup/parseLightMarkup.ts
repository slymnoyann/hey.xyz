import { Regex } from "@/data/regex";
import { repairCollapsedAutolink } from "@/helpers/markup/repairCollapsedAutolink";

/**
 * Minimal markdown reader for post bodies, bios, and captions.
 *
 * The subset is what the product actually renders: paragraphs, hard breaks,
 * lists, bold / italic / strikethrough, inline code as plain text, custom emoji
 * images, and auto-linked URLs, mentions, group mentions, hashtags, and
 * cashtags. GFM tables, headings, blockquotes, and reference links were never
 * kept by `strip-markdown`, so they degrade to text here as well.
 *
 * Replacing `react-markdown` with this drops the unified/micromark chain from
 * every chunk that renders a post body.
 */
export type MarkupInlineNode =
  | { type: "text"; value: string }
  | { type: "break" }
  | { type: "strong"; children: MarkupInlineNode[] }
  | { type: "emphasis"; children: MarkupInlineNode[] }
  | { type: "delete"; children: MarkupInlineNode[] }
  | { type: "link"; label: string }
  | { type: "emoji"; alt: string; src: string };

export type MarkupBlockNode =
  | { type: "paragraph"; children: MarkupInlineNode[] }
  | { type: "spacer" }
  | {
      type: "list";
      items: MarkupInlineNode[][];
      ordered: boolean;
    };

const INVISIBLE_ONLY = /^[\u200B\uFEFF\s]*$/;
// No `g` flag: `.test` on a global regex keeps lastIndex between calls, so
// every other blank-line spacer came out as a text paragraph.
const SPACER_CHARACTERS = /[\u200B\uFEFF]/;
const HEADING_PREFIX = /^ {0,3}#{1,6}\s+/;
const BLOCKQUOTE_PREFIX = /^ {0,3}>\s?/;
const THEMATIC_BREAK = /^ {0,3}(?:-{3,}|\*{3,}|_{3,})$/;
const UNORDERED_ITEM = /^ {0,3}[-*+]\s+(.*)$/;
const ORDERED_ITEM = /^ {0,3}\d+[.)]\s+(.*)$/;
const IMAGE_TOKEN = /^!\[([^\]]*)\]\(\s*([^)\s]+)(?:\s+"[^"]*")?\s*\)/;
/** `[label](href)` keeps the label, matching strip-markdown's link handling. */
const MARKDOWN_LINK_TOKEN = /^\[([^\]]*)\]\(\s*[^)\s]+(?:\s+"[^"]*")?\s*\)/;
/**
 * CommonMark autolink: `<https://example.com>`. The old renderer turned these
 * into links; rendering the brackets as text made the URL wrappers visible.
 */
const AUTOLINK_TOKEN = /^<([a-zA-Z][a-zA-Z\d+.-]{1,31}:[^\s<>]*)>/;
/**
 * CommonMark backslash escapes: `\*`, `\#`, `\_` … render as the literal
 * character. Saved posts can carry `\#hashtag` when a line started with a tag.
 */
const ESCAPABLE_CHARACTER = /[!-/:-@[-`{-~]/;

const LINK_PATTERNS: RegExp[] = [
  Regex.url,
  Regex.accountMention,
  Regex.accountMentionShort,
  Regex.groupMention,
  Regex.hashtag,
  Regex.cashtag
];

/**
 * Own global copies, compiled once. `findNextLink` runs per text node and sets
 * `lastIndex` before every use, so the state never carries over.
 */
const LINK_MATCHERS = LINK_PATTERNS.map(
  (pattern) =>
    new RegExp(
      pattern.source,
      pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`
    )
);

/** Earliest link match across every pattern; ties keep pattern priority. */
const findNextLink = (
  value: string,
  from: number
): { end: number; start: number; text: string } | null => {
  let best: { end: number; start: number; text: string } | null = null;

  for (const matcher of LINK_MATCHERS) {
    matcher.lastIndex = from;
    const match = matcher.exec(value);

    if (!match?.[0]) {
      continue;
    }

    const start = match.index;

    if (start < from) {
      continue;
    }

    if (!best || start < best.start) {
      best = { end: start + match[0].length, start, text: match[0] };
    }
  }

  return best;
};

const ORPHAN_LEADING_PUNCTUATION = /^ ([.,!?;:])(?=$|\s)/;
// ProseKit/remark can escape underscores/colons (`@ethos\_networkhttps\://...`)
// or leave zero-width spaces beside glued URLs. Separate them cleanly so both
// the mention and URL tokenize properly.
const GLUED_MENTION_URL =
  /(?<=^|\s|[\u200B\uFEFF])(@(?:\w+\/)?[\dA-Za-z](?:\\_|[\w]){1,25}?)[\u200B\uFEFF]*(https?)(?:\\|[\u200B\uFEFF])*(:\/\/)/gi;
const GLUED_MENTION_WRAPPED_URL =
  /(?<=^|\s|[\u200B\uFEFF])(@(?:\w+\/)?[\dA-Za-z](?:\\_|[\w]){1,25}?)([<[]https?:\/\/)/gi;

const repairGluedMentionUrl = (value: string): string =>
  value
    .replace(
      GLUED_MENTION_URL,
      (_, mention: string, protocol: string, sep: string) =>
        `${mention.replace(/\\_/g, "_")} ${protocol}${sep}`
    )
    .replace(
      GLUED_MENTION_WRAPPED_URL,
      (_, mention: string, wrapped: string) =>
        `${mention.replace(/\\_/g, "_")} ${wrapped}`
    );

const pushText = (nodes: MarkupInlineNode[], value: string): void => {
  if (!value) {
    return;
  }

  const previous = nodes[nodes.length - 1];

  if (previous?.type === "text") {
    previous.value += value;
    return;
  }

  nodes.push({ type: "text", value });
};

const findClosing = (input: string, token: string, from: number): number => {
  let index = input.indexOf(token, from);

  while (index !== -1) {
    // `**` inside `***x***` should still close on the first pair.
    const inner = input.slice(from, index);

    if (inner.trim().length > 0 && !/\s$/.test(inner)) {
      return index;
    }

    index = input.indexOf(token, index + 1);
  }

  return -1;
};

const isWordCharacter = (value: string | undefined): boolean =>
  value !== undefined && /[\p{L}\p{N}_]/u.test(value);

interface EmphasisRule {
  close: string;
  open: string;
  type: "delete" | "emphasis" | "strong";
}

const EMPHASIS_RULES: EmphasisRule[] = [
  { close: "**", open: "**", type: "strong" },
  { close: "__", open: "__", type: "strong" },
  { close: "~~", open: "~~", type: "delete" },
  { close: "*", open: "*", type: "emphasis" },
  { close: "_", open: "_", type: "emphasis" }
];

const matchEmphasis = (
  input: string,
  index: number
): {
  children: MarkupInlineNode[];
  end: number;
  type: EmphasisRule["type"];
} | null => {
  for (const rule of EMPHASIS_RULES) {
    if (!input.startsWith(rule.open, index)) {
      continue;
    }

    // `*` must not steal the opening of `**`.
    if (rule.open === "*" && input.startsWith("**", index)) {
      continue;
    }

    // Intraword underscores are not emphasis (snake_case, URLs).
    if (
      rule.open === "_" &&
      (isWordCharacter(input[index - 1]) || isWordCharacter(input[index + 1]))
    ) {
      continue;
    }

    if (/\s/.test(input[index + rule.open.length] ?? "")) {
      continue;
    }

    const closeIndex = findClosing(input, rule.close, index + rule.open.length);

    if (closeIndex === -1) {
      continue;
    }

    // Intraword underscores also cannot close emphasis.
    if (
      rule.close === "_" &&
      isWordCharacter(input[closeIndex + rule.close.length])
    ) {
      continue;
    }

    return {
      children: parseInline(input.slice(index + rule.open.length, closeIndex)),
      end: closeIndex + rule.close.length,
      type: rule.type
    };
  }

  return null;
};

const matchImage = (
  input: string,
  index: number
): { alt: string; end: number; src: string } | null => {
  if (!input.startsWith("![", index)) {
    return null;
  }

  const match = IMAGE_TOKEN.exec(input.slice(index));

  if (!match) {
    return null;
  }

  return {
    alt: match[1] ?? "",
    end: index + match[0].length,
    src: match[2] ?? ""
  };
};

const parseInline = (rawInput: string): MarkupInlineNode[] => {
  const input = repairGluedMentionUrl(rawInput);
  const nodes: MarkupInlineNode[] = [];
  let index = 0;

  while (index < input.length) {
    if (input[index] === "\\") {
      const escaped = input[index + 1];

      if (escaped === "#") {
        // Markdown escapes a leading `#` so it is not a heading. Drop the
        // backslash here and let the tag linkify on the next iteration.
        index += 1;
        continue;
      }

      if (escaped && ESCAPABLE_CHARACTER.test(escaped)) {
        pushText(nodes, escaped);
        index += 2;
        continue;
      }
    }

    if (input[index] === "<") {
      const autolink = AUTOLINK_TOKEN.exec(input.slice(index));

      if (autolink?.[1]) {
        // The brackets are delimiters, not content.
        nodes.push({ label: autolink[1], type: "link" });
        index += autolink[0].length;
        continue;
      }
    }

    const image = matchImage(input, index);

    if (image) {
      nodes.push({ alt: image.alt, src: image.src, type: "emoji" });
      index = image.end;
      continue;
    }

    if (input[index] === "[") {
      const linkMatch = MARKDOWN_LINK_TOKEN.exec(input.slice(index));

      if (linkMatch) {
        nodes.push(...parseInline(linkMatch[1] ?? ""));
        index += linkMatch[0].length;
        continue;
      }
    }

    const emphasis = matchEmphasis(input, index);

    if (emphasis) {
      if (emphasis.type === "strong") {
        nodes.push({ children: emphasis.children, type: "strong" });
      } else if (emphasis.type === "delete") {
        nodes.push({ children: emphasis.children, type: "delete" });
      } else {
        nodes.push({ children: emphasis.children, type: "emphasis" });
      }

      index = emphasis.end;
      continue;
    }

    // Inline code loses its backticks, matching strip-markdown.
    if (input[index] === "`") {
      const closeIndex = input.indexOf("`", index + 1);

      if (closeIndex !== -1) {
        pushText(nodes, input.slice(index + 1, closeIndex));
        index = closeIndex + 1;
        continue;
      }
    }

    const link = findNextLink(input, index);

    if (link && link.start === index) {
      nodes.push({ label: link.text, type: "link" });
      index = link.end;
      continue;
    }

    if (link && link.start > index) {
      // Jumping to the next link would skip over characters that need their own
      // pass, such as an autolink opener, a backslash escape, or a markdown
      // link/image opener. `[` matters most: `[https://a.b](https://a.b)` has a
      // bare URL inside the label, so jumping straight to it turned one link
      // into `[` + link + `](` + link + `)`.
      const gap = input.slice(index, link.start);

      if (
        gap.includes("<") ||
        gap.includes(">") ||
        gap.includes("\\") ||
        gap.includes("[") ||
        gap.includes("!")
      ) {
        pushText(nodes, input[index] ?? "");
        index += 1;
        continue;
      }

      pushText(nodes, gap);
      index = link.start;
      continue;
    }

    pushText(nodes, input[index] ?? "");
    index += 1;
  }

  // Keep a space-separated trailing punctuation mark (`@handle .`) glued to the
  // preceding link with a non-breaking space so it never wraps onto an orphan line.
  for (let i = 0; i < nodes.length - 1; i += 1) {
    const current = nodes[i];
    const next = nodes[i + 1];

    if (
      current?.type === "link" &&
      next?.type === "text" &&
      ORPHAN_LEADING_PUNCTUATION.test(next.value)
    ) {
      next.value = `\u00A0${next.value.slice(1)}`;
    }
  }

  return nodes;
};

const parseLinesInline = (lines: string[]): MarkupInlineNode[] => {
  const nodes: MarkupInlineNode[] = [];

  lines.forEach((line, index) => {
    if (index > 0) {
      nodes.push({ type: "break" });
    }

    nodes.push(...parseInline(line));
  });

  return nodes;
};

const isSpacerLine = (line: string): boolean =>
  line.length > 0 && INVISIBLE_ONLY.test(line) && SPACER_CHARACTERS.test(line);

const normalizeLine = (line: string): string =>
  line.replace(BLOCKQUOTE_PREFIX, "").replace(HEADING_PREFIX, "");

export const parseLightMarkup = (content: string): MarkupBlockNode[] => {
  const blocks: MarkupBlockNode[] = [];
  const lines = repairGluedMentionUrl(repairCollapsedAutolink(content))
    .replace(/\r\n/g, "\n")
    .split("\n");
  let paragraph: string[] = [];
  let list: { items: string[][]; ordered: boolean } | null = null;

  const flushParagraph = (): void => {
    if (paragraph.length === 0) {
      return;
    }

    const children = parseLinesInline(paragraph);

    if (children.length > 0) {
      blocks.push({ children, type: "paragraph" });
    }

    paragraph = [];
  };

  const flushList = (): void => {
    if (!list) {
      return;
    }

    blocks.push({
      items: list.items.map((item) => parseLinesInline(item)),
      ordered: list.ordered,
      type: "list"
    });
    list = null;
  };

  for (const rawLine of lines) {
    const line = normalizeLine(rawLine);

    if (isSpacerLine(rawLine)) {
      flushParagraph();
      flushList();
      blocks.push({ type: "spacer" });
      continue;
    }

    if (line.trim().length === 0) {
      flushParagraph();
      flushList();
      continue;
    }

    if (THEMATIC_BREAK.test(rawLine)) {
      flushParagraph();
      flushList();
      continue;
    }

    const ordered = ORDERED_ITEM.exec(line);
    const unordered = ordered ? null : UNORDERED_ITEM.exec(line);

    if (ordered || unordered) {
      flushParagraph();

      const isOrdered = Boolean(ordered);
      const itemBody = (ordered?.[1] ?? unordered?.[1] ?? "").trim();

      if (list && list.ordered !== isOrdered) {
        flushList();
      }

      if (!list) {
        list = { items: [], ordered: isOrdered };
      }

      list.items.push([itemBody]);
      continue;
    }

    flushList();
    paragraph.push(line);
  }

  flushParagraph();
  flushList();

  return blocks;
};

export default parseLightMarkup;
