import type { ApolloClient } from "@apollo/client";
import { ensurePinnedProfilePostId } from "@/helpers/prefetchPremiumTiers";
import { PostDocument } from "@/indexer/generated";

/**
 * Warms a profile's pinned post. The profile's list waits for it (a pin that
 * lands late would shove every row down), and it takes two requests in a row,
 * its id and then the post: about a second after everything else on a phone.
 */
export const prefetchPinnedProfilePost = async (
  client: ApolloClient<object>,
  address: string
): Promise<void> => {
  try {
    const pinnedPostId = await ensurePinnedProfilePostId(address);

    if (pinnedPostId > 0n) {
      await client.query({
        fetchPolicy: "cache-first",
        query: PostDocument,
        variables: { request: { post: pinnedPostId.toString() } }
      });
    }
  } catch {
    // The profile asks for itself.
  }
};
