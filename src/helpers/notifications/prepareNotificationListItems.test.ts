import { describe, expect, it } from "vitest";
import { HEY_APP } from "@/data/constants";
import { NotificationFeedType } from "@/data/enums";
import { REACTION_UPVOTE_NOTIFICATION_ID_SUFFIX } from "@/helpers/notifications/notificationFeed";
import {
  countPreparedNotificationListItems,
  prepareNotificationListItems
} from "@/helpers/notifications/prepareNotificationListItems";
import { PostReactionType } from "@/indexer/generated";
import type { AnyNotificationFragment } from "@/types/notifications";

const heyPost = {
  __typename: "Post" as const,
  app: { address: HEY_APP },
  id: "post-1",
  slug: "post-1",
  timestamp: "2026-01-02T00:00:00.000Z"
};

const reactionNotification = (
  id: string,
  reaction: PostReactionType,
  postId = `post-${id}`
): AnyNotificationFragment =>
  ({
    __typename: "ReactionNotification",
    id,
    post: { ...heyPost, id: postId, slug: postId },
    reactions: [
      {
        account: { __typename: "Account", address: `0x${id}` },
        reactions: [
          {
            reactedAt: "2026-01-02T00:00:00.000Z",
            reaction
          }
        ]
      }
    ]
  }) as AnyNotificationFragment;

const postNotification = (
  typename: "CommentNotification" | "MentionNotification" | "QuoteNotification",
  id: string,
  postId: string,
  timestamp = "2026-01-02T00:00:00.000Z"
): AnyNotificationFragment => {
  const post = { ...heyPost, id: postId, slug: postId, timestamp };
  const field =
    typename === "CommentNotification"
      ? "comment"
      : typename === "QuoteNotification"
        ? "quote"
        : "post";

  return { __typename: typename, id, [field]: post } as AnyNotificationFragment;
};

const kinds = (items: AnyNotificationFragment[]) =>
  items.map((item) => `${item.__typename}:${"id" in item ? item.id : ""}`);

describe("one notification per post", () => {
  it("keeps the comment when a reply also mentions you, in either order", () => {
    expect(
      kinds(
        prepareNotificationListItems([
          postNotification("MentionNotification", "m1", "reply-1"),
          postNotification("CommentNotification", "c1", "reply-1")
        ])
      )
    ).toEqual(["CommentNotification:c1"]);

    expect(
      kinds(
        prepareNotificationListItems([
          postNotification("CommentNotification", "c2", "reply-2"),
          postNotification("MentionNotification", "m2", "reply-2")
        ])
      )
    ).toEqual(["CommentNotification:c2"]);
  });

  it("keeps the quote when a quote also mentions you", () => {
    expect(
      kinds(
        prepareNotificationListItems([
          postNotification("MentionNotification", "m3", "quote-1"),
          postNotification("QuoteNotification", "q3", "quote-1")
        ])
      )
    ).toEqual(["QuoteNotification:q3"]);
  });

  it("shows one mention for a post that tags you twice", () => {
    expect(
      kinds(
        prepareNotificationListItems([
          postNotification("MentionNotification", "m4", "post-4"),
          postNotification("MentionNotification", "m5", "post-4")
        ])
      )
    ).toHaveLength(1);
  });

  it("leaves separate posts alone", () => {
    expect(
      kinds(
        prepareNotificationListItems([
          postNotification("CommentNotification", "c6", "reply-6"),
          postNotification("MentionNotification", "m7", "post-7"),
          postNotification("QuoteNotification", "q8", "quote-8")
        ])
      )
    ).toHaveLength(3);
  });
});

