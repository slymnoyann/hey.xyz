import buildCommentAncestorChainTopToBottom from "@/helpers/buildCommentAncestorChain";
import type { AnyPostFragment } from "@/indexer/generated";

export const collectDiscussionThreadPosts = (
  post: AnyPostFragment
): AnyPostFragment[] => {
  if (post.__typename !== "Post") {
    return [post];
  }

  const ancestors = buildCommentAncestorChainTopToBottom(post);

  if (ancestors.length === 0) {
    const rootReference = post.root ?? post.commentOn;

    if (!rootReference) {
      return [post];
    }

    return [rootReference as AnyPostFragment, post];
  }

  const root = ancestors[0] as AnyPostFragment;
  const replyChain = [
    ...ancestors.slice(1).map((referenced) => referenced as AnyPostFragment),
    post
  ];

  return [root, ...replyChain];
};
