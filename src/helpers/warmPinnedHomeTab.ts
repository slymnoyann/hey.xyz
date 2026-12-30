import type { ApolloClient } from "@apollo/client";
import { GroupProfileFeedType } from "@/data/enums";
import { buildGlobalAllPostsRequest } from "@/helpers/buildGlobalAllPostsRequest";
import { buildGroupFeedPostsRequest } from "@/helpers/buildGroupFeedPostsRequest";
import { feedPostsDocument } from "@/helpers/feedQueryDocuments";
import { warmFirstLinkPreviews } from "@/helpers/firstLinkPreviews";
import type { HomePinnedFeedTab } from "@/helpers/homeGroupFeedTab";

/**
 * Asks for a tab's first page while the finger or the cursor is still on the
 * tab. A page that is here already is not asked for again.
 */
export const warmPinnedHomeTab = (
  client: ApolloClient<object>,
  { feedAddress, kind }: HomePinnedFeedTab
): void => {
  const request =
    kind === "all-posts"
      ? buildGlobalAllPostsRequest()
      : buildGroupFeedPostsRequest(feedAddress, GroupProfileFeedType.Feed);

  client
    .query({
      fetchPolicy: "cache-first",
      query: feedPostsDocument,
      variables: { request }
    })
    .then(({ data }) => warmFirstLinkPreviews(data?.posts?.items))
    // The tab asks again itself and shows the error.
    .catch(() => undefined);
};
