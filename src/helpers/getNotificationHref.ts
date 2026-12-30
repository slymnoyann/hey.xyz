import getAccount from "@/helpers/getAccount";
import { getGroupPath } from "@/helpers/groupSlugs";
import type { AnyNotificationFragment } from "@/types/notifications";

const postPath = (
  slug: string | number | bigint | undefined | null
): string | null => {
  if (slug === undefined || slug === null) {
    return null;
  }
  return `/posts/${String(slug)}`;
};

export const getNotificationHref = (
  notification: AnyNotificationFragment
): string | null => {
  switch (notification.__typename) {
    case "CommentNotification":
      return postPath(notification.comment.slug);
    case "MentionNotification":
      return postPath(notification.post.slug);
    case "QuoteNotification":
      return postPath(notification.quote.slug);
    case "ReactionNotification":
      return postPath(notification.post.slug);
    case "RepostNotification":
      return postPath(notification.post.slug);
    case "PostActionExecutedNotification":
      return postPath(notification.post.slug);
    case "FollowNotification": {
      const first = notification.followers[0]?.account;
      if (!first) {
        return null;
      }
      const { link } = getAccount(first);
      return link || `/account/${first.address}`;
    }
    case "GroupMembershipRequestApprovedNotification":
      return getGroupPath(notification.group.address);
    case "GroupMembershipRequestRejectedNotification":
      return getGroupPath(notification.group.address);
    case "AccountActionExecutedNotification": {
      const action = notification.actions[0];
      if (!action) {
        return null;
      }
      if (
        action.__typename === "TippingAccountActionExecuted" ||
        action.__typename === "UnknownAccountActionExecuted"
      ) {
        const { link } = getAccount(action.executedBy);
        return link || `/account/${action.executedBy.address}`;
      }
      return null;
    }
    case "TokenDistributedNotification":
      return "/wallet";
    default:
      return null;
  }
};
