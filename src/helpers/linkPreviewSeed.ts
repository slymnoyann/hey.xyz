import type { LinkUnfurlPayload } from "@/helpers/linkUnfurl";

/** heySvLinkPreviewKey in public/og/serverViewPage.inc.php builds the same key. */
const linkPreviewKey = (url: string): string | null => {
  try {
    const { hostname, pathname, search } = new URL(url);

    return `${hostname}${pathname.replace(/\/+$/, "")}${search}`;
  } catch {
    return null;
  }
};

/**
 * A link card the server already had when it wrote the document: the card,
 * `null` when the page is known to have none, `undefined` when it must be asked.
 */
export const readSeededLinkPreview = (
  url: string
): LinkUnfurlPayload | null | undefined => {
  if (typeof window === "undefined") {
    return undefined;
  }

  const seed = (
    window as Window & {
      __HEY_SV_SEED__?: { u?: Record<string, LinkUnfurlPayload | null> };
    }
  ).__HEY_SV_SEED__?.u;
  const key = seed ? linkPreviewKey(url) : null;

  return seed && key && Object.hasOwn(seed, key) ? seed[key] : undefined;
};
