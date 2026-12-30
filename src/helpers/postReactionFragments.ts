import { gql } from "@/indexer/lazyGql";

export const POST_EXCLUSIVE_REACTION_VIEW_FRAGMENT = gql`
  fragment PostExclusiveReactionView on Post {
    id
    stats(request: { includeModeratorFlagged: false }) {
      upvotes: reactions(request: { type: UPVOTE })
      downvotes: reactions(request: { type: DOWNVOTE })
    }
    operations {
      id
      hasUpvoted: hasReacted(request: { type: UPVOTE })
    }
  }
`;
