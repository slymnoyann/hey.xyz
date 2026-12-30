import { type InfiniteData, useInfiniteQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { isAddress } from "viem";
import {
  type EarningsDay,
  groupEarningsByDay,
  wholeEarningsDays
} from "@/helpers/walletActivity/earningsByDay";
import { fetchWalletEarningsPage } from "@/helpers/walletActivity/fetchWalletEarningsPage";
import type {
  WalletEarningsCursor,
  WalletEarningsPage
} from "@/helpers/walletActivity/types";

const WALLET_EARNINGS_STALE_TIME_MS = 60_000;

interface UseWalletEarningsOptions {
  address: string | undefined | null;
  /** The account is known to have earned, so an empty week is not the end. */
  hasEarned: boolean;
}

interface UseWalletEarningsResult {
  /** Newest first, only days with payments. */
  days: EarningsDay[];
  hasMore: boolean;
  isError: boolean;
  isLoadingMore: boolean;
  /** The last seven days have not been read yet. */
  isPending: boolean;
  /** Nothing found so far, but there is more to look through. */
  isSearching: boolean;
  /** At least one more day, however far back it lies. */
  loadMore: () => void;
  refetch: () => void;
}

/**
 * Social payment author share received by the wallet's Lens account, read from
 * Lens-chain internal transfers (the payout rail for sponsored batches), day by
 * day. The first page is the last seven days.
 *
 * No polling: the headline balance already refreshes on its own, and history
 * does not need that cadence.
 */
const useWalletEarnings = ({
  address,
  hasEarned
}: UseWalletEarningsOptions): UseWalletEarningsResult => {
  const isEnabled = Boolean(address) && isAddress(address ?? "");
  const query = useInfiniteQuery<
    WalletEarningsPage,
    Error,
    InfiniteData<WalletEarningsPage>,
    readonly unknown[],
    WalletEarningsCursor | null
  >({
    enabled: isEnabled,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    initialPageParam: null,
    queryFn: ({ pageParam, signal }) =>
      fetchWalletEarningsPage(address as string, pageParam, signal),
    queryKey: ["walletEarnings", "v3", address?.toLowerCase()],
    retry: 1,
    staleTime: WALLET_EARNINGS_STALE_TIME_MS
  });
  const { days, hasItems } = useMemo(() => {
    const pages = query.data?.pages ?? [];
    const items = pages.flatMap((page) => page.items);
    const readSince = pages.at(-1)?.nextCursor?.startBlockTimestamp;

    return {
      days: wholeEarningsDays(
        groupEarningsByDay(items),
        readSince === undefined ? undefined : readSince * 1000
      ),
      hasItems: items.length > 0
    };
  }, [query.data?.pages]);

  // A quiet week can lie between two days, so one press of "more" may take
  // several pages. Whoever has earned before is owed their latest day at once.
  const [wantedDays, setWantedDays] = useState(0);
  const isShort =
    query.isSuccess &&
    query.hasNextPage &&
    !query.isFetchNextPageError &&
    days.length < Math.max(wantedDays, hasEarned || hasItems ? 1 : 0);
  const { fetchNextPage, isFetchingNextPage } = query;

  useEffect(() => {
    if (isShort && !isFetchingNextPage) {
      void fetchNextPage();
    }
  }, [fetchNextPage, isFetchingNextPage, isShort]);

  return {
    days,
    hasMore: query.hasNextPage,
    isError: query.isError,
    isLoadingMore: isShort || isFetchingNextPage,
    isPending: query.isPending,
    isSearching: days.length === 0 && isShort,
    loadMore: () => setWantedDays(days.length + 1),
    refetch: () => {
      void query.refetch();
    }
  };
};

export default useWalletEarnings;
