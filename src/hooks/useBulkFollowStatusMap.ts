import { useApolloClient } from "@apollo/client";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { fetchFollowStatuses } from "@/helpers/fetchFollowStatuses";
import { useAccountStore } from "@/store/persisted/useAccountStore";

interface UseBulkFollowStatusMapOptions {
  accountAddresses: readonly string[];
  skip?: boolean;
}

interface BulkFollowStatusMapResult {
  loading: boolean;
  map: ReadonlyMap<string, boolean>;
}

const FOLLOW_STATUS_STALE_MS = 60_000;
const NO_STATUSES: ReadonlyMap<string, boolean> = new Map();

export const useBulkFollowStatusMap = ({
  accountAddresses,
  skip = false
}: UseBulkFollowStatusMapOptions): BulkFollowStatusMapResult => {
  const apolloClient = useApolloClient();
  const { currentAccount } = useAccountStore();

  const uniqueAddresses = useMemo(
    () => [...new Set(accountAddresses.filter(Boolean))],
    [accountAddresses]
  );

  const viewerAddress = currentAccount?.address;
  const isEnabled =
    !skip && Boolean(viewerAddress) && uniqueAddresses.length > 0;

  const query = useQuery({
    enabled: isEnabled,
    queryFn: () =>
      fetchFollowStatuses(apolloClient, uniqueAddresses, viewerAddress),
    queryKey: [
      "bulkFollowStatus",
      viewerAddress ?? "anonymous",
      uniqueAddresses
    ],
    staleTime: FOLLOW_STATUS_STALE_MS
  });

  return {
    // A list that has its answer stays on screen while it is asked for again.
    loading: isEnabled && query.isPending,
    map: query.data ?? NO_STATUSES
  };
};

const isFollowingFromBulkMap = (
  map: ReadonlyMap<string, boolean>,
  accountAddress: string
): boolean => map.get(accountAddress.toLowerCase()) ?? false;

export const resolveIsFollowedByMe = (
  bulkMap: ReadonlyMap<string, boolean> | undefined,
  accountAddress: string,
  fallback?: boolean | null
): boolean => {
  const normalizedAddress = accountAddress.toLowerCase();
  const bulkStatus = bulkMap?.has(normalizedAddress)
    ? isFollowingFromBulkMap(bulkMap, accountAddress)
    : null;

  return (bulkStatus ?? false) || (fallback ?? false);
};
