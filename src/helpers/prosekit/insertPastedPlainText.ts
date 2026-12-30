import { sanitizeBlueskyNewlines } from "@/helpers/prosekit/rehypePreserveEmptyParagraphs";

const normalizePastedPlainText = (text: string): string => {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/\u00a0/g, " ");
};

export const pastedPlainTextToMarkdown = (text: string): string => {
  return sanitizeBlueskyNewlines(normalizePastedPlainText(text)).replace(
    /\n+$/g,
    ""
  );
};

export const shouldPreservePlainTextParagraphs = (text: string): boolean => {
  return normalizePastedPlainText(text).includes("\n");
};
