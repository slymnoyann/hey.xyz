import { describe, expect, it } from "vitest";
import { HEY_APP } from "@/data/constants";
import { CONTRACTS } from "@/data/contracts";
import {
  SOCIAL_PAYMENT_POST_RULE_V2_FIRST_BLOCK_TIMESTAMP_MS,
  shouldHideV2EraV1OriginalFromFeeds
} from "@/helpers/shouldHideV2EraV1OriginalFromFeeds";
import type { AnyPostFragment, PostFragment } from "@/indexer/generated";
import { PostRuleType } from "@/indexer/generated";

const FEED_ADDRESS = "0x1111111111111111111111111111111111111111";

const BEFORE_V2 = "2026-08-30T13:20:57.000Z";
const AT_V2 = new Date(
  SOCIAL_PAYMENT_POST_RULE_V2_FIRST_BLOCK_TIMESTAMP_MS
).toISOString();
const AFTER_V2 = "2026-08-30T13:21:00.000Z";

const heyApp = () => ({
  __typename: "EvmAddress" as const,
  address: HEY_APP
});

const unknownRule = (address: string) => ({
  __typename: "PostRule" as const,
  address,
  id: address,
  type: PostRuleType.Unknown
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
    operations: null,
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
    timestamp: AFTER_V2,
    ...overrides
  }) as PostFragment;

