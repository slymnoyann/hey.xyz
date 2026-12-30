import { describe, expect, it } from "vitest";
import { HEY_APP } from "@/data/constants";
import { mergeNotificationItemsAfterHeadRefresh } from "@/helpers/notifications/mergeNotificationItemsAfterHeadRefresh";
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
  reactedAt: string,
  reaction: PostReactionType = PostReactionType.Downvote,
  options?: { account?: string; postId?: string }
): AnyNotificationFragment => {
  const postId = options?.postId ?? "post-1";
  const account = options?.account ?? "0x1";

  return {
    __typename: "ReactionNotification",
    id,
    post: { ...heyPost, id: postId, slug: postId },
    reactions: [
      {
        account: { __typename: "Account", address: account },
        reactions: [{ reactedAt, reaction }]
      }
    ]
  } as AnyNotificationFragment;
};

const mentionNotification = (
  id: string,
  timestamp: string
): AnyNotificationFragment =>
  ({
    __typename: "MentionNotification",
    id,
    post: { ...heyPost, id, slug: id, timestamp }
  }) as AnyNotificationFragment;

describe("mergeNotificationItemsAfterHeadRefresh", () => {
  it("prefers incoming reaction payload when the same id is refreshed", () => {
    const existing = reactionNotification(
      "rx-1",
      "2026-01-03T12:00:00.000Z",
      PostReactionType.Downvote
    );
    const incoming = reactionNotification(
      "rx-1",
      "2026-01-03T12:00:00.000Z",
      PostReactionType.Upvote
    );

    const merged = mergeNotificationItemsAfterHeadRefresh(
      [incoming],
      [existing]
    );

    expect(merged).toHaveLength(1);
    expect(merged[0]).toBe(incoming);
  });

  it("drops cached reaction when same post is in head but account is missing", () => {
    const retractedDislike = reactionNotification(
      "rx-retracted",
      "2026-01-03T18:00:00.000Z",
      PostReactionType.Downvote,
      { account: "0xGone", postId: "post-1" }
    );
    const incomingHead = reactionNotification(
      "rx-new",
      "2026-01-03T12:00:00.000Z",
      PostReactionType.Upvote,
      { account: "0xStillHere", postId: "post-1" }
    );

    const merged = mergeNotificationItemsAfterHeadRefresh(
      [incomingHead],
      [retractedDislike]
    );

    expect(merged.map((item) => String(item.id))).toEqual(["rx-new"]);
  });

  it("keeps cached reaction when its post is absent from the head", () => {
    const olderDislike = reactionNotification(
      "rx-older",
      "2026-01-01T00:00:00.000Z",
      PostReactionType.Downvote,
      { postId: "post-older" }
    );
    const incomingHead = reactionNotification(
      "rx-new",
      "2026-01-03T12:00:00.000Z",
      PostReactionType.Upvote,
      { postId: "post-new" }
    );

    const merged = mergeNotificationItemsAfterHeadRefresh(
      [incomingHead],
      [olderDislike]
    );

    expect(merged.map((item) => String(item.id))).toEqual([
      "rx-new",
      "rx-older"
    ]);
  });

  it("keeps non-reaction notifications that are only in the cache", () => {
    const incomingHead = mentionNotification(
      "mention-new",
      "2026-01-03T12:00:00.000Z"
    );
    const cachedMention = mentionNotification(
      "mention-old",
      "2026-01-03T18:00:00.000Z"
    );

    const merged = mergeNotificationItemsAfterHeadRefresh(
      [incomingHead],
      [cachedMention]
    );

    expect(merged.map((item) => String(item.id))).toEqual([
      "mention-new",
      "mention-old"
    ]);
  });

  it("drops cached comment digests when the same comment is in the head", () => {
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

    const incomingHead = commentNotification(
      "comment-notif-new",
      "comment-shared",
      "2026-01-03T12:00:00.000Z"
    );
    const cachedDuplicate = commentNotification(
      "comment-notif-old",
      "comment-shared",
      "2026-01-03T11:00:00.000Z"
    );
    const cachedOther = commentNotification(
      "comment-notif-other",
      "comment-other",
      "2026-01-02T00:00:00.000Z"
    );

    const merged = mergeNotificationItemsAfterHeadRefresh(
      [incomingHead],
      [cachedDuplicate, cachedOther]
    );

    expect(merged.map((item) => String(item.id))).toEqual([
      "comment-notif-new",
      "comment-notif-other"
    ]);
  });

  it("collapses duplicate comment digests inside the incoming head", () => {
    const commentNotification = (
      id: string,
      commentId: string
    ): AnyNotificationFragment =>
      ({
        __typename: "CommentNotification",
        comment: {
          ...heyPost,
          id: commentId,
          slug: commentId,
          timestamp: "2026-01-03T12:00:00.000Z"
        },
        id
      }) as AnyNotificationFragment;

    const merged = mergeNotificationItemsAfterHeadRefresh(
      [
        commentNotification("comment-notif-a", "comment-shared"),
        commentNotification("comment-notif-b", "comment-shared")
      ],
      []
    );

    expect(merged.map((item) => String(item.id))).toEqual(["comment-notif-a"]);
  });
});
