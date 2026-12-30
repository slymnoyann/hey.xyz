import type { AnyNotificationFragment } from "@/types/notifications";

const normalizeAddress = (address: string | null | undefined) =>
  address?.toLowerCase() ?? "";

const isViewerAccount = (
  accountAddress: string | null | undefined,
  viewerAddress: string
) => normalizeAddress(accountAddress) === normalizeAddress(viewerAddress);

const hasActorAddresses = (
  entries: ReadonlyArray<{ account?: { address?: string | null } | null }>
) => entries.some((entry) => Boolean(entry.account?.address));

const stripSelfInteractionNotification = (
  notification: AnyNotificationFragment,
  viewerAddress: string
): AnyNotificationFragment | null => {
  switch (notification.__typename) {
    case "ReactionNotification": {
      if (
        !notification.reactions?.length ||
        !hasActorAddresses(notification.reactions)
      ) {
        return notification;
      }

      const reactions = notification.reactions.filter(
        (reaction) => !isViewerAccount(reaction.account?.address, viewerAddress)
      );

      if (reactions.length === 0) {
        return null;
      }

      if (reactions.length === notification.reactions.length) {
        return notification;
      }

      return { ...notification, reactions };
    }
    case "RepostNotification": {
      if (
        !notification.reposts?.length ||
        !hasActorAddresses(notification.reposts)
      ) {
        return notification;
      }

      const reposts = notification.reposts.filter(
        (repost) => !isViewerAccount(repost.account?.address, viewerAddress)
      );

      if (reposts.length === 0) {
        return null;
      }

      if (reposts.length === notification.reposts.length) {
        return notification;
      }

      return { ...notification, reposts };
    }
    case "CommentNotification": {
      if (!notification.comment?.author?.address) {
        return notification;
      }

      if (isViewerAccount(notification.comment.author.address, viewerAddress)) {
        return null;
      }

      return notification;
    }
    case "QuoteNotification": {
      if (!notification.quote?.author?.address) {
        return notification;
      }

      if (isViewerAccount(notification.quote.author.address, viewerAddress)) {
        return null;
      }

      return notification;
    }
    case "MentionNotification": {
      if (!notification.post?.author?.address) {
        return notification;
      }

      if (isViewerAccount(notification.post.author.address, viewerAddress)) {
        return null;
      }

      return notification;
    }
    case "PostActionExecutedNotification": {
      if (
        !notification.actions?.length ||
        !notification.actions.some(
          (action) => "executedBy" in action && action.executedBy?.address
        )
      ) {
        return notification;
      }

      const actions = notification.actions.filter((action) => {
        if (!("executedBy" in action)) {
          return true;
        }

        return !isViewerAccount(action.executedBy?.address, viewerAddress);
      });

      if (actions.length === 0) {
        return null;
      }

      if (actions.length === notification.actions.length) {
        return notification;
      }

      return { ...notification, actions };
    }
    case "AccountActionExecutedNotification": {
      if (
        !notification.actions?.length ||
        !notification.actions.some(
          (action) => "executedBy" in action && action.executedBy?.address
        )
      ) {
        return notification;
      }

      const actions = notification.actions.filter((action) => {
        if (!("executedBy" in action)) {
          return true;
        }

        return !isViewerAccount(action.executedBy?.address, viewerAddress);
      });

      if (actions.length === 0) {
        return null;
      }

      if (actions.length === notification.actions.length) {
        return notification;
      }

      return { ...notification, actions };
    }
    default:
      return notification;
  }
};

export const filterSelfInteractionNotifications = (
  notifications: readonly AnyNotificationFragment[],
  viewerAddress: string
): AnyNotificationFragment[] => {
  const filtered: AnyNotificationFragment[] = [];

  for (const notification of notifications) {
    const next = stripSelfInteractionNotification(notification, viewerAddress);

    if (next) {
      filtered.push(next);
    }
  }

  return filtered;
};
