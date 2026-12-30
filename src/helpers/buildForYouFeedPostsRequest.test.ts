import { describe, expect, it } from "vitest";
import {
  chunkFeedAddresses,
  LENS_POSTS_FILTER_FEEDS_MAX
} from "@/helpers/buildForYouFeedPostsRequest";

describe("chunkFeedAddresses", () => {
  it("returns empty for no addresses", () => {
    expect(chunkFeedAddresses([])).toEqual([]);
  });

  it("keeps a short list as one chunk", () => {
    const feeds = Array.from({ length: 12 }, (_, index) => `0x${index}`);
    expect(chunkFeedAddresses(feeds)).toEqual([feeds]);
  });

  it("splits at the Lens feeds max", () => {
    const feeds = Array.from(
      { length: LENS_POSTS_FILTER_FEEDS_MAX + 3 },
      (_, index) => `0x${index}`
    );
    const chunks = chunkFeedAddresses(feeds);

    expect(chunks).toHaveLength(2);
    expect(chunks[0]).toHaveLength(LENS_POSTS_FILTER_FEEDS_MAX);
    expect(chunks[1]).toHaveLength(3);
    expect(chunks.flat()).toEqual(feeds);
  });
});
