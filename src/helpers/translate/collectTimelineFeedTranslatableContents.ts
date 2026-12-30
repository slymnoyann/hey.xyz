import { collectPostTranslatableContents } from "@/helpers/translate/collectPostTranslatableContents";
import type { TimelineItemFragment } from "@/indexer/generated";

export const collectTimelineFeedTranslatableContents = (
  items: readonly TimelineItemFragment[]
): string[] => {
  const seen = new Set<string>();
  const contents: string[] = [];

  for (const item of items) {
    for (const content of collectPostTranslatableContents(item.primary)) {
      if (seen.has(content)) {
        continue;
      }

      seen.add(content);
      contents.push(content);
    }
  }

  return contents;
};
