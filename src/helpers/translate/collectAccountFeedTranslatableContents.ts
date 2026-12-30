import { collectDiscussionThreadPosts } from "@/helpers/collectDiscussionThreadPosts";
import { collectPostTranslatableContents } from "@/helpers/translate/collectPostTranslatableContents";
import type { AnyPostFragment } from "@/indexer/generated";

interface CollectAccountFeedTranslatableContentsOptions {
  isRepliesFeed?: boolean;
}

export const collectAccountFeedTranslatableContents = (
  items: readonly AnyPostFragment[],
  options: CollectAccountFeedTranslatableContentsOptions = {}
): string[] => {
  const seen = new Set<string>();
  const contents: string[] = [];

  for (const post of items) {
    const posts = options.isRepliesFeed
      ? collectDiscussionThreadPosts(post)
      : [post];

    for (const threadPost of posts) {
      for (const content of collectPostTranslatableContents(threadPost)) {
        if (seen.has(content)) {
          continue;
        }

        seen.add(content);
        contents.push(content);
      }
    }
  }

  return contents;
};
