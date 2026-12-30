import { NotificationFeedType } from "@/data/enums";
import { getNotificationTimestamp } from "@/helpers/getNotificationTimestamp";
import { filterHeyAppNotifications } from "@/helpers/notifications/filterHeyAppNotifications";
import { filterSelfInteractionNotifications } from "@/helpers/notifications/filterSelfInteractionNotifications";
import isDeletedNotification from "@/helpers/notifications/isDeletedNotification";
import { selectUpvotedReactionAccounts } from "@/helpers/notifications/selectUpvotedReactionAccounts";
import type { TranslationKey } from "@/i18n/createTranslator";
import type { ReactionNotificationFragment } from "@/indexer/generated";
import type { AnyNotificationFragment } from "@/types/notifications";

export const sortNotificationsByTimestamp = (
  items: readonly AnyNotificationFragment[]
): AnyNotificationFragment[] => {
  return items.toSorted((first, second) => {
    const firstTimestamp = getNotificationTimestamp(first);
    const secondTimestamp = getNotificationTimestamp(second);

    if (!firstTimestamp || !secondTimestamp) {
      return 0;
    }

    return (
      new Date(secondTimestamp).getTime() - new Date(firstTimestamp).getTime()
    );
  });
};

const TIP_NOTIFICATION_EXPANDED_ID_SUFFIX = ":tip:";
export const REACTION_UPVOTE_NOTIFICATION_ID_SUFFIX = ":reaction:upvote";

export const getNotificationStableId = (
  notification: Pick<AnyNotificationFragment, "id"> | { id?: unknown }
): string => {
  if (!("id" in notification) || notification.id == null) {
    return "";
  }

  const id = String(notification.id);
  const tipSuffixIndex = id.indexOf(TIP_NOTIFICATION_EXPANDED_ID_SUFFIX);

  if (tipSuffixIndex >= 0) {
    return id.slice(0, tipSuffixIndex);
  }

  // Keep :reaction:upvote so like unread state stays independent.
  return id;
};

const expandTipActionsInNotification = <
  TNotification extends { actions: readonly unknown[]; id: unknown }
>(
  notification: TNotification,
  isTipAction: (action: TNotification["actions"][number]) => boolean
): TNotification[] => {
  const tipActions = notification.actions.filter(isTipAction);
  const otherActions = notification.actions.filter(
    (action) => !isTipAction(action)
  );

  if (tipActions.length <= 1) {
    return [notification];
  }

  const expanded = tipActions.map((action, index) => ({
    ...notification,
    actions: [action],
    id: `${String(notification.id)}${TIP_NOTIFICATION_EXPANDED_ID_SUFFIX}${index}`
  }));

  if (otherActions.length > 0) {
    expanded.push({
      ...notification,
      actions: otherActions,
      id: String(notification.id)
    });
  }

  return expanded;
};

export const expandIndividualTipNotifications = (
  notifications: AnyNotificationFragment[]
): AnyNotificationFragment[] => {
  const expanded: AnyNotificationFragment[] = [];

  for (const notification of notifications) {
    if (notification.__typename === "AccountActionExecutedNotification") {
      expanded.push(
        ...expandTipActionsInNotification(
          notification,
          (action) => action.__typename === "TippingAccountActionExecuted"
        )
      );
      continue;
    }

    if (notification.__typename === "PostActionExecutedNotification") {
      expanded.push(
        ...expandTipActionsInNotification(
          notification,
          (action) => action.__typename === "TippingPostActionExecuted"
        )
      );
      continue;
    }

    expanded.push(notification);
  }

  if (expanded.length === notifications.length) {
    return expanded;
  }

  return sortNotificationsByTimestamp(expanded);
};

const getReactionAccountAddress = (
  entry: ReactionNotificationFragment["reactions"][number]
): string => String(entry.account?.address ?? "").toLowerCase();

const getReactionEntryLatestTime = (
  entry: ReactionNotificationFragment["reactions"][number]
): number => {
  let latest = Number.NEGATIVE_INFINITY;

  for (const reaction of entry.reactions ?? []) {
    const time = new Date(reaction.reactedAt).getTime();
    if (Number.isFinite(time)) {
      latest = Math.max(latest, time);
    }
  }

  return latest;
};

const mergeReactionAccountEntries = (
  first: ReactionNotificationFragment["reactions"],
  second: ReactionNotificationFragment["reactions"]
): ReactionNotificationFragment["reactions"] => {
  const byAddress = new Map<
    string,
    ReactionNotificationFragment["reactions"][number]
  >();

  for (const entry of [...first, ...second]) {
    const address = getReactionAccountAddress(entry);
    if (!address) {
      continue;
    }

    const existing = byAddress.get(address);
    if (
      !existing ||
      getReactionEntryLatestTime(entry) >= getReactionEntryLatestTime(existing)
    ) {
      byAddress.set(address, entry);
    }
  }

  return [...byAddress.values()];
};

