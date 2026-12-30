import { describe, expect, it } from "vitest";
import { HEY_APP } from "@/data/constants";
import { CONTRACTS } from "@/data/contracts";
import {
  filterLowSubstanceHighlightsPosts,
  HIGHLIGHTS_MIN_CAPTION_CHARS,
  HIGHLIGHTS_MIN_MEDIA_CAPTION_CHARS,
  isLowSubstanceHighlightsPost
} from "@/helpers/isLowSubstanceHighlightsPost";
import type { AnyPostFragment, PostFragment } from "@/indexer/generated";

const FEED_ADDRESS = "0x1111111111111111111111111111111111111111";

const LONG_CAPTION =
  "gm everyone, markets open in an hour and a half today after the opening bell and I wanted to share a longer note so this greeting is not treated as a thin caption";

const LONG_NEWS_CAPTION =
  "Major grain terminals were hit in the Black Sea attack overnight and operators are still assessing damage across the corridor after several hours of disruption to shipping traffic.";

const heyApp = () => ({
  __typename: "EvmAddress" as const,
  address: HEY_APP
});

const basePost = (overrides: Partial<PostFragment> = {}): PostFragment =>
  ({
    __typename: "Post",
    app: heyApp(),
    author: { __typename: "Account", address: FEED_ADDRESS },
    feed: { __typename: "PostFeedInfo", address: FEED_ADDRESS },
    id: "100",
    isDeleted: false,
    metadata: { __typename: "TextOnlyMetadata", content: "hello" },
    operations: {
      __typename: "LoggedInPostOperations",
      hasBookmarked: false,
      hasDownvoted: false,
      hasExecutedSocialPaymentAction: false,
      hasReported: false,
      hasUpvoted: false
    },
    rules: null,
    stats: {
      __typename: "PostStats",
      bookmarks: 0,
      collects: 0,
      comments: 0,
      downvotes: 0,
      quotes: 0,
      reposts: 0,
      tips: 0,
      upvotes: 0
    },
    ...overrides
  }) as PostFragment;

