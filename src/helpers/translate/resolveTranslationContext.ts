/**
 * The excerpt of the post a translation is about to lean on.
 *
 * "yep", "this", "sounds like a W to me" carry no meaning on their own: what
 * they mean is whatever the post above them said. The model gets up to ~200
 * characters of that post as context, read for sense only and never rendered.
 *
 * The text is read through a narrow structural type rather than the generated
 * metadata union: only `metadata.content` matters here, and a comment thread
 * ancestor and a quote target both expose it under different fragment names.
 */
const MAX_CONTEXT_CHARS = 200;

interface ReferencedPostLike {
  metadata?: { content?: unknown } | null;
}

const readMetadataContent = (post: unknown): string => {
  const metadata = (post as ReferencedPostLike | null | undefined)?.metadata;

  if (!metadata || typeof metadata.content !== "string") {
    return "";
  }

  return metadata.content;
};

/**
 * Prefers the quoted post — it is the text the author is reacting to — and
 * falls back to the comment's parent. Returns null when neither carries text,
 * because an empty context must not be sent at all.
 */
const resolveTranslationContext = (...candidates: unknown[]): string | null => {
  for (const candidate of candidates) {
    const content = readMetadataContent(candidate).replace(/\s+/g, " ").trim();

    if (!content) {
      continue;
    }

    return content.length > MAX_CONTEXT_CHARS
      ? `${content.slice(0, MAX_CONTEXT_CHARS).trimEnd()}…`
      : content;
  }

  return null;
};

export default resolveTranslationContext;
