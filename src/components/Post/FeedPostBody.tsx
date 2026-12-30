import { memo } from "react";
import PostBody, { type PostBodyProps } from "./PostBody";

/** Feed body — translate visible posts immediately (no artificial idle delay). */
const FeedPostBody = ({
  showMore = true,
  ...props
}: Omit<PostBodyProps, "translateImmediate" | "showMore"> & {
  showMore?: boolean;
}) => <PostBody {...props} showMore={showMore} translateImmediate />;

export default memo(FeedPostBody);
