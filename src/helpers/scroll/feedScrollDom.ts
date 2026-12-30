export const FEED_POST_ID_ATTR = "data-feed-post-id";
export const FEED_BODY_SHELL_ATTR = "data-feed-body-shell";

const FEED_PROFILE_LINK_ATTR = "data-feed-profile-link";

export const FEED_PROFILE_LINK_SELECTOR = `[${FEED_PROFILE_LINK_ATTR}]`;

/**
 * How far down the bars stuck to the top of the column reach. Bars can share a
 * place (the home title tucks under the tabs) or stand further down the page
 * (a profile's tabs before they stick), so the lowest edge counts, not a sum.
 */
export const getFeedScrollStickyBarHeight = (
  columnEl: HTMLElement | null
): number => {
  if (!columnEl) {
    return 0;
  }

  const columnTop = columnEl.getBoundingClientRect().top;
  let reach = 0;

  for (const bar of columnEl.querySelectorAll("[data-sticky-feed-bar]")) {
    const { bottom, top } = bar.getBoundingClientRect();

    if (bottom > top && top - columnTop <= reach + 1) {
      reach = Math.max(reach, bottom - columnTop);
    }
  }

  return reach;
};
