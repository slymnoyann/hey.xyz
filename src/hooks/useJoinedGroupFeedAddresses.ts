import { NetworkStatus } from "@apollo/client";
import { useEffect, useMemo, useRef } from "react";
import {
  type GroupFragment,
  GroupsOrderBy,
  type GroupsRequest,
  PageSize,
  useGroupsQuery
} from "@/indexer/generated";

interface UseJoinedGroupFeedAddressesResult {
  error?: Error;
  feedAddresses: string[];
  loading: boolean;
  refetch: () => void;
}

export const useJoinedGroupFeedAddresses = (
  accountAddress?: string | null
): UseJoinedGroupFeedAddressesResult => {
  const request: GroupsRequest = useMemo(
    () => ({
      filter: { member: accountAddress ?? undefined },
      orderBy: GroupsOrderBy.LatestFirst,
      pageSize: PageSize.Ten
    }),
    [accountAddress]
  );

  const { data, error, fetchMore, loading, networkStatus, refetch } =
    useGroupsQuery({
      notifyOnNetworkStatusChange: true,
      skip: !accountAddress,
      variables: { request }
    });

  const nextCursor = data?.groups?.pageInfo?.next ?? null;
  const isPaginatingRef = useRef(false);
  const fetchedCursorsRef = useRef(new Set<string>());

  useEffect(() => {
    fetchedCursorsRef.current.clear();
    isPaginatingRef.current = false;
  }, [accountAddress]);

  useEffect(() => {
    if (!accountAddress || !nextCursor || isPaginatingRef.current) {
      return;
    }

    if (fetchedCursorsRef.current.has(nextCursor)) {
      return;
    }

    fetchedCursorsRef.current.add(nextCursor);
    isPaginatingRef.current = true;

    void fetchMore({
      variables: {
        request: { ...request, cursor: nextCursor }
      }
    }).finally(() => {
      isPaginatingRef.current = false;
    });
  }, [accountAddress, fetchMore, nextCursor, request]);

  const feedAddresses = useMemo(() => {
    const groups = (data?.groups?.items ?? []) as GroupFragment[];
    const addresses: string[] = [];
    const seen = new Set<string>();

    for (const group of groups) {
      const feed = group.feed?.address?.toLowerCase();

      if (!feed || seen.has(feed)) {
        continue;
      }

      seen.add(feed);
      addresses.push(feed);
    }

    return addresses;
  }, [data?.groups?.items]);

  const loadingGroups =
    Boolean(accountAddress) &&
    (loading ||
      Boolean(nextCursor) ||
      networkStatus === NetworkStatus.fetchMore);

  return {
    error: error ?? undefined,
    feedAddresses,
    loading: loadingGroups,
    refetch: () => {
      void refetch();
    }
  };
};
