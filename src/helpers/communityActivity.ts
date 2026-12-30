interface Activity {
  timestamp: string;
  author?: { address: string };
}

/** A partial first page supplies a lower bound, never an invented weekly total. */
export const communityActivity = (
  items: Activity[],
  hasMore: boolean,
  now = Date.now()
) => {
  const start = now - 7 * 86400000;
  const recent = new Set<string>();
  let latest = 0;
  let oldest = Number.POSITIVE_INFINITY;
  for (const item of items) {
    const time = Date.parse(item.timestamp);
    if (!Number.isFinite(time) || time > now) continue;
    latest = Math.max(latest, time);
    oldest = Math.min(oldest, time);
    if (time >= start && item.author?.address)
      recent.add(item.author.address.toLowerCase());
  }
  return { authors: recent.size, latest, partial: hasMore && oldest >= start };
};
