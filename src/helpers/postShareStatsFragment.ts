import { gql } from "@/indexer/lazyGql";

export const POST_SHARE_STATS_VIEW_FRAGMENT = gql`
  fragment PostShareStatsView on Post {
    id
    stats(request: { includeModeratorFlagged: false }) {
      comments
      quotes
      reposts
    }
  }
`;
