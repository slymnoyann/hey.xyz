import type { TimelineItemFragment } from "@/indexer/generated";

export const isFollowingCommentTimelineItem = (
  item: TimelineItemFragment
): boolean =>
  (item.comments?.length ?? 0) > 0 || Boolean(item.primary.commentOn);

const publicationId = (post: { id: unknown } | null | undefined): string =>
  post ? String(post.id) : "";

/**
 * One timeline row can bundle every follow-graph comment on a post.
 * Split those into single comments. A reply to a comment keeps only that
 * parent comment, not the root post or the other replies.
 */
export const expandFollowingCommentItems = (
  items: readonly TimelineItemFragment[]
): TimelineItemFragment[] => {
  const seenCommentIds = new Set<string>();
  const expanded: TimelineItemFragment[] = [];

  for (const item of items) {
    const comments = item.comments ?? [];

    if (comments.length === 0) {
      if (item.primary.commentOn) {
        const commentId = publicationId(item.primary);

        if (seenCommentIds.has(commentId)) {
          continue;
        }

        seenCommentIds.add(commentId);
      }

      expanded.push(item);
      continue;
    }

    for (const comment of comments) {
      const commentId = publicationId(comment);

      if (seenCommentIds.has(commentId)) {
        continue;
      }

      seenCommentIds.add(commentId);
      const parent = comment.commentOn;
      const isReplyToComment =
        parent != null && publicationId(parent) !== publicationId(item.primary);

      // Keep `primary` as the root post for both direct comments and replies so
      // the feed can render the actual post the comment sits under. A reply is
      // distinguished by its `commentOn` pointing at another comment.
      expanded.push({
        ...item,
        comments: [comment],
        id: isReplyToComment
          ? `${item.id}:reply:${commentId}`
          : `${item.id}:comment:${commentId}`
      });
    }
  }

  return expanded;
};