describe("isLowSubstanceHighlightsPost", () => {
  it("hides gm/gn greeting slang", () => {
    expect(
      isLowSubstanceHighlightsPost(
        basePost({
          metadata: { __typename: "TextOnlyMetadata", content: "gm" }
        }) as AnyPostFragment
      )
    ).toBe(true);
    expect(
      isLowSubstanceHighlightsPost(
        basePost({
          metadata: { __typename: "TextOnlyMetadata", content: "gm gn ☀️" }
        }) as AnyPostFragment
      )
    ).toBe(true);
  });

  it("hides short gm/gn text", () => {
    expect(
      isLowSubstanceHighlightsPost(
        basePost({
          metadata: { __typename: "TextOnlyMetadata", content: "gm frens" }
        }) as AnyPostFragment
      )
    ).toBe(true);
  });

  it("hides concatenated and stretched gm/gn runs", () => {
    expect(
      isLowSubstanceHighlightsPost(
        basePost({
          metadata: { __typename: "TextOnlyMetadata", content: "GNGN fam 🥱" }
        }) as AnyPostFragment
      )
    ).toBe(true);
    expect(
      isLowSubstanceHighlightsPost(
        basePost({
          metadata: {
            __typename: "TextOnlyMetadata",
            content: "gngngngn"
          }
        }) as AnyPostFragment
      )
    ).toBe(true);
    expect(
      isLowSubstanceHighlightsPost(
        basePost({
          metadata: { __typename: "TextOnlyMetadata", content: "gmgm gmgn" }
        }) as AnyPostFragment
      )
    ).toBe(true);
  });

  it("hides short words that only contain gn as a substring", () => {
    expect(
      isLowSubstanceHighlightsPost(
        basePost({
          metadata: { __typename: "TextOnlyMetadata", content: "gnome" }
        }) as AnyPostFragment
      )
    ).toBe(true);
  });

  it("hides short good morning/evening/night text", () => {
    expect(
      isLowSubstanceHighlightsPost(
        basePost({
          metadata: {
            __typename: "TextOnlyMetadata",
            content: "Good morning"
          }
        }) as AnyPostFragment
      )
    ).toBe(true);
    expect(
      isLowSubstanceHighlightsPost(
        basePost({
          metadata: {
            __typename: "TextOnlyMetadata",
            content: "Good evening 🌙"
          }
        }) as AnyPostFragment
      )
    ).toBe(true);
    expect(
      isLowSubstanceHighlightsPost(
        basePost({
          metadata: {
            __typename: "TextOnlyMetadata",
            content: "Good Night"
          }
        }) as AnyPostFragment
      )
    ).toBe(true);
  });

  it("hides all captions shorter than the Keşfet length floor", () => {
    expect(LONG_CAPTION.length).toBeGreaterThanOrEqual(
      HIGHLIGHTS_MIN_CAPTION_CHARS
    );
    expect(
      isLowSubstanceHighlightsPost(
        basePost({
          metadata: { __typename: "TextOnlyMetadata", content: "lol" }
        }) as AnyPostFragment
      )
    ).toBe(true);
    expect(
      isLowSubstanceHighlightsPost(
        basePost({
          metadata: { __typename: "TextOnlyMetadata", content: "good luck" }
        }) as AnyPostFragment
      )
    ).toBe(true);
    expect(
      isLowSubstanceHighlightsPost(
        basePost({
          metadata: {
            __typename: "TextOnlyMetadata",
            content: LONG_CAPTION.slice(0, HIGHLIGHTS_MIN_CAPTION_CHARS - 1)
          }
        }) as AnyPostFragment
      )
    ).toBe(true);
  });

  it("hides onchain gm-only commands", () => {
    expect(
      isLowSubstanceHighlightsPost(
        basePost({
          metadata: { __typename: "TextOnlyMetadata", content: "gm:base" }
        }) as AnyPostFragment
      )
    ).toBe(true);
  });

  it("keeps longer prose", () => {
    expect(
      isLowSubstanceHighlightsPost(
        basePost({
          metadata: {
            __typename: "TextOnlyMetadata",
            content: LONG_CAPTION
          }
        }) as AnyPostFragment
      )
    ).toBe(false);
  });

  it("keeps short captions when the post has an Orb poll action", () => {
    expect(
      isLowSubstanceHighlightsPost(
        basePost({
          actions: [
            {
              __typename: "UnknownPostAction",
              address: CONTRACTS.pollVoteAction
            }
          ],
          metadata: {
            __typename: "TextOnlyMetadata",
            content: "HEY Polling Test"
          }
        }) as AnyPostFragment
      )
    ).toBe(false);
  });

  it("hides short captions even with an image", () => {
    expect(
      isLowSubstanceHighlightsPost(
        basePost({
          metadata: {
            __typename: "ImageMetadata",
            content: "just a photo",
            image: { item: "https://example.com/photo.jpg" }
          }
        }) as AnyPostFragment
      )
    ).toBe(true);
    expect(
      isLowSubstanceHighlightsPost(
        basePost({
          metadata: {
            __typename: "ImageMetadata",
            content: "GM 🌸",
            image: { item: "https://example.com/cat.jpg" }
          }
        }) as AnyPostFragment
      )
    ).toBe(true);
  });

  it("keeps image and link posts when the caption is at least 50 characters", () => {
    const mediaCaption =
      "Sunset over the Bosphorus from the ferry deck tonight, calm water.";

    expect(mediaCaption.length).toBeGreaterThanOrEqual(
      HIGHLIGHTS_MIN_MEDIA_CAPTION_CHARS
    );
    expect(mediaCaption.length).toBeLessThan(HIGHLIGHTS_MIN_CAPTION_CHARS);
    expect(
      isLowSubstanceHighlightsPost(
        basePost({
          metadata: {
            __typename: "ImageMetadata",
            content: mediaCaption,
            image: { item: "https://example.com/photo.jpg" }
          }
        }) as AnyPostFragment
      )
    ).toBe(false);
    expect(
      isLowSubstanceHighlightsPost(
        basePost({
          metadata: {
            __typename: "LinkMetadata",
            content: mediaCaption,
            sharingLink: "https://www.bbc.com/news"
          }
        }) as AnyPostFragment
      )
    ).toBe(false);
    // Still rejects text-only posts of the same 50-149 char length.
    expect(
      isLowSubstanceHighlightsPost(
        basePost({
          metadata: {
            __typename: "TextOnlyMetadata",
            content: mediaCaption
          }
        }) as AnyPostFragment
      )
    ).toBe(true);
    // Rejects image posts shorter than the 50-char media floor.
    expect(
      isLowSubstanceHighlightsPost(
        basePost({
          metadata: {
            __typename: "ImageMetadata",
            content: mediaCaption.slice(
              0,
              HIGHLIGHTS_MIN_MEDIA_CAPTION_CHARS - 1
            ),
            image: { item: "https://example.com/photo.jpg" }
          }
        }) as AnyPostFragment
      )
    ).toBe(true);
  });

  it("keeps image posts when the caption is 150 characters or longer", () => {
    expect(
      isLowSubstanceHighlightsPost(
        basePost({
          metadata: {
            __typename: "ImageMetadata",
            content: LONG_CAPTION,
            image: { item: "https://example.com/photo.jpg" }
          }
        }) as AnyPostFragment
      )
    ).toBe(false);
  });

  it("hides short link captions", () => {
    expect(
      isLowSubstanceHighlightsPost(
        basePost({
          metadata: {
            __typename: "LinkMetadata",
            content: "read this",
            sharingLink: "https://www.bbc.com/news"
          }
        }) as AnyPostFragment
      )
    ).toBe(true);
  });

  it("keeps link metadata posts with captions at the length floor", () => {
    expect(LONG_NEWS_CAPTION.length).toBeGreaterThanOrEqual(
      HIGHLIGHTS_MIN_CAPTION_CHARS
    );
    expect(
      isLowSubstanceHighlightsPost(
        basePost({
          metadata: {
            __typename: "LinkMetadata",
            content: LONG_NEWS_CAPTION,
            sharingLink: "https://www.bbc.com/news"
          }
        }) as AnyPostFragment
      )
    ).toBe(false);
  });

  it("filters a mixed list", () => {
    const gm = basePost({
      id: "1",
      metadata: { __typename: "TextOnlyMetadata", content: "gn" }
    }) as AnyPostFragment;
    const news = basePost({
      id: "2",
      metadata: {
        __typename: "TextOnlyMetadata",
        content: LONG_NEWS_CAPTION
      }
    }) as AnyPostFragment;

    expect(
      filterLowSubstanceHighlightsPosts([gm, news]).map((post) => post.id)
    ).toEqual(["2"]);
  });
});
