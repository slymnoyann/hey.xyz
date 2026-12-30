import { describe, expect, it } from "vitest";
import { NotificationFeedType } from "@/data/enums";
import { countNotificationTabUnreadCounts } from "@/helpers/notifications/countNotificationTabUnreadCounts";
import {
  expandIndividualReactionNotifications,
  REACTION_UPVOTE_NOTIFICATION_ID_SUFFIX
} from "@/helpers/notifications/notificationFeed";
import { PostReactionType } from "@/indexer/generated";
import type { AnyNotificationFragment } from "@/types/notifications";

const lastSeen = "2026-01-01T00:00:00.000Z";

const reactionNotification = (
  id: string,
  reactions: Array<{
    address: string;
    reaction: PostReactionType;
    reactedAt?: string;
  }>,
  postId = "post-1"
): AnyNotificationFragment =>
  ({
    __typename: "ReactionNotification",
    id,
    post: {
      __typename: "Post",
      id: postId,
      slug: postId,
      timestamp: "2026-01-02T00:00:00.000Z"
    },
    reactions: reactions.map((entry) => ({
      account: { __typename: "Account", address: entry.address },
      reactions: [
        {
          reactedAt: entry.reactedAt ?? "2026-01-02T00:00:00.000Z",
          reaction: entry.reaction
        }
      ]
    }))
  }) as AnyNotificationFragment;

describe("countNotificationTabUnreadCounts reaction tabs", () => {
  it("counts upvote unreads on All and Likes", () => {
    const notifications = expandIndividualReactionNotifications([
      reactionNotification(
        "like-1",
        [{ address: "0x1", reaction: PostReactionType.Upvote }],
        "post-1"
      ),
      reactionNotification(
        "like-2",
        [{ address: "0x2", reaction: PostReactionType.Upvote }],
        "post-2"
      )
    ]);

    const counts = countNotificationTabUnreadCounts(
      notifications,
      lastSeen,
      []
    );

    expect(counts[NotificationFeedType.All]).toBe(2);
    expect(counts[NotificationFeedType.Likes]).toBe(2);
    expect(
      notifications.map((notification) => String(notification.id))
    ).toEqual([
      `like-1${REACTION_UPVOTE_NOTIFICATION_ID_SUFFIX}`,
      `like-2${REACTION_UPVOTE_NOTIFICATION_ID_SUFFIX}`
    ]);
  });

  it("drops a downvote-only notification from All and Likes", () => {
    const notifications = expandIndividualReactionNotifications([
      reactionNotification("dislike-1", [
        { address: "0x2", reaction: PostReactionType.Downvote }
      ])
    ]);

    const counts = countNotificationTabUnreadCounts(
      notifications,
      lastSeen,
      []
    );

    expect(notifications).toHaveLength(0);
    expect(counts[NotificationFeedType.All]).toBe(0);
    expect(counts[NotificationFeedType.Likes]).toBe(0);
  });

  it("keeps a mixed reaction notification as one like row", () => {
    const notifications = expandIndividualReactionNotifications([
      reactionNotification("mixed-1", [
        { address: "0x1", reaction: PostReactionType.Upvote },
        { address: "0x2", reaction: PostReactionType.Downvote }
      ])
    ]);

    const counts = countNotificationTabUnreadCounts(
      notifications,
      lastSeen,
      []
    );

    expect(notifications).toHaveLength(1);
    expect(counts[NotificationFeedType.All]).toBe(1);
    expect(counts[NotificationFeedType.Likes]).toBe(1);
  });

  it("keeps like unread independent after marking the like row read", () => {
    const notifications = expandIndividualReactionNotifications([
      reactionNotification("mixed-1", [
        { address: "0x1", reaction: PostReactionType.Upvote }
      ])
    ]);
    const likeId = `mixed-1${REACTION_UPVOTE_NOTIFICATION_ID_SUFFIX}`;

    const counts = countNotificationTabUnreadCounts(notifications, lastSeen, [
      likeId
    ]);

    expect(counts[NotificationFeedType.All]).toBe(0);
    expect(counts[NotificationFeedType.Likes]).toBe(0);
  });
});
