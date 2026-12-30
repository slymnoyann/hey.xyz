import type { ApolloClient } from "@apollo/client";
import { resolveFeedPostsDocument } from "@/helpers/feedQueryDocuments";
import type { AnyPostFragment, PostsQuery } from "@/indexer/generated";
import { PageSize } from "@/indexer/generated";

const HYDRATE_BATCH_SIZE = 10;

export const hydrateHighlightsPostsByIds = async (
  client: ApolloClient<object>,
  ids: readonly string[],
  pageSize: PageSize = PageSize.Ten
): Promise<AnyPostFragment[]> => {
  if (ids.length === 0) {
    return [];
  }

  const uniqueIds: string[] = [];
  const seen = new Set<string>();

  for (const id of ids) {
    if (seen.has(id)) {
      continue;
    }

    seen.add(id);
    uniqueIds.push(id);
  }

  const byId = new Map<string, AnyPostFragment>();
  const query = resolveFeedPostsDocument("highlights");
  const batchSize = pageSize === PageSize.Fifty ? 50 : HYDRATE_BATCH_SIZE;

  for (let offset = 0; offset < uniqueIds.length; offset += batchSize) {
    const batchIds = uniqueIds.slice(offset, offset + batchSize);
    const { data } = await client.query<PostsQuery>({
      fetchPolicy: "network-only",
      query,
      variables: {
        request: {
          filter: { posts: batchIds },
          pageSize
        }
      }
    });

    for (const item of (data?.posts?.items ?? []) as AnyPostFragment[]) {
      byId.set(String(item.id), item);
    }
  }

  return uniqueIds.flatMap((id) => {
    const post = byId.get(id);
    return post ? [post] : [];
  });
};