/**
 * Collapses duplicate reaction rows for the same post (e.g. two API
 * ReactionNotification ids that both expand into likes for one post).
 */
const mergeDuplicateReactionNotificationsByPost = (
  notifications: AnyNotificationFragment[]
): AnyNotificationFragment[] => {
  const merged: AnyNotificationFragment[] = [];
  const reactionIndexByPostId = new Map<string, number>();

  for (const notification of notifications) {
    if (notification.__typename !== "ReactionNotification") {
      merged.push(notification);
      continue;
    }

    const postId = String(notification.post?.id ?? "");

    if (!postId) {
      merged.push(notification);
      continue;
    }

    const existingIndex = reactionIndexByPostId.get(postId);

    if (existingIndex === undefined) {
      reactionIndexByPostId.set(postId, merged.length);
      merged.push(notification);
      continue;
    }

    const existing = merged[existingIndex];
    if (existing.__typename !== "ReactionNotification") {
      continue;
    }

    const existingTime = getNotificationTimestamp(existing);
    const nextTime = getNotificationTimestamp(notification);
    const preferNext =
      Boolean(nextTime) &&
      Boolean(existingTime) &&
      new Date(nextTime as string).getTime() >
        new Date(existingTime as string).getTime();

    const primary = preferNext ? notification : existing;
    const secondary = preferNext ? existing : notification;

    merged[existingIndex] = {
      ...primary,
      reactions: mergeReactionAccountEntries(
        primary.reactions ?? [],
        secondary.reactions ?? []
      )
    } as ReactionNotificationFragment;
  }

  return merged;
};

export const expandIndividualReactionNotifications = (
  notifications: AnyNotificationFragment[]
): AnyNotificationFragment[] => {
  const expanded: AnyNotificationFragment[] = [];
  let didChange = false;

  for (const notification of notifications) {
    if (notification.__typename !== "ReactionNotification") {
      expanded.push(notification);
      continue;
    }

    const baseId = String(notification.id).replaceAll(
      REACTION_UPVOTE_NOTIFICATION_ID_SUFFIX,
      ""
    );
    const upvoted = selectUpvotedReactionAccounts(notification);

    didChange = true;

    if (upvoted.length === 0) {
      continue;
    }

    expanded.push({
      ...notification,
      id: `${baseId}${REACTION_UPVOTE_NOTIFICATION_ID_SUFFIX}`,
      reactions: upvoted
    });
  }

  if (!didChange) {
    return notifications;
  }

  return sortNotificationsByTimestamp(
    mergeDuplicateReactionNotificationsByPost(expanded)
  );
};

export const filterVisibleNotifications = (
  notifications: AnyNotificationFragment[],
  viewerAddress?: string
): AnyNotificationFragment[] => {
  const visible = filterHeyAppNotifications(
    notifications.filter((notification) => !isDeletedNotification(notification))
  );

  if (!viewerAddress) {
    return visible;
  }

  return filterSelfInteractionNotifications(visible, viewerAddress);
};

/**
 * Lens emits overlapping FollowNotification digests (sliding follower windows).
 * Keep the newest of each overlapping group; preserve non-overlapping digests.
 * Expects notifications already sorted newest-first.
 */
export const collapseOverlappingFollowNotifications = (
  notifications: AnyNotificationFragment[]
): AnyNotificationFragment[] => {
  const seenFollowerAddresses = new Set<string>();
  const collapsed: AnyNotificationFragment[] = [];

  for (const notification of notifications) {
    if (notification.__typename !== "FollowNotification") {
      collapsed.push(notification);
      continue;
    }

    const addresses = (notification.followers ?? [])
      .map((follower) =>
        String(follower.account?.address ?? "")
          .trim()
          .toLowerCase()
      )
      .filter(Boolean);

    if (addresses.length === 0) {
      continue;
    }

    const hasOverlap = addresses.some((address) =>
      seenFollowerAddresses.has(address)
    );

    if (hasOverlap) {
      continue;
    }

    for (const address of addresses) {
      seenFollowerAddresses.add(address);
    }

    collapsed.push(notification);
  }

  return collapsed;
};

/**
 * Lens can emit multiple CommentNotification rows for the same comment
 * (different notification ids, same comment.id / slug). Keep the newest;
 * expects notifications already sorted newest-first.
 */
export const collapseDuplicateCommentNotifications = (
  notifications: AnyNotificationFragment[]
): AnyNotificationFragment[] => {
  const seenCommentIds = new Set<string>();
  const collapsed: AnyNotificationFragment[] = [];

  for (const notification of notifications) {
    if (notification.__typename !== "CommentNotification") {
      collapsed.push(notification);
      continue;
    }

    const commentId = String(notification.comment?.id ?? "").trim();

    if (!commentId) {
      collapsed.push(notification);
      continue;
    }

    if (seenCommentIds.has(commentId)) {
      continue;
    }

    seenCommentIds.add(commentId);
    collapsed.push(notification);
  }

  return collapsed;
};