describe("prepareNotificationListItems", () => {
  it("prepares one like row per post and drops downvote-only rows", () => {
    const items = [
      reactionNotification("1", PostReactionType.Upvote),
      reactionNotification("2", PostReactionType.Downvote),
      reactionNotification("3", PostReactionType.Upvote),
      reactionNotification("4", PostReactionType.Downvote)
    ];

    const allPrepared = prepareNotificationListItems(
      items,
      undefined,
      NotificationFeedType.All
    );
    const likesPrepared = prepareNotificationListItems(
      items,
      undefined,
      NotificationFeedType.Likes
    );

    expect(allPrepared.map((item) => String(item.id))).toEqual([
      `1${REACTION_UPVOTE_NOTIFICATION_ID_SUFFIX}`,
      `3${REACTION_UPVOTE_NOTIFICATION_ID_SUFFIX}`
    ]);
    expect(likesPrepared.map((item) => String(item.id))).toEqual([
      `1${REACTION_UPVOTE_NOTIFICATION_ID_SUFFIX}`,
      `3${REACTION_UPVOTE_NOTIFICATION_ID_SUFFIX}`
    ]);
  });

  it("counts All visibility the same as Likes", () => {
    const items = [
      reactionNotification("1", PostReactionType.Upvote),
      reactionNotification("2", PostReactionType.Upvote),
      reactionNotification("3", PostReactionType.Downvote)
    ];

    expect(
      countPreparedNotificationListItems(
        items,
        undefined,
        NotificationFeedType.All
      )
    ).toBe(2);
    expect(
      countPreparedNotificationListItems(
        items,
        undefined,
        NotificationFeedType.Likes
      )
    ).toBe(2);
  });

  it("merges duplicate like notifications for the same post in All", () => {
    const items = [
      reactionNotification("dup-a", PostReactionType.Upvote, "post-shared"),
      reactionNotification("dup-b", PostReactionType.Upvote, "post-shared")
    ];

    const prepared = prepareNotificationListItems(
      items,
      undefined,
      NotificationFeedType.All
    );

    expect(prepared).toHaveLength(1);
    expect(prepared[0]?.__typename).toBe("ReactionNotification");
    if (prepared[0]?.__typename === "ReactionNotification") {
      expect(prepared[0].reactions).toHaveLength(2);
    }
  });

  it("keeps one comment notification per comment id", () => {
    const commentNotification = (
      id: string,
      commentId: string,
      timestamp: string
    ): AnyNotificationFragment =>
      ({
        __typename: "CommentNotification",
        comment: {
          ...heyPost,
          id: commentId,
          slug: commentId,
          timestamp
        },
        id
      }) as AnyNotificationFragment;

    const items = [
      commentNotification(
        "comment-notif-a",
        "comment-shared",
        "2026-07-20T00:01:00.000Z"
      ),
      commentNotification(
        "comment-notif-b",
        "comment-shared",
        "2026-07-20T00:00:00.000Z"
      ),
      commentNotification(
        "comment-notif-c",
        "comment-other",
        "2026-07-19T00:00:00.000Z"
      )
    ];

    const prepared = prepareNotificationListItems(
      items,
      undefined,
      NotificationFeedType.All
    );

    expect(prepared.map((item) => String(item.id))).toEqual([
      "comment-notif-a",
      "comment-notif-c"
    ]);
  });

  it("keeps the newest follow digest and drops overlapping older digests", () => {
    const followNotification = (
      id: string,
      followedAt: string,
      addresses: string[]
    ): AnyNotificationFragment =>
      ({
        __typename: "FollowNotification",
        followers: addresses.map((address) => ({
          account: { __typename: "Account", address },
          followedAt
        })),
        id
      }) as AnyNotificationFragment;

    const items = [
      followNotification("follow-new", "2026-07-20T00:00:00.000Z", [
        "0xa",
        "0xb",
        "0xc"
      ]),
      followNotification("follow-old-overlap", "2026-07-11T00:00:00.000Z", [
        "0xb",
        "0xc",
        "0xd"
      ]),
      followNotification("follow-unrelated", "2026-06-01T00:00:00.000Z", [
        "0xz"
      ])
    ];

    const prepared = prepareNotificationListItems(
      items,
      undefined,
      NotificationFeedType.All
    );

    expect(prepared.map((item) => String(item.id))).toEqual([
      "follow-new",
      "follow-unrelated"
    ]);
  });
});
