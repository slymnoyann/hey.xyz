import { useEffect, useMemo, useRef } from "react";
import { buildGroupBannedAccountsRequest } from "@/helpers/buildGroupBannedAccountsRequest";
import { useGroupBannedAccountsQuery } from "@/indexer/generated";

const EMPTY_BANNED_ADDRESSES: ReadonlySet<string> = new Set();

export const useGroupBannedAuthorAddresses = (
  groupAddress?: string | null
): ReadonlySet<string> => {
  const request = useMemo(
    () => (groupAddress ? buildGroupBannedAccountsRequest(groupAddress) : null),
    [groupAddress]
  );

  const { data, fetchMore } = useGroupBannedAccountsQuery({
    fetchPolicy: "cache-first",
    skip: !request,
    ...(request ? { variables: { request } } : {})
  });

  const nextCursor = data?.groupBannedAccounts?.pageInfo?.next ?? null;
  const isPaginatingRef = useRef(false);
  const fetchedCursorsRef = useRef(new Set<string>());

  useEffect(() => {
    fetchedCursorsRef.current.clear();
    isPaginatingRef.current = false;
  }, [groupAddress]);

  useEffect(() => {
    if (!request || !nextCursor || isPaginatingRef.current) {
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
  }, [fetchMore, nextCursor, request]);

  return useMemo(() => {
    const items = data?.groupBannedAccounts?.items;
    if (!items?.length) {
      return EMPTY_BANNED_ADDRESSES;
    }

    const addresses = new Set<string>();
    for (const item of items) {
      const address = item.account?.address;
      if (address) {
        addresses.add(address.toLowerCase());
      }
    }

    return addresses.size > 0 ? addresses : EMPTY_BANNED_ADDRESSES;
  }, [data?.groupBannedAccounts?.items]);
};