/** The post a notification is about, for the kinds a single post can trigger together. */
const postNotificationSubjectId = (
  notification: AnyNotificationFragment
): string | null => {
  const post =
    notification.__typename === "CommentNotification"
      ? notification.comment
      : notification.__typename === "QuoteNotification"
        ? notification.quote
        : notification.__typename === "MentionNotification"
          ? notification.post
          : null;
  const id = String(post?.id ?? "").trim();

  return id || null;
};

/** Higher wins when one post triggered several of these kinds. */
const POST_NOTIFICATION_PRIORITY: Record<string, number> = {
  CommentNotification: 3,
  MentionNotification: 1,
  QuoteNotification: 2
};

/**
 * One post, one notification.
 *
 * Lens sends a notification per relationship, so a single post can arrive two
 * or three times: a reply that tags you is both "commented on your post" and
 * "mentioned you", a quote that tags you is both "quoted" and "mentioned", and
 * a post that tags you twice is two mentions. The reader sees one event, so
 * only the most specific row stays: a comment over a quote over a mention, and
 * the newest of equals. Rows of other kinds, and rows with no post id, pass
 * through. Order is kept; expects newest-first input.
 */
export const collapseOverlappingPostNotifications = (
  notifications: AnyNotificationFragment[]
): AnyNotificationFragment[] => {
  const winners = new Map<string, AnyNotificationFragment>();

  for (const notification of notifications) {
    const subjectId = postNotificationSubjectId(notification);

    if (!subjectId) {
      continue;
    }

    const current = winners.get(subjectId);
    const priority =
      POST_NOTIFICATION_PRIORITY[notification.__typename ?? ""] ?? 0;
    const currentPriority = current
      ? (POST_NOTIFICATION_PRIORITY[current.__typename ?? ""] ?? 0)
      : -1;

    // Strictly higher only: among equals the first (newest) stays.
    if (priority > currentPriority) {
      winners.set(subjectId, notification);
    }
  }

  return notifications.filter((notification) => {
    const subjectId = postNotificationSubjectId(notification);

    return !subjectId || winners.get(subjectId) === notification;
  });
};

type NotificationFeedRow = {
  id: string;
  kind: "notification";
  notification: AnyNotificationFragment;
};

export const buildNotificationFeedRows = (
  notifications: AnyNotificationFragment[]
): NotificationFeedRow[] => {
  const rows: NotificationFeedRow[] = [];

  for (const notification of notifications) {
    if (!("id" in notification)) {
      continue;
    }

    rows.push({
      id: notification.id,
      kind: "notification",
      notification
    });
  }

  return rows;
};

export const isTipNotification = (
  notification: AnyNotificationFragment
): boolean => {
  if (notification.__typename === "PostActionExecutedNotification") {
    const actions = notification.actions ?? [];

    return (
      actions.length > 0 &&
      actions.every(
        (action) => action.__typename === "TippingPostActionExecuted"
      )
    );
  }

  if (notification.__typename === "AccountActionExecutedNotification") {
    const actions = notification.actions ?? [];

    return (
      actions.length > 0 &&
      actions.every(
        (action) => action.__typename === "TippingAccountActionExecuted"
      )
    );
  }

  return false;
};

export const getNotificationTabsForType = (
  notification: AnyNotificationFragment
): NotificationFeedType[] => {
  switch (notification.__typename) {
    case "MentionNotification":
      return [NotificationFeedType.Mentions];
    case "CommentNotification":
      return [NotificationFeedType.Comments];
    case "ReactionNotification": {
      const upvoted = selectUpvotedReactionAccounts(notification);

      return upvoted.length > 0 ? [NotificationFeedType.Likes] : [];
    }
    case "PostActionExecutedNotification":
    case "AccountActionExecutedNotification":
      return [
        isTipNotification(notification)
          ? NotificationFeedType.Tips
          : NotificationFeedType.PostActions
      ];
    default:
      return [];
  }
};

export const filterReactionNotificationForFeedTab = (
  notification: AnyNotificationFragment,
  feedType: NotificationFeedType
): AnyNotificationFragment | null => {
  if (notification.__typename !== "ReactionNotification") {
    return notification;
  }

  if (feedType !== NotificationFeedType.Likes) {
    return notification;
  }

  const reactions = selectUpvotedReactionAccounts(notification);

  if (reactions.length === 0) {
    return null;
  }

  return {
    ...notification,
    reactions
  } as ReactionNotificationFragment;
};

export const getEmptyNotificationMessageKey = (
  feedType: NotificationFeedType
): TranslationKey => {
  switch (feedType) {
    case NotificationFeedType.Comments:
      return "notifications.emptyComments";
    case NotificationFeedType.Mentions:
      return "notifications.emptyMentions";
    case NotificationFeedType.Likes:
      return "notifications.emptyLikes";
    case NotificationFeedType.Tips:
      return "notifications.emptyTips";
    case NotificationFeedType.PostActions:
      return "notifications.emptyActions";
    default:
      return "notifications.emptyInbox";
  }
};
