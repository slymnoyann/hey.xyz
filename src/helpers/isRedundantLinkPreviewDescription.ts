const normalizePreviewText = (value: string): string =>
  value.replace(/\s+/g, " ").trim().toLowerCase();

/** True when the unfurl description repeats the title (or starts with it). */
export const isRedundantLinkPreviewDescription = (
  title: string,
  description: string
): boolean => {
  const normalizedTitle = normalizePreviewText(title);
  const normalizedDescription = normalizePreviewText(description);

  if (!normalizedTitle || !normalizedDescription) {
    return true;
  }

  if (normalizedDescription === normalizedTitle) {
    return true;
  }

  const titleStem = normalizedTitle.replace(/[.…]+$/u, "").trim();

  return Boolean(titleStem) && normalizedDescription.startsWith(titleStem);
};
