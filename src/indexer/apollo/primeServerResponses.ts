import type { ApolloCache, DocumentNode } from "@apollo/client";
import { readServerResponses } from "@/helpers/serverResponses";
import {
  AccountDocument,
  AccountStatsDocument,
  AccountsBulkDocument,
  FounderGroupsDocument,
  PostDocument,
  PostReferencesDocument,
  PostsFeedLiteDocument
} from "@/indexer/generated";

const DOCUMENTS: Record<string, DocumentNode> = {
  Account: AccountDocument,
  AccountStats: AccountStatsDocument,
  AccountsBulk: AccountsBulkDocument,
  FounderGroups: FounderGroupsDocument,
  Post: PostDocument,
  PostReferences: PostReferencesDocument,
  PostsFeedLite: PostsFeedLiteDocument
};

/**
 * Puts the server's answers in the cache before the first render, so the page
 * React draws is the one already on screen. `cache-and-network` queries still
 * ask the API and update in place.
 */
export const primeServerResponses = (cache: ApolloCache<unknown>): void => {
  for (const { d, o, r } of readServerResponses()) {
    const query = DOCUMENTS[o];

    if (!query) {
      continue;
    }

    try {
      cache.writeQuery({ data: d, query, variables: { request: r } });
    } catch {
      // An answer that no longer fits the query: the page asks for itself.
    }
  }
};
