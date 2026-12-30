import { PostType } from "@/indexer/generated";

const COMMENT_TYPE = PostType.Comment.toUpperCase();

const isCommentPostType = (type: unknown): boolean =>
  String(type).toUpperCase() === COMMENT_TYPE;

/**
 * Profile Replies tab request shape from buildAccountFeedPostsRequest:
 * authors + Comment-only postTypes (no collectedBy / media metadata).
 * Tolerates Apollo store args where enums are plain strings.
 */
export const isProfileRepliesPostsRequest = (
  args: Record<string, unknown> | null | undefined
): boolean => {
  const request = args?.request;

  if (!request || typeof request !== "object") {
    return false;
  }

  const filter = (request as { filter?: unknown }).filter;

  if (!filter || typeof filter !== "object") {
    return false;
  }

  const { authors, collectedBy, metadata, postTypes } = filter as {
    authors?: unknown;
    collectedBy?: unknown;
    metadata?: unknown;
    postTypes?: unknown;
  };

  if (collectedBy != null) {
    return false;
  }

  if (metadata != null && typeof metadata === "object") {
    const focus = (metadata as { mainContentFocus?: unknown }).mainContentFocus;
    if (Array.isArray(focus) && focus.length > 0) {
      return false;
    }
  }

  if (!Array.isArray(authors) || authors.length === 0) {
    return false;
  }

  if (!Array.isArray(postTypes) || postTypes.length === 0) {
    return false;
  }

  return postTypes.every(isCommentPostType);
};
