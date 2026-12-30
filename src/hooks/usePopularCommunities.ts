import { useApolloClient } from "@apollo/client";
import { useQuery } from "@tanstack/react-query";
import { POPULAR_COMMUNITY_ADDRESSES } from "@/data/popularCommunities";
import {
  fetchPopularCommunities,
  type PopularCommunityRow
} from "@/helpers/fetchPopularCommunities";
import {
  readPublicSidebarBootstrap,
  toSeededPopularCommunities
} from "@/helpers/readPublicSidebarBootstrap";

const POPULAR_COMMUNITIES_STALE_MS = 300_000;

interface UsePopularCommunitiesResult {
  isLoading: boolean;
  items: PopularCommunityRow[];
}

const usePopularCommunities = (): UsePopularCommunitiesResult => {
  const apolloClient = useApolloClient();

  const bootstrap = readPublicSidebarBootstrap();
  const seededItems =
    bootstrap && bootstrap.popularCommunities.length > 0
      ? toSeededPopularCommunities(bootstrap.popularCommunities)
      : undefined;

  const query = useQuery({
    queryFn: () => fetchPopularCommunities(apolloClient),
    queryKey: ["popularCommunities", "v1", ...POPULAR_COMMUNITY_ADDRESSES],
    staleTime: POPULAR_COMMUNITIES_STALE_MS,
    ...(seededItems
      ? {
          initialData: seededItems,
          initialDataUpdatedAt: bootstrap?.fetchedAt,
          refetchOnMount: false as const,
          refetchOnReconnect: false,
          refetchOnWindowFocus: false
        }
      : {})
  });

  return {
    isLoading: query.isPending,
    items: query.data ?? []
  };
};

export default usePopularCommunities;
