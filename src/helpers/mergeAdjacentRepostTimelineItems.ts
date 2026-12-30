import {
  areSamePublication,
  dedupeRepostsById
} from "@/helpers/publicationIdentity";
import type { TimelineItemFragment } from "@/indexer/generated";

const timelineItemShowsRepostAggregation = (
  item: TimelineItemFragment
): boolean => {
  const { primary, reposts } = item;
  if (!reposts.length) {
    return false;
  }
  return reposts.every((repost) =>
    areSamePublication(repost.repostOf, primary)
  );
};

export const mergeAdjacentRepostTimelineItems = (
  items: TimelineItemFragment[]
): TimelineItemFragment[] => {
  if (items.length < 2) {
    return items;
  }

  const out: TimelineItemFragment[] = [];
  for (const item of items) {
    const last = out[out.length - 1];
    if (
      last &&
      timelineItemShowsRepostAggregation(last) &&
      timelineItemShowsRepostAggregation(item) &&
      areSamePublication(last.primary, item.primary)
    ) {
      out[out.length - 1] = {
        ...last,
        reposts: dedupeRepostsById([...last.reposts, ...item.reposts])
      };
      continue;
    }
    out.push(item);
  }
  return out;
};
