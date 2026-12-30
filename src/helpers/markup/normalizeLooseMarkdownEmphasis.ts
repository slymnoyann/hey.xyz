/**
 * CommonMark requires no whitespace before a closing emphasis marker.
 * Users/translators often write `**bold **` or `*italic *`; trim inner
 * whitespace so remark-gfm can render them.
 */
const normalizeLooseMarkdownEmphasis = (content: string): string => {
  if (
    !content.includes("*") &&
    !content.includes("_") &&
    !content.includes("~")
  ) {
    return content;
  }

  return content
    .replace(/\*\*\s*([^*\n]+?)\s*\*\*/g, (_, inner: string) => {
      const trimmed = inner.trim();
      return trimmed ? `**${trimmed}**` : _;
    })
    .replace(/__\s*([^_\n]+?)\s*__/g, (_, inner: string) => {
      const trimmed = inner.trim();
      return trimmed ? `__${trimmed}__` : _;
    })
    .replace(/(?<!\*)\*\s*([^*\n]+?)\s*\*(?!\*)/g, (_, inner: string) => {
      const trimmed = inner.trim();
      return trimmed ? `*${trimmed}*` : _;
    })
    .replace(/(?<!_)_\s*([^_\n]+?)\s*_(?!_)/g, (_, inner: string) => {
      const trimmed = inner.trim();
      return trimmed ? `_${trimmed}_` : _;
    })
    .replace(/~~\s*([^~\n]+?)\s*~~/g, (_, inner: string) => {
      const trimmed = inner.trim();
      return trimmed ? `~~${trimmed}~~` : _;
    });
};

export default normalizeLooseMarkdownEmphasis;
