import { describe, expect, it } from "vitest";
import { HEY_APP } from "@/data/constants";
import { CONTRACTS } from "@/data/contracts";
import {
  filterVisibleHomeFeedAnyPosts,
  filterVisibleHomeFeedTimelineItems,
  shouldShowInHeyHomeFeed
} from "@/helpers/filterVisibleHomeFeed";
import type {
  AnyPostFragment,
  PostFragment,
  TimelineItemFragment
} from "@/indexer/generated";
import { PostRuleType } from "@/indexer/generated";

const FEED_ADDRESS = "0x1111111111111111111111111111111111111111";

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

describe("shouldShowInHeyHomeFeed", () => {
  it("shows Hey app posts from unmuted authors", () => {
    const root = basePost({ id: "99" }) as AnyPostFragment;

    expect(shouldShowInHeyHomeFeed(root)).toBe(true);
  });

  it("hides posts from muted authors", () => {
    const root = basePost({
      author: {
        __typename: "Account",
        address: FEED_ADDRESS,
        operations: {
          __typename: "LoggedInAccountOperations",
          hasBlockedMe: false,
          isBlockedByMe: false,
          isMutedByMe: true
        }
      },
      id: "99"
    }) as AnyPostFragment;

    expect(shouldShowInHeyHomeFeed(root)).toBe(false);
  });

  it("hides reposts of muted authors", () => {
    const repost = {
      __typename: "Repost",
      app: heyApp(),
      author: {
        __typename: "Account",
        address: "0x2222222222222222222222222222222222222222",
        operations: {
          __typename: "LoggedInAccountOperations",
          hasBlockedMe: false,
          isBlockedByMe: false,
          isMutedByMe: false
        }
      },
      id: "200",
      repostOf: basePost({
        author: {
          __typename: "Account",
          address: FEED_ADDRESS,
          operations: {
            __typename: "LoggedInAccountOperations",
            hasBlockedMe: false,
            isBlockedByMe: false,
            isMutedByMe: true
          }
        },
        id: "99"
      })
    } as AnyPostFragment;

    expect(shouldShowInHeyHomeFeed(repost)).toBe(false);
  });

  it("hides V2-era originals without a V2 rule and keeps older V1 originals", () => {
    const v1Rule = {
      __typename: "PostRule" as const,
      address: CONTRACTS.socialPaymentPostRuleV1,
      id: CONTRACTS.socialPaymentPostRuleV1,
      type: PostRuleType.Unknown
    };
    const afterV2 = basePost({
      id: "v1-new",
      rules: { anyOf: [], required: [v1Rule] },
      timestamp: "2026-08-30T13:21:00.000Z"
    }) as AnyPostFragment;
    const beforeV2 = basePost({
      id: "v1-old",
      rules: { anyOf: [], required: [v1Rule] },
      timestamp: "2026-08-30T13:20:57.000Z"
    }) as AnyPostFragment;

    expect(shouldShowInHeyHomeFeed(afterV2)).toBe(false);
    expect(shouldShowInHeyHomeFeed(beforeV2)).toBe(true);
  });

  it("hides V2-era originals that omit the V2 post rule", () => {
    const unpaid = basePost({
      id: "unpaid-new",
      timestamp: "2026-08-30T13:21:00.000Z"
    }) as AnyPostFragment;

    expect(shouldShowInHeyHomeFeed(unpaid)).toBe(false);
  });

  it("shows V2-era poll originals even without a V2 rule", () => {
    const pollPost = basePost({
      actions: [
        {
          __typename: "UnknownPostAction",
          address: CONTRACTS.pollVoteAction
        }
      ],
      id: "poll-new",
      timestamp: "2026-08-30T13:21:00.000Z"
    }) as AnyPostFragment;

    expect(shouldShowInHeyHomeFeed(pollPost)).toBe(true);
  });
});

describe("filterVisibleHomeFeedAnyPosts", () => {
  it("filters muted authors out of home feed lists", () => {
    const visible = basePost({ id: "1" }) as AnyPostFragment;
    const muted = basePost({
      author: {
        __typename: "Account",
        address: FEED_ADDRESS,
        operations: {
          __typename: "LoggedInAccountOperations",
          hasBlockedMe: false,
          isBlockedByMe: false,
          isMutedByMe: true
        }
      },
      id: "2"
    }) as AnyPostFragment;

    expect(filterVisibleHomeFeedAnyPosts([visible, muted])).toEqual([visible]);
  });
});

describe("filterVisibleHomeFeedTimelineItems", () => {
  const muted = {
    __typename: "Account",
    address: "0x2222222222222222222222222222222222222222",
    operations: { isMutedByMe: true }
  } as PostFragment["author"];
  const item = (comments: PostFragment[], isFollowedByMe = true) =>
    ({
      comments,
      id: "item",
      primary: basePost({
        author: {
          __typename: "Account",
          address: FEED_ADDRESS,
          operations: { isFollowedByMe }
        } as PostFragment["author"]
      }),
      reposts: []
    }) as unknown as TimelineItemFragment;

  it("hides a muted person's comment but keeps a followed author's post", () => {
    const [row] = filterVisibleHomeFeedTimelineItems([
      item([basePost({ author: muted, id: "1" }), basePost({ id: "2" })])
    ]);

    expect(row?.comments.map((comment) => comment.id)).toEqual(["2"]);
    expect(
      filterVisibleHomeFeedTimelineItems([
        item([basePost({ author: muted, id: "1" })])
      ])
    ).toHaveLength(1);
  });

  it("hides a reply to a muted person, and a post only it brought", () => {
    const reply = basePost({
      commentOn: basePost({ author: muted, id: "1" }) as never,
      id: "2"
    });

    expect(
      filterVisibleHomeFeedTimelineItems([item([reply], false)])
    ).toHaveLength(0);
  });
});
