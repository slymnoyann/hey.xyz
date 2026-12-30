import type { AnyPostFragment } from "@/indexer/generated";
import Commented from "./Commented";
import type { PostContextRowProps } from "./PostContextRow";
import Reposted from "./Reposted";

interface PostTypeProps {
  /** Handed to the post that opens the thread. */
  context?: PostContextRowProps | null;
  post: AnyPostFragment;
  showCommentThreadRoot?: boolean;
  showRepost?: boolean;
  showType: boolean;
}

/** The post shown above this one, if it is a reply. */
export const isReplyPost = (post: AnyPostFragment): boolean =>
  post.__typename === "Post"
    ? Boolean(post.commentOn)
    : post.__typename === "Repost" && Boolean(post.repostOf?.commentOn);

const PostType = ({
  context = null,
  post,
  showCommentThreadRoot = false,
  showRepost = false,
  showType
}: PostTypeProps) => {
  const type = post.__typename;

  if (!showType) {
    return null;
  }

  const reposted =
    showRepost && type === "Repost" ? <Reposted account={post.author} /> : null;
  const commentedOnPost =
    type === "Post" && post.commentOn ? (
      <Commented
        context={context}
        post={post}
        showThreadRoot={showCommentThreadRoot}
      />
    ) : null;
  const commentedOnRepost =
    type === "Repost" && post.repostOf?.commentOn ? (
      <Commented
        context={context}
        post={post.repostOf}
        showThreadRoot={showCommentThreadRoot}
      />
    ) : null;

  if (!reposted && !commentedOnPost && !commentedOnRepost) {
    return null;
  }

  return (
    <div>
      {reposted}
      {commentedOnPost}
      {commentedOnRepost}
    </div>
  );
};

export default PostType;
