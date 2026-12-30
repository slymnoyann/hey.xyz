import { ApolloLink } from "@apollo/client";
import {
  collectFreshPostStatIdsFromGraphqlData,
  markPostActionStatsFresh
} from "@/helpers/postActionFreshness";

/**
 * Marks posts whose `stats` arrived from the network as fresh right now, so
 * newly fetched feeds and detail pages never trigger a redundant revalidation.
 */
export const postActionFreshnessLink = new ApolloLink((operation, forward) =>
  forward(operation).map((result) => {
    if (result.data) {
      const freshIds = collectFreshPostStatIdsFromGraphqlData(result.data);

      if (freshIds.length > 0) {
        markPostActionStatsFresh(freshIds);
      }
    }

    return result;
  })
);
