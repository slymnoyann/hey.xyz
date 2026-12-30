import { isRepost } from "@/helpers/postHelpers";
import type { AnyPostFragment } from "@/indexer/generated";

export const resolveProfileFeedBulkReactionPostId = (
  post: AnyPostFragment
): string => {
  if (isRepost(post)) {
    return post.repostOf?.id ?? post.id;
  }

  return post.id;
};
