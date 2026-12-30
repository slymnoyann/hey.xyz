/**
 * PostBody's "show more" clamp for a feed row, applied to the server view's
 * copy: the same line estimate (shouldTruncateFeedPostBody) for the reader's
 * layout, and the same markup PostTranslatedMarkup gives the clamped body —
 * inside the translation reserve when the body offers a translation, after
 * the body shell otherwise.
 */
import {
  getFeedShowMoreRowPx,
  shouldTruncateFeedPostBody
} from "@/data/feedItemSizeEstimate";
import type { FeedViewportTier } from "@/helpers/mobileFeedPerformance";

const CLAMP_CLASSES = [
  "max-h-[7lh]",
  "overflow-hidden",
  "[mask-image:linear-gradient(to_bottom,black_82%,transparent_100%)]"
];

const showMoreRow = (label: string): HTMLElement => {
  const row = document.createElement("div");
  const button = document.createElement("button");
  row.className = "post-show-more mt-0.5 flex";
  button.setAttribute("aria-expanded", "false");
  button.className =
    "font-medium text-sm text-text-primary transition-colors duration-150 ease-standard hover:text-brand-text hover:underline relative after:absolute after:-inset-x-2 after:-inset-y-3.5 after:content-[''] outline-none focus-visible:bg-surface-hover";
  button.type = "button";
  button.textContent = label;
  row.append(button);
  return row;
};

export const applyFeedTruncation = (
  markup: HTMLElement,
  content: string,
  tier: FeedViewportTier,
  offersTranslation: boolean,
  label: string
): void => {
  if (!label || !shouldTruncateFeedPostBody(content, tier)) {
    return;
  }

  // markup ← swap div ← overflow div ← markup wrap ← body shell
  const overflow = markup.parentElement?.parentElement;
  const wrap = overflow?.parentElement;
  const shell = wrap?.parentElement;

  if (!overflow || !wrap || !shell) {
    return;
  }

  markup.classList.add(...CLAMP_CLASSES);

  if (offersTranslation) {
    overflow.className = "min-h-0 overflow-hidden";
    wrap.classList.add("flex", "flex-col", "overflow-hidden");
    const reserve = document.createElement("div");
    reserve.className = "shrink-0";
    reserve.style.minHeight = `${getFeedShowMoreRowPx(tier)}px`;
    reserve.append(showMoreRow(label));
    wrap.append(reserve);
    return;
  }

  shell.after(showMoreRow(label));
};
