import type { ExplorePostFeedVirtualItem } from "@/helpers/collapseAdjacentExploreReposts";
import {
  isSidebarIntroFeedItem,
  type SidebarIntroFeedItem
} from "@/helpers/sidebarIntroFeedCards";
import { isSuggestedGroupsFeedItem } from "@/helpers/suggestedGroupsFeed";
import { collectPostTranslatableContents } from "@/helpers/translate/collectPostTranslatableContents";

export type ExploreFeedTranslationRow =
  | ExplorePostFeedVirtualItem
  | { id: string; variant: "whoToFollow" };

type ExploreFeedDisplayRow = ExploreFeedTranslationRow | SidebarIntroFeedItem;

export const isExploreFeedPostLikeItem = (
  row: ExploreFeedTranslationRow
): boolean =>
  row.variant === "post" ||
  row.variant === "collapsedDuplicateContent" ||
  row.variant === "collapsedReposts";

const appendUniqueContents = (
  seen: Set<string>,
  contents: string[],
  nextContents: string[]
): void => {
  for (const content of nextContents) {
    if (seen.has(content)) {
      continue;
    }

    seen.add(content);
    contents.push(content);
  }
};

export const collectExploreFeedTranslatableContents = (
  items: readonly ExploreFeedDisplayRow[]
): string[] => {
  const seen = new Set<string>();
  const contents: string[] = [];

  for (const row of items) {
    if (
      row.variant === "whoToFollow" ||
      isSidebarIntroFeedItem(row) ||
      isSuggestedGroupsFeedItem(row)
    ) {
      continue;
    }

    if (row.variant === "collapsedReposts") {
      appendUniqueContents(
        seen,
        contents,
        collectPostTranslatableContents(row.timelineItem.primary)
      );
      continue;
    }

    if (row.variant === "collapsedDuplicateContent") {
      appendUniqueContents(
        seen,
        contents,
        collectPostTranslatableContents(row.primary)
      );
      continue;
    }

    appendUniqueContents(
      seen,
      contents,
      collectPostTranslatableContents(row.post)
    );
  }

  return contents;
};
