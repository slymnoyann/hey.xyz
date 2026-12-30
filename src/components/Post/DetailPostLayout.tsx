import type { ReactNode } from "react";
import { useLocation } from "react-router";
import ContentWarningGate from "@/components/Shared/Post/ContentWarningGate";
import { PostTranslateSlotProvider } from "@/context/PostTranslateSlotContext";
import {
  DETAIL_POST_FRAME_CLASS,
  DETAIL_POST_FRAME_COMPACT_TOP_CLASS,
  DETAIL_POST_INNER_ROW_CLASS
} from "@/data/constants";
import cn from "@/helpers/cn";
import { postViewTransitionName } from "@/helpers/navigation/postFeedViewTransition";
import {
  getPostFeedGroup,
  isRepost,
  shouldShowPostedInGroup
} from "@/helpers/postHelpers";
import type { AnyPostFragment } from "@/indexer/generated";
import HiddenPost from "./HiddenPost";
import PostAvatar from "./PostAvatar";
import PostBody from "./PostBody";
import PostHeader from "./PostHeader";
import PostType, { isReplyPost } from "./Type";
import PostContextRow from "./Type/PostContextRow";
import Reposted from "./Type/Reposted";

interface DetailPostLayoutProps {
  post: AnyPostFragment;
  /** Gets the finished body and puts what belongs under it. */
  renderContent: (body: ReactNode) => ReactNode;
}

/**
 * The opened post: thread, author, body, in the post page's frame. Shared by
 * the page (`FullPost`) and by what stands in for it (`OpenedPostPreview`), so
 * nothing moves when the one replaces the other.
 */
const DetailPostLayout = ({ post, renderContent }: DetailPostLayoutProps) => {
  const { pathname } = useLocation();
  const targetPost = isRepost(post) ? post.repostOf : post;
  const context = {
    group: shouldShowPostedInGroup(post, pathname)
      ? getPostFeedGroup(post)
      : null,
    leading:
      post.__typename === "Repost" ? <Reposted account={post.author} /> : null
  };
  const hasLeadingContext = Boolean(context.group || context.leading);
  const showsThread = isReplyPost(post);

  return (
    <PostTranslateSlotProvider placement="header">
      <article
        className={
          hasLeadingContext
            ? DETAIL_POST_FRAME_COMPACT_TOP_CLASS
            : DETAIL_POST_FRAME_CLASS
        }
        style={{ viewTransitionName: postViewTransitionName(targetPost.id) }}
      >
        {showsThread ? null : (
          <PostContextRow
            {...context}
            aloneClassName="-mt-2.5 md:-mt-3.5 min-[1108px]:-mt-4.5"
          />
        )}
        <PostType
          context={context}
          post={post}
          showCommentThreadRoot
          showRepost={false}
          showType
        />
        {showsThread ? <PostContextRow connector="detail" /> : null}
        <div
          className={cn(
            DETAIL_POST_INNER_ROW_CLASS,
            hasLeadingContext ? "mt-0.5" : null
          )}
        >
          <PostAvatar post={post} />
          <div className="min-w-0 flex-1 overflow-visible md:w-[calc(100%-55px)]">
            <PostHeader post={targetPost} showTimestamp={false} />
            {targetPost.isDeleted ? (
              <HiddenPost type={targetPost.__typename} />
            ) : (
              renderContent(
                <ContentWarningGate post={targetPost}>
                  <PostBody
                    contentClassName="full-page-post-markup"
                    post={targetPost}
                    renderMediaCredit={false}
                    showMore={false}
                    translateControlVariant="detail"
                    translateImmediate
                    variant="default"
                  />
                </ContentWarningGate>
              )
            )}
          </div>
        </div>
      </article>
    </PostTranslateSlotProvider>
  );
};

export default DetailPostLayout;
