import type { Element, Root } from "hast";
import { visitParents } from "unist-util-visit-parents";

export const EMPTY_PARAGRAPH_PLACEHOLDER = "\u200B";

const INVISIBLE_TEXT = /[\u200B\uFEFF\s]/g;

const BLOCK_LINE_START =
  /^(?: {0,3}(?:>|#{1,6} |\d+[.)] |[-*+] |\[[ xX]\] |```|---+|\*\*\*))/;

export const isSpacerMarkdownBlock = (value: string): boolean =>
  value.replace(INVISIBLE_TEXT, "").length === 0;

const classList = (node: Element): string[] => {
  const className = node.properties?.className;

  if (typeof className === "string") {
    return className.split(/\s+/);
  }

  if (Array.isArray(className)) {
    return className.map(String);
  }

  return [];
};

const isIgnorableBreak = (node: Element): boolean => {
  if (node.tagName !== "br") {
    return false;
  }

  return (
    classList(node).includes("ProseMirror-trailingBreak") ||
    !node.children?.length
  );
};

const isEffectivelyEmptyParagraph = (node: Element): boolean => {
  if (node.tagName !== "p") {
    return false;
  }

  const children = node.children ?? [];

  if (children.length === 0) {
    return true;
  }

  return children.every((child) => {
    if (child.type === "text") {
      return child.value.replace(INVISIBLE_TEXT, "").length === 0;
    }

    if (child.type === "element") {
      return isIgnorableBreak(child);
    }

    return false;
  });
};

/** Keep composer empty paragraphs long enough to serialize as extra `\n`. */
export const rehypePreserveEmptyParagraphs = () => {
  return (tree: Root) => {
    visitParents(tree, "element", (node: Element) => {
      if (!isEffectivelyEmptyParagraph(node)) {
        return;
      }

      node.children = [
        {
          type: "text",
          value: EMPTY_PARAGRAPH_PLACEHOLDER
        }
      ];
    });
  };
};

const canJoinMarkdownBlocks = (left: string, right: string): boolean =>
  !(
    BLOCK_LINE_START.test(left.trimStart()) ||
    BLOCK_LINE_START.test(right.trimStart())
  );

/** Bluesky richtext: more than one blank line collapses to a single blank. */
export const sanitizeBlueskyNewlines = (markdown: string): string =>
  markdown.replace(/\n{3,}/g, "\n\n");

type SavedPiece = { type: "text"; value: string } | { type: "blank" };

/**
 * Composer paragraphs and hard breaks both become `\n` (Bluesky). An empty
 * paragraph becomes an extra `\n` (`\n\n` = one blank line).
 */
export const toBlueskySavedMarkdown = (markdown: string): string => {
  if (!markdown.includes("\n\n") && !markdown.includes("\u200B")) {
    return sanitizeBlueskyNewlines(markdown).replace(/\n+$/g, "");
  }

  const tokens = markdown.split(/(\n{2,})/);
  const pieces: SavedPiece[] = [];

  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];

    if (index % 2 === 0) {
      if (token.length === 0) {
        continue;
      }

      if (isSpacerMarkdownBlock(token)) {
        pieces.push({ type: "blank" });
        continue;
      }

      pieces.push({ type: "text", value: token });
      continue;
    }

    for (let extra = 0; extra < token.length - 2; extra += 1) {
      pieces.push({ type: "blank" });
    }
  }

  let output = "";
  let lastText: string | null = null;

  for (const piece of pieces) {
    if (piece.type === "blank") {
      if (!output.endsWith("\n")) {
        output += "\n";
      }
      output += "\n";
      lastText = null;
      continue;
    }

    if (output.length > 0) {
      const separator =
        lastText !== null && canJoinMarkdownBlocks(lastText, piece.value)
          ? "\n"
          : "\n\n";

      if (!output.endsWith("\n")) {
        output += separator === "\n\n" ? "\n\n" : "\n";
      } else if (separator === "\n\n" && !output.endsWith("\n\n")) {
        output += "\n";
      }
    }

    output += piece.value;
    lastText = piece.value;
  }

  return sanitizeBlueskyNewlines(output).replace(/\n+$/g, "");
};

/**
 * Markdown `\n\n` is a Bluesky blank line (plaintext). Remark would treat it as
 * a tight paragraph, so insert a spacer paragraph for display / composer.
 * Do not insert spacers before lists, quotes, or headings.
 */
export const encodeExtraMarkdownBlankLines = (markdown: string): string => {
  const sanitized = sanitizeBlueskyNewlines(markdown);

  if (!sanitized.includes("\n\n")) {
    return sanitized;
  }

  const tokens = sanitized.split(/(\n{2,})/);
  const parts: string[] = [];

  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];

    if (index % 2 === 0) {
      if (token.length > 0) {
        parts.push(token);
      }
      continue;
    }

    const left = parts[parts.length - 1] ?? "";
    const right = tokens[index + 1] ?? "";

    if (left && right && !canJoinMarkdownBlocks(left, right)) {
      parts.push("\n\n");
      continue;
    }

    parts.push("\n\n");
    parts.push(EMPTY_PARAGRAPH_PLACEHOLDER);
    parts.push("\n\n");
  }

  return parts.join("");
};
