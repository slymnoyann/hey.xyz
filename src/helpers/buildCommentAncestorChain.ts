import { hasReferencedPostAuthor } from "@/helpers/referencedPostAuthor";
import type { FeedPostSocialPaymentRootFragment } from "@/indexer/generated";

export type CommentAncestorPost = {
  __typename?: string;
  author?: { address?: unknown } | null;
  commentOn?: CommentAncestorPost | null;
  id: unknown;
  isDeleted?: boolean;
};

interface PostLikeForAncestorChain {
  commentOn?: CommentAncestorPost | null;
  root?:
    | FeedPostSocialPaymentRootFragment
    | CommentAncestorPost
    | null
    | undefined;
}

const stringifyId = (id: CommentAncestorPost["id"]): string => String(id);

export const findReferencedPostInCommentOnChain = (
  commentOn: CommentAncestorPost | null | undefined,
  targetId: string
): CommentAncestorPost | null => {
  let cursor = commentOn;

  while (cursor) {
    if (stringifyId(cursor.id) === targetId) {
      return cursor;
    }

    cursor = cursor.commentOn ?? undefined;
  }

  return null;
};

/** Root → immediate parent order for threading above the focused post card. */
const buildCommentAncestorChainTopToBottom = (
  post: PostLikeForAncestorChain
): CommentAncestorPost[] => {
  const upward: CommentAncestorPost[] = [];
  const rootId = post.root != null ? stringifyId(post.root.id) : null;

  let cursor: CommentAncestorPost | null | undefined = post.commentOn;

  while (cursor) {
    upward.push(cursor);

    const cursorId = stringifyId(cursor.id);

    if (rootId !== null && cursorId === rootId) {
      break;
    }

    cursor = cursor.commentOn ?? undefined;
  }

  const topToBottom = upward.toReversed();

  if (
    post.root != null &&
    !topToBottom.some((p) => stringifyId(p.id) === rootId)
  ) {
    const rootFromCommentOn =
      rootId === null
        ? null
        : findReferencedPostInCommentOnChain(post.commentOn, rootId);

    if (rootFromCommentOn && hasReferencedPostAuthor(rootFromCommentOn)) {
      topToBottom.unshift(rootFromCommentOn);
    }
  }

  const seen = new Set<string>();

  return topToBottom.filter((item) => {
    const sid = stringifyId(item.id);

    if (seen.has(sid)) {
      return false;
    }

    seen.add(sid);

    return true;
  });
};

export default buildCommentAncestorChainTopToBottom;
