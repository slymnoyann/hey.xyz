import type { ReactionCounts } from "@/helpers/modifyPostReactionInCache";
import { sanitizePostStatCount } from "@/helpers/sanitizePostStatCount";

/**
 * Toggle math uses on-screen aggregate+shadow display counts.
 * Never prefer a separate verified-recount store over what the badge shows.
 */
export const resolveReactionToggleBaselineCounts = (
  _postId: string,
  embedded: ReactionCounts,
  display?: ReactionCounts
): ReactionCounts => {
  if (display) {
    return {
      downvotes: sanitizePostStatCount(display.downvotes),
      upvotes: sanitizePostStatCount(display.upvotes)
    };
  }

  return {
    downvotes: sanitizePostStatCount(embedded.downvotes),
    upvotes: sanitizePostStatCount(embedded.upvotes)
  };
};
