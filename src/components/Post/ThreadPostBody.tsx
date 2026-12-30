import { memo } from "react";
import PostBody, { type PostBodyProps } from "./PostBody";

const ThreadPostBody = (
  props: Pick<PostBodyProps, "contentClassName" | "post">
) => <PostBody {...props} showMore={false} variant="default" />;

export default memo(ThreadPostBody);
