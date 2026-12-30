export const roundFeedLayoutPx = (value: number): number =>
  Number.isFinite(value) ? Math.round(value) : 0;
