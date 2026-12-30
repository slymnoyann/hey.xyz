import ThreadBody from "@/components/Post/ThreadBody";
import type { PostContextRowProps } from "@/components/Post/Type/PostContextRow";
import buildCommentAncestorChainTopToBottom from "@/helpers/buildCommentAncestorChain";
import type { PostFragment } from "@/indexer/generated";

interface CommentedProps {
  context?: PostContextRowProps | null;
  post: PostFragment;
  showThreadRoot?: boolean;
}

const Commented = ({
  context = null,
  post,
  showThreadRoot = false
}: CommentedProps) => {
  const commentOn = post.commentOn ?? undefined;

  if (!commentOn) {
    return null;
  }

  if (!showThreadRoot) {
    return <ThreadBody context={context} post={commentOn} />;
  }

  const ancestors = buildCommentAncestorChainTopToBottom(post);

  return (
    <>
      {ancestors.map((ancestor, index) => (
        <ThreadBody
          context={index === 0 ? context : null}
          isFirst={index === 0}
          key={String(ancestor.id)}
          post={ancestor}
        />
      ))}
    </>
  );
};

export default Commented;
