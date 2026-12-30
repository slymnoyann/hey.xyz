import { getStoreKeyName } from "@apollo/client/utilities";
import { describe, expect, it } from "vitest";
import {
  readPostReactionStatsFromCache,
  setPostReactionStatsInCache
} from "@/helpers/bumpPostShareStatInCache";
import { resolveShareStatCount } from "@/helpers/resolveShareStatCount";
import apolloCache from "@/indexer/apollo/cache";
import { PostReactionType } from "@/indexer/generated";

const postId = "post-reaction-cache";

describe("setPostReactionStatsInCache", () => {
  it("writes verified reaction counts that resolve below embedded stats", () => {
    const cacheId = apolloCache.identify({
      __typename: "Post",
      id: postId
    }) as string;
    const upvoteReactionsKey = getStoreKeyName("reactions", {
      request: { type: PostReactionType.Upvote }
    });
    const downvoteReactionsKey = getStoreKeyName("reactions", {
      request: { type: PostReactionType.Downvote }
    });

    apolloCache.restore({
      [cacheId]: {
        __typename: "Post",
        id: postId,
        stats: {
          __typename: "PostStats",
          [upvoteReactionsKey]: 45,
          [downvoteReactionsKey]: 0
        }
      }
    });

    setPostReactionStatsInCache(apolloCache, postId, {
      downvotes: 0,
      upvotes: 22
    });

    const extracted = apolloCache.extract();
    const storedStats = extracted[cacheId]?.stats;

    expect(storedStats?.[upvoteReactionsKey]).toBe(22);

    const fromCache = readPostReactionStatsFromCache(apolloCache, postId);
    expect(fromCache).toEqual({ downvotes: 0, upvotes: 22 });
    expect(resolveShareStatCount(45, fromCache?.upvotes)).toBe(22);
  });
});
