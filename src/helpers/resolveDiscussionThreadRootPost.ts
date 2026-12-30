import buildCommentAncestorChainTopToBottom, {
  type CommentAncestorPost,
  findReferencedPostInCommentOnChain
} from "@/helpers/buildCommentAncestorChain";
import { hasReferencedPostAuthor } from "@/helpers/referencedPostAuthor";
import type { FeedPostSocialPaymentRootFragment } from "@/indexer/generated";

type PostWithCommentOnAndRoot = {
  commentOn?: CommentAncestorPost | null;
  root?: FeedPostSocialPaymentRootFragment | null;
};

export const resolveDiscussionThreadRootPost = (
  post: PostWithCommentOnAndRoot
): CommentAncestorPost | null => {
  const ancestors = buildCommentAncestorChainTopToBottom(post);

  if (ancestors.length > 0) {
    const rootCandidate = ancestors[0];

    if (hasReferencedPostAuthor(rootCandidate)) {
      return rootCandidate;
    }

    const rootId = post.root ? String(post.root.id) : String(rootCandidate.id);
    const enrichedRoot = findReferencedPostInCommentOnChain(
      post.commentOn,
      rootId
    );

    if (hasReferencedPostAuthor(enrichedRoot)) {
      return enrichedRoot;
    }

    return null;
  }

  if (hasReferencedPostAuthor(post.commentOn)) {
    return post.commentOn ?? null;
  }

  return null;
};
