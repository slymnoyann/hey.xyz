import { memo } from "react";
import FeedPostsShimmer from "@/components/Shared/FeedPostsShimmer";
import { HOME_FEED_SHIMMER_COUNT } from "@/components/Shared/Shimmer/HomePageShimmer";

interface PostsLoadingProps {
  className?: string;
  hideCard?: boolean;
  matchHomeFeed?: boolean;
}

const PostsLoading = ({
  className,
  hideCard = false,
  matchHomeFeed = false
}: PostsLoadingProps) => (
  <FeedPostsShimmer
    className={className}
    count={matchHomeFeed ? HOME_FEED_SHIMMER_COUNT : 4}
    fillViewport={matchHomeFeed}
    hideCard={hideCard || matchHomeFeed}
  />
);

export default memo(PostsLoading);
