/**
 * Shared by the click-intent progress bar and the link warmup listener: both
 * need the same anchor, and both must ignore new-tab, download and modifier
 * clicks, which never replace the current page.
 */
export const resolveNavigationAnchor = (
  target: EventTarget | null
): HTMLAnchorElement | null => {
  if (!(target instanceof Element)) {
    return null;
  }

  const anchor = target.closest("a[href]");

  if (!(anchor instanceof HTMLAnchorElement)) {
    return null;
  }

  if (anchor.hasAttribute("download") || anchor.target === "_blank") {
    return null;
  }

  return anchor;
};

export const isSameDocumentLocation = (url: URL): boolean =>
  url.pathname === window.location.pathname &&
  url.search === window.location.search;
