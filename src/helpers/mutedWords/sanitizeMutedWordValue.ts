export const sanitizeMutedWordValue = (value: string): string =>
  value
    .trim()
    .replace(/^#(?!\ufe0f)/, "")
    .replace(/(?:\r|\n|\u00AD|\u2060|\u200D|\u200C|\u200B)+/g, "");
