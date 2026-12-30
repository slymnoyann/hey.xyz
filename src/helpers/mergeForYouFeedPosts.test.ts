import { describe, expect, it } from "vitest";
import {
  mergeForYouFeedPosts,
  mergeForYouFeedRefreshHead
} from "@/helpers/mergeForYouFeedPosts";
import type { AnyPostFragment } from "@/indexer/generated";

const post = (id: string, timestamp: string): AnyPostFragment =>
  ({
    __typename: "Post",
    id,
    timestamp
  }) as AnyPostFragment;

describe("mergeForYouFeedPosts", () => {
  it("dedupes by id and sorts newest first", () => {
    const older = post("a", "2026-01-01T00:00:00.000Z");
    const newer = post("b", "2026-07-01T00:00:00.000Z");
    const duplicate = post("a", "2026-03-01T00:00:00.000Z");

    expect(mergeForYouFeedPosts([older, newer, duplicate])).toEqual([
      newer,
      older
    ]);
  });

  it("keeps existing tail under a refresh head", () => {
    const older = post("a", "2026-01-01T00:00:00.000Z");
    const middle = post("b", "2026-03-01T00:00:00.000Z");
    const newest = post("c", "2026-07-01T00:00:00.000Z");

    expect(
      mergeForYouFeedRefreshHead([newest, middle], [middle, older])
    ).toEqual([newest, middle, older]);
  });

  it("keeps the existing list when the refresh head is empty", () => {
    const older = post("a", "2026-01-01T00:00:00.000Z");

    expect(mergeForYouFeedRefreshHead([], [older])).toEqual([older]);
  });
});
