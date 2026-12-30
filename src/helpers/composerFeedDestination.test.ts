import { describe, expect, it } from "vitest";
import { LENS_GLOBAL_FEED } from "@/data/constants";
import {
  COMPOSER_FEED_PROFILE,
  COMPOSER_FEED_UNSET,
  resolvePublishFeedAddress
} from "@/helpers/composerFeedDestination";

const PARENT_FEED = "0xParentFeed000000000000000000000000000001";
const COMPOSER_FEED = "0xComposerFeed0000000000000000000000000002";

describe("resolvePublishFeedAddress", () => {
  it("uses referenced post feed for comments", () => {
    expect(
      resolvePublishFeedAddress({
        composerFeed: COMPOSER_FEED,
        isComment: true,
        isQuote: false,
        referencedPost: { feed: { address: PARENT_FEED } }
      })
    ).toBe(PARENT_FEED);
  });

  it("uses referenced post feed for quotes", () => {
    expect(
      resolvePublishFeedAddress({
        composerFeed: COMPOSER_FEED,
        isComment: false,
        isQuote: true,
        referencedPost: { feed: { address: PARENT_FEED } }
      })
    ).toBe(PARENT_FEED);
  });

  it("omits feed for comments when referenced post has none", () => {
    expect(
      resolvePublishFeedAddress({
        composerFeed: COMPOSER_FEED,
        isComment: true,
        isQuote: false,
        referencedPost: { feed: null }
      })
    ).toBeUndefined();
  });

  it("uses composer destination for new posts", () => {
    expect(
      resolvePublishFeedAddress({
        composerFeed: COMPOSER_FEED,
        isComment: false,
        isQuote: false
      })
    ).toBe(COMPOSER_FEED);
  });

  it("omits feed for unset composer destinations", () => {
    expect(
      resolvePublishFeedAddress({
        composerFeed: COMPOSER_FEED_UNSET,
        isComment: false,
        isQuote: false
      })
    ).toBeUndefined();
  });

  it("uses the Lens global feed for profile composer destinations", () => {
    expect(
      resolvePublishFeedAddress({
        composerFeed: COMPOSER_FEED_PROFILE,
        isComment: false,
        isQuote: false
      })
    ).toBe(LENS_GLOBAL_FEED);
  });
});