describe("shouldHideV2EraV1OriginalFromFeeds", () => {
  it("hides V1 original posts created at or after the V2 deploy", () => {
    const atDeploy = basePost({
      rules: {
        anyOf: [],
        required: [unknownRule(CONTRACTS.socialPaymentPostRuleV1)]
      },
      timestamp: AT_V2
    }) as AnyPostFragment;
    const afterDeploy = basePost({
      rules: {
        anyOf: [],
        required: [unknownRule(CONTRACTS.socialPaymentPostRuleV1)]
      },
      timestamp: AFTER_V2
    }) as AnyPostFragment;

    expect(shouldHideV2EraV1OriginalFromFeeds(atDeploy)).toBe(true);
    expect(shouldHideV2EraV1OriginalFromFeeds(afterDeploy)).toBe(true);
  });

  it("keeps V1 original posts created before the V2 deploy", () => {
    const post = basePost({
      rules: {
        anyOf: [],
        required: [unknownRule(CONTRACTS.socialPaymentPostRuleV1)]
      },
      timestamp: BEFORE_V2
    }) as AnyPostFragment;

    expect(shouldHideV2EraV1OriginalFromFeeds(post)).toBe(false);
  });

  it("hides legacy-rule originals after the V2 deploy", () => {
    const post = basePost({
      rules: {
        anyOf: [unknownRule(CONTRACTS.socialPaymentPostRuleLegacy)],
        required: []
      },
      timestamp: AFTER_V2
    }) as AnyPostFragment;

    expect(shouldHideV2EraV1OriginalFromFeeds(post)).toBe(true);
  });

  it("keeps current and previous V2 originals after the V2 deploy", () => {
    const current = basePost({
      rules: {
        anyOf: [],
        required: [unknownRule(CONTRACTS.socialPaymentPostRule)]
      },
      timestamp: AFTER_V2
    }) as AnyPostFragment;
    const previous = basePost({
      rules: {
        anyOf: [],
        required: [unknownRule(CONTRACTS.socialPaymentPostRuleV2Previous)]
      },
      timestamp: AFTER_V2
    }) as AnyPostFragment;

    expect(shouldHideV2EraV1OriginalFromFeeds(current)).toBe(false);
    expect(shouldHideV2EraV1OriginalFromFeeds(previous)).toBe(false);
  });

  it("keeps comments after the V2 deploy even without a V2 rule", () => {
    const comment = basePost({
      commentOn: { __typename: "Post", id: "99" },
      id: "101",
      root: { __typename: "Post", id: "99" },
      rules: {
        anyOf: [],
        required: [unknownRule(CONTRACTS.socialPaymentPostRuleV1)]
      },
      timestamp: AFTER_V2
    }) as AnyPostFragment;

    expect(shouldHideV2EraV1OriginalFromFeeds(comment)).toBe(false);
  });

  it("hides quotes after the V2 deploy unless they carry a V2 rule", () => {
    const unpaidQuote = basePost({
      id: "102",
      quoteOf: { __typename: "Post", id: "99" },
      timestamp: AFTER_V2
    }) as AnyPostFragment;
    const v1Quote = basePost({
      id: "103",
      quoteOf: { __typename: "Post", id: "99" },
      rules: {
        anyOf: [],
        required: [unknownRule(CONTRACTS.socialPaymentPostRuleV1)]
      },
      timestamp: AFTER_V2
    }) as AnyPostFragment;
    const v2Quote = basePost({
      id: "104",
      quoteOf: { __typename: "Post", id: "99" },
      rules: {
        anyOf: [],
        required: [unknownRule(CONTRACTS.socialPaymentPostRule)]
      },
      timestamp: AFTER_V2
    }) as AnyPostFragment;

    expect(shouldHideV2EraV1OriginalFromFeeds(unpaidQuote)).toBe(true);
    expect(shouldHideV2EraV1OriginalFromFeeds(v1Quote)).toBe(true);
    expect(shouldHideV2EraV1OriginalFromFeeds(v2Quote)).toBe(false);
  });

  it("hides reposts of V2-era V1 originals using the original timestamp", () => {
    const hidden = {
      __typename: "Repost",
      app: heyApp(),
      author: { __typename: "Account", address: FEED_ADDRESS },
      id: "200",
      isDeleted: false,
      repostOf: basePost({
        rules: {
          anyOf: [],
          required: [unknownRule(CONTRACTS.socialPaymentPostRuleV1)]
        },
        timestamp: AFTER_V2
      }),
      slug: "200",
      timestamp: AFTER_V2
    } as AnyPostFragment;
    const historic = {
      __typename: "Repost",
      app: heyApp(),
      author: { __typename: "Account", address: FEED_ADDRESS },
      id: "201",
      isDeleted: false,
      repostOf: basePost({
        rules: {
          anyOf: [],
          required: [unknownRule(CONTRACTS.socialPaymentPostRuleV1)]
        },
        timestamp: BEFORE_V2
      }),
      slug: "201",
      timestamp: AFTER_V2
    } as AnyPostFragment;

    expect(shouldHideV2EraV1OriginalFromFeeds(hidden)).toBe(true);
    expect(shouldHideV2EraV1OriginalFromFeeds(historic)).toBe(false);
  });

  it("keeps originals that also carry a V2 rule", () => {
    const post = basePost({
      rules: {
        anyOf: [],
        required: [
          unknownRule(CONTRACTS.socialPaymentPostRuleV1),
          unknownRule(CONTRACTS.socialPaymentPostRule)
        ]
      },
      timestamp: AFTER_V2
    }) as AnyPostFragment;

    expect(shouldHideV2EraV1OriginalFromFeeds(post)).toBe(false);
  });

  it("hides originals without a V2 rule after the V2 deploy", () => {
    const unpaid = basePost({ timestamp: AFTER_V2 }) as AnyPostFragment;

    expect(shouldHideV2EraV1OriginalFromFeeds(unpaid)).toBe(true);
  });

  it("keeps originals without a V2 rule created before the V2 deploy", () => {
    const unpaid = basePost({ timestamp: BEFORE_V2 }) as AnyPostFragment;

    expect(shouldHideV2EraV1OriginalFromFeeds(unpaid)).toBe(false);
  });

  it("keeps V2-era originals that carry an Orb poll action", () => {
    const pollPost = basePost({
      actions: [
        {
          __typename: "UnknownPostAction",
          address: CONTRACTS.pollVoteAction
        }
      ],
      timestamp: AFTER_V2
    }) as AnyPostFragment;

    expect(shouldHideV2EraV1OriginalFromFeeds(pollPost)).toBe(false);
  });

  it("hides reposts of V2-era originals that omit the V2 post rule", () => {
    const unpaidRepost = {
      __typename: "Repost",
      app: heyApp(),
      author: { __typename: "Account", address: FEED_ADDRESS },
      id: "202",
      isDeleted: false,
      repostOf: basePost({ timestamp: AFTER_V2 }),
      slug: "202",
      timestamp: AFTER_V2
    } as AnyPostFragment;

    expect(shouldHideV2EraV1OriginalFromFeeds(unpaidRepost)).toBe(true);
  });

  it("keeps V1 originals when timestamp is missing", () => {
    const post = basePost({
      rules: {
        anyOf: [],
        required: [unknownRule(CONTRACTS.socialPaymentPostRuleV1)]
      },
      timestamp: undefined
    }) as AnyPostFragment;

    expect(shouldHideV2EraV1OriginalFromFeeds(post)).toBe(false);
  });
});
