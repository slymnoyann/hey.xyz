import type { AnyNotificationFragment } from "@/types/notifications";

const isDeletedNotification = (
  notification: AnyNotificationFragment
): boolean => {
  switch (notification.__typename) {
    case "CommentNotification":
      return notification.comment?.isDeleted ?? false;
    case "MentionNotification":
    case "ReactionNotification":
    case "RepostNotification":
    case "PostActionExecutedNotification":
      return notification.post?.isDeleted ?? false;
    case "QuoteNotification":
      return notification.quote?.isDeleted ?? false;
    default:
      return false;
  }
};

export default isDeletedNotification;
