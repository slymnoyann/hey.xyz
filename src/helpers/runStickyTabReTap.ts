const STICKY_TAB_RE_TAP_SCROLL_THRESHOLD_PX = 80;

interface RunStickyTabReTapOptions {
  scrollElement: HTMLElement | null;
  thresholdPx?: number;
  onScrollToTop: () => void;
  onSoftRefresh: () => void;
}

const getStickyTabScrollTop = (scrollElement: HTMLElement | null): number =>
  scrollElement?.scrollTop ?? window.scrollY;

export const runStickyTabReTap = ({
  scrollElement,
  thresholdPx = STICKY_TAB_RE_TAP_SCROLL_THRESHOLD_PX,
  onScrollToTop,
  onSoftRefresh
}: RunStickyTabReTapOptions): void => {
  if (getStickyTabScrollTop(scrollElement) > thresholdPx) {
    onScrollToTop();
    return;
  }

  onSoftRefresh();
};
