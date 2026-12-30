/**
 * The Discover rank query, byte for byte the one the client sends
 * (`src/helpers/feedBootstrapQueries.ts` → FEED_BOOTSTRAP_RANK_QUERY). The
 * server-side scan has to ask Lens exactly what the browser would, so the
 * client ranks the same rows either way. `discoverRank.test.ts` fails when the
 * two drift apart; regenerate this file from the client constant.
 */
export const DISCOVER_RANK_QUERY = `query PostsHighlightsRankOnly($request: PostsRequest!) {
  posts(request: $request) {
    items {
      ...HighlightsRankAnyPost
      __typename
    }
    pageInfo {
      ...PaginatedResultInfo
      __typename
    }
    __typename
  }
}

fragment HighlightsRankAnyPost on AnyPost {
  ... on Post {
    ...HighlightsRankPost
    __typename
  }
  __typename
}

fragment HighlightsRankPost on Post {
  id
  isDeleted
  timestamp
  app {
    address
    __typename
  }
  author {
    address
    operations {
      ...HighlightsRankAccountOperations
      __typename
    }
    __typename
  }
  feed {
    address
    group {
      address
      __typename
    }
    __typename
  }
  stats(request: {includeModeratorFlagged: false}) {
    ...HighlightsRankPostStats
    __typename
  }
  operations {
    ...HighlightsRankPostOperations
    __typename
  }
  __typename
}

fragment HighlightsRankAccountOperations on LoggedInAccountOperations {
  id
  isMutedByMe
  isBlockedByMe
  hasBlockedMe
  isFollowedByMe
  __typename
}

fragment HighlightsRankPostStats on PostStats {
  bookmarks
  comments
  quotes
  upvotes: reactions(request: {type: UPVOTE})
  downvotes: reactions(request: {type: DOWNVOTE})
  reposts
  tips
  __typename
}

fragment HighlightsRankPostOperations on LoggedInPostOperations {
  id
  hasReported
  isNotInterested
  __typename
}

fragment PaginatedResultInfo on PaginatedResultInfo {
  prev
  next
  __typename
}`;
