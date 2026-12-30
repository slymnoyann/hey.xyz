import { memo } from "react";
import PostBody, { type PostBodyProps } from "./PostBody";

const DetailPostBody = (props: Omit<PostBodyProps, "variant">) => (
  <PostBody {...props} showMore={false} translateImmediate variant="default" />
);

export default memo(DetailPostBody);
