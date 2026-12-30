import { describe, expect, it } from "vitest";
import { isGroupBannedFeedPost } from "@/helpers/isGroupBannedFeedPost";
import type { PostFragment, RepostFragment } from "@/indexer/generated";

const BANNED = "0x1111111111111111111111111111111111111111";
const OTHER = "0x2222222222222222222222222222222222222222";

const bannedSet = new Set([BANNED.toLowerCase()]);

const post = (author: string): PostFragment =>
  ({
    __typename: "Post",
    author: { address: author },
    id: "1"
  }) as PostFragment;

const repost = (reposter: string, original: string): RepostFragment =>
  ({
    __typename: "Repost",
    author: { address: reposter },
    id: "2",
    repostOf: {
      __typename: "Post",
      author: { address: original },
      id: "3"
    }
  }) as RepostFragment;

describe("isGroupBannedFeedPost", () => {
  it("keeps posts when the banned set is empty", () => {
    expect(isGroupBannedFeedPost(post(BANNED), new Set())).toBe(false);
  });

  it("hides posts authored by a banned account", () => {
    expect(isGroupBannedFeedPost(post(BANNED), bannedSet)).toBe(true);
    expect(isGroupBannedFeedPost(post(OTHER), bannedSet)).toBe(false);
  });

  it("hides reposts by or of a banned account", () => {
    expect(isGroupBannedFeedPost(repost(BANNED, OTHER), bannedSet)).toBe(true);
    expect(isGroupBannedFeedPost(repost(OTHER, BANNED), bannedSet)).toBe(true);
    expect(isGroupBannedFeedPost(repost(OTHER, OTHER), bannedSet)).toBe(false);
  });

  it("matches addresses case-insensitively", () => {
    expect(
      isGroupBannedFeedPost(
        post("0x1111111111111111111111111111111111111111".toUpperCase()),
        bannedSet
      )
    ).toBe(true);
  });
});
