export const NEW_POST_HIGHLIGHT_DURATION_MS = 4_000;
const HIGHLIGHTS_HEAD_SNAPSHOT_SIZE = 15;

export const getNewPostsPillScrollThresholdPx = (): number => {
  if (typeof window === "undefined") {
    return 200;
  }

  return Math.min(window.innerHeight * 0.5, 300);
};

export const buildHighlightsHeadSnapshot = (headItemIds: string[]): string =>
  headItemIds.slice(0, HIGHLIGHTS_HEAD_SNAPSHOT_SIZE).join("\0");
