import { memo } from "react";
import buildCommentAncestorChainTopToBottom from "@/helpers/buildCommentAncestorChain";
import { resolveDiscussionThreadRootPost } from "@/helpers/resolveDiscussionThreadRootPost";
import type { AnyPostFragment } from "@/indexer/generated";
import DiscussionThreadLayout from "./DiscussionThreadLayout";
import SinglePost from "./SinglePost";

interface DiscussionFeedThreadProps {
  post: AnyPostFragment;
}

const asAnyPost = (referenced: { id: unknown }): AnyPostFragment =>
  referenced as unknown as AnyPostFragment;

const DiscussionFeedThread = ({ post }: DiscussionFeedThreadProps) => {
  if (post.__typename !== "Post") {
    return <SinglePost post={post} showType={false} />;
  }

  const rootPost = resolveDiscussionThreadRootPost(post);

  if (!rootPost) {
    return <SinglePost post={post} showType={false} />;
  }

  const ancestors = buildCommentAncestorChainTopToBottom(post);
  const rootId = String(rootPost.id);
  const replyChain =
    ancestors.length === 0
      ? [post]
      : [...ancestors.slice(1).map(asAnyPost), post];

  const visibleReplyChain = replyChain.filter(
    (item) => String(item.id) !== rootId
  );

  return (
    <DiscussionThreadLayout
      replyChain={visibleReplyChain.length > 0 ? visibleReplyChain : [post]}
      rootPost={asAnyPost(rootPost)}
    />
  );
};

export default memo(DiscussionFeedThread);
