import { HEY_APP } from "@/data/constants";
import { isPollVoteExecutedAction } from "@/helpers/pollActionDetect";
import type { AnyNotificationFragment } from "@/types/notifications";

const normalizeAddress = (address: string | null | undefined) =>
  address?.toLowerCase() ?? "";

const isHeyAppAddress = (address: string | null | undefined) =>
  normalizeAddress(address) === normalizeAddress(HEY_APP);

const isHeyAppPost = (
  post: { app?: { address?: string | null } | null } | null | undefined
): boolean => {
  if (!post?.app?.address) {
    return false;
  }

  return isHeyAppAddress(post.app.address);
};

const passesWhenPostAppUnknown = (
  post: { app?: { address?: string | null } | null } | null | undefined
): boolean => !post?.app?.address;

const isPostTipAction = (
  action: { __typename?: string } | null | undefined
): boolean => action?.__typename === "TippingPostActionExecuted";

const isAccountTipAction = (
  action: { __typename?: string } | null | undefined
): boolean => action?.__typename === "TippingAccountActionExecuted";

export const filterHeyAppNotifications = (
  notifications: readonly AnyNotificationFragment[]
): AnyNotificationFragment[] => {
  return notifications.filter((notification) => {
    switch (notification.__typename) {
      case "PostActionExecutedNotification": {
        const actions = notification.actions ?? [];

        if (
          actions.some(isPostTipAction) ||
          actions.some(isPollVoteExecutedAction)
        ) {
          return true;
        }

        if (passesWhenPostAppUnknown(notification.post)) {
          return true;
        }

        return isHeyAppPost(notification.post);
      }
      case "AccountActionExecutedNotification": {
        const actions = notification.actions ?? [];

        return actions.some(isAccountTipAction);
      }
      case "CommentNotification": {
        if (passesWhenPostAppUnknown(notification.comment)) {
          return true;
        }

        return isHeyAppPost(notification.comment);
      }
      case "MentionNotification":
      case "ReactionNotification":
      case "RepostNotification": {
        if (passesWhenPostAppUnknown(notification.post)) {
          return true;
        }

        return isHeyAppPost(notification.post);
      }
      case "QuoteNotification": {
        if (passesWhenPostAppUnknown(notification.quote)) {
          return true;
        }

        return isHeyAppPost(notification.quote);
      }
      default:
        return true;
    }
  });
};
