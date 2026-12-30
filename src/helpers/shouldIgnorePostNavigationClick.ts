import { FEED_PROFILE_LINK_SELECTOR } from "@/helpers/scroll/feedScrollDom";

/**
 * Anything interactive inside a clickable post row must win the click: the
 * markdown links, media, buttons, and profile links that feed/markup renders.
 */
export const POST_NAVIGATION_BLOCK_SELECTOR =
  'a, button, input, textarea, select, img, [data-hey-attachment-index], [role="button"], [role="menuitem"], [contenteditable="true"]';

export const shouldIgnorePostNavigationClick = (
  target: EventTarget | null
): boolean => {
  if (!(target instanceof Element)) {
    return false;
  }

  return Boolean(
    target.closest(POST_NAVIGATION_BLOCK_SELECTOR) ||
      target.closest(FEED_PROFILE_LINK_SELECTOR)
  );
};
