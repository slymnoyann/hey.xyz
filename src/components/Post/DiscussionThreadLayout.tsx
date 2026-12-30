import type { ReactNode } from "react";
import { memo, useMemo } from "react";
import { DISCUSSION_FEED_THREAD_CLASS } from "@/helpers/threadFeedGridClass";
import type { AnyPostFragment } from "@/indexer/generated";
import ThreadFeedRow from "./ThreadFeedRow";

interface DiscussionThreadLayoutProps {
  header?: ReactNode;
  replyChain: AnyPostFragment[];
  rootPost: AnyPostFragment;
}

const DiscussionThreadLayout = ({
  header = null,
  replyChain,
  rootPost
}: DiscussionThreadLayoutProps) => {
  const threadPosts = useMemo(
    () => [rootPost, ...replyChain],
    [replyChain, rootPost]
  );
  const lastIndex = threadPosts.length - 1;

  return (
    <div className={DISCUSSION_FEED_THREAD_CLASS}>
      {header}
      {threadPosts.map((post, index) => (
        <ThreadFeedRow
          isFirstInThread={index === 0}
          key={String(post.id)}
          paddingVariant="thread"
          post={post}
          showConnectorAbove={index > 0}
          showConnectorBelow={index < lastIndex}
        />
      ))}
    </div>
  );
};

export default memo(DiscussionThreadLayout);
