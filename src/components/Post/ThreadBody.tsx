import { memo } from "react";
import ContentWarningGate from "@/components/Shared/Post/ContentWarningGate";
import PostWrapper from "@/components/Shared/Post/PostWrapper";
import { PostTranslateSlotProvider } from "@/context/PostTranslateSlotContext";
import type { CommentAncestorPost } from "@/helpers/buildCommentAncestorChain";
import type { AnyPostFragment } from "@/indexer/generated";
import PostActions from "./Actions";
import HiddenPost from "./HiddenPost";
import PostAvatar from "./PostAvatar";
import PostHeader from "./PostHeader";
import ThreadPostBody from "./ThreadPostBody";
import PostContextRow, {
  type PostContextRowProps
} from "./Type/PostContextRow";

interface ThreadBodyProps {
  /** Community and repost line, when this post opens the thread. */
  context?: PostContextRowProps | null;
  isFirst?: boolean;
  post: CommentAncestorPost;
}

const ThreadBody = ({
  context = null,
  isFirst = true,
  post
}: ThreadBodyProps) => {
  const anyPost = post as unknown as AnyPostFragment;

  return (
    <PostTranslateSlotProvider placement="header">
      <PostWrapper post={anyPost} shareViewTransition={false}>
        <PostContextRow {...context} connector={isFirst ? null : "detail"} />
        <div className="relative flex flex-col overflow-visible pb-3">
          <div className="relative flex items-start gap-x-3 overflow-visible">
            <PostAvatar post={anyPost} />
            <div
              aria-hidden
              className="absolute top-10 bottom-0 left-[17.25px] w-[1.5px] rounded-full bg-border-strong md:top-12 md:left-[21.25px]"
            />
            <div className="min-w-0 flex-1 overflow-visible md:w-[calc(100%-55px)]">
              <PostHeader post={anyPost} />
              {post.isDeleted ? (
                <HiddenPost type={post.__typename} />
              ) : (
                <ContentWarningGate post={anyPost}>
                  <ThreadPostBody post={anyPost} />
                </ContentWarningGate>
              )}
              {post.isDeleted ? null : <PostActions post={anyPost} />}
            </div>
          </div>
        </div>
      </PostWrapper>
    </PostTranslateSlotProvider>
  );
};

export default memo(ThreadBody);
