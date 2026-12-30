import { useApolloClient } from "@apollo/client";
import { useQuery } from "@tanstack/react-query";
import { communityGroupsQuery } from "@/helpers/communityGroupsQuery";
import type { PopularCommunityRow } from "@/helpers/fetchPopularCommunities";
import { useAccountStore } from "@/store/persisted/useAccountStore";

interface UseCommunityGroupsResult {
  isLoading: boolean;
  items: PopularCommunityRow[];
  refetch: () => void;
}

const useCommunityGroups = (): UseCommunityGroupsResult => {
  const apolloClient = useApolloClient();
  const { currentAccount } = useAccountStore();
  const query = useQuery(
    communityGroupsQuery(apolloClient, currentAccount?.address)
  );

  return {
    isLoading: query.isPending,
    items: query.data ?? [],
    refetch: () => {
      void query.refetch();
    }
  };
};

export default useCommunityGroups;
