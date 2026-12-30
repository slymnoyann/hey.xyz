import { collapseDuplicateCommentNotifications } from "@/helpers/notifications/notificationFeed";
import { dedupePaginatedItems } from "@/indexer/apollo/helpers/cursorBasedPagination";
import type { AnyNotificationFragment } from "@/types/notifications";

const getNotificationId = (item: AnyNotificationFragment): string => {
  if (!("id" in item) || item.id == null) {
    return "";
  }

  return String(item.id);
};

const pairKey = (postId: string, account: string): string =>
  `${postId}\0${account.toLowerCase()}`;

const collectIncomingReactionPresence = (
  items: readonly AnyNotificationFragment[]
): {
  pairs: Set<string>;
  postIds: Set<string>;
} => {
  const pairs = new Set<string>();
  const postIds = new Set<string>();

  for (const item of items) {
    if (item.__typename !== "ReactionNotification") {
      continue;
    }

    const postId = String(item.post?.id ?? "");
    if (!postId) {
      continue;
    }

    postIds.add(postId);

    for (const entry of item.reactions ?? []) {
      const account = entry.account?.address;
      if (!account) {
        continue;
      }

      pairs.add(pairKey(postId, account));
    }
  }

  return { pairs, postIds };
};

const collectIncomingCommentIds = (
  items: readonly AnyNotificationFragment[]
): Set<string> => {
  const commentIds = new Set<string>();

  for (const item of items) {
    if (item.__typename !== "CommentNotification") {
      continue;
    }

    const commentId = String(item.comment?.id ?? "").trim();
    if (!commentId) {
      continue;
    }

    commentIds.add(commentId);
  }

  return commentIds;
};

/**
 * Soft-refresh merge for notification lists.
 * Incoming head wins for duplicate ids. Cached reaction notifications are
 * dropped only when the same post appears in the incoming head but none of
 * that notification's accounts are present for that post — a retracted
 * reactor. Reactions whose post is absent from the head are kept (older pages).
 * Cached comment notifications for a comment.id present in the head are
 * dropped so duplicate digests with new notification ids do not accumulate.
 */
export const mergeNotificationItemsAfterHeadRefresh = (
  incomingItems: readonly AnyNotificationFragment[],
  existingItems: readonly AnyNotificationFragment[]
): AnyNotificationFragment[] => {
  const incomingIds = new Set(
    incomingItems.map(getNotificationId).filter((id) => id.length > 0)
  );
  const { pairs: incomingReactionPairs, postIds: incomingReactionPostIds } =
    collectIncomingReactionPresence(incomingItems);
  const incomingCommentIds = collectIncomingCommentIds(incomingItems);

  const retainedExisting = existingItems.filter((item) => {
    const id = getNotificationId(item);

    if (id && incomingIds.has(id)) {
      return false;
    }

    if (item.__typename === "CommentNotification") {
      const commentId = String(item.comment?.id ?? "").trim();
      if (commentId && incomingCommentIds.has(commentId)) {
        return false;
      }

      return true;
    }

    if (item.__typename !== "ReactionNotification") {
      return true;
    }

    const postId = String(item.post?.id ?? "");
    if (!postId || !incomingReactionPostIds.has(postId)) {
      return true;
    }

    const accounts = (item.reactions ?? [])
      .map((entry) => entry.account?.address)
      .filter((address): address is string => Boolean(address));

    if (accounts.length === 0) {
      return false;
    }

    return accounts.some((account) =>
      incomingReactionPairs.has(pairKey(postId, account))
    );
  });

  return collapseDuplicateCommentNotifications(
    dedupePaginatedItems([...incomingItems, ...retainedExisting])
  );
};
