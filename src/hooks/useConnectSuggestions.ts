import { useEffect, useMemo, useState } from "react";
import { resolveConnectSuggestions } from "@/helpers/connectSuggestions";
import { useBulkFollowStatusMap } from "@/hooks/useBulkFollowStatusMap";
import useConnectPinnedAccounts from "@/hooks/useConnectPinnedAccounts";
import useConnectPremiumAccounts from "@/hooks/useConnectPremiumAccounts";
import type { AccountFragment } from "@/indexer/generated";
import { optimisticFollowStore } from "@/store/non-persisted/account/useOptimisticFollowStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";

interface UseConnectSuggestionsOptions {
  enabled: boolean;
  /** Rows the caller opens with: plans load until there are that many. */
  minCount: number;
  /** Pin the app's own profiles above the paid tail (the Connect order). */
  showPinnedAccounts?: boolean;
}

interface UseConnectSuggestionsResult {
  error: Error | null;
  /** Whom the reader follows, for `KnownFollowStatusProvider`. */
  followStatusMap: ReadonlyMap<string, boolean>;
  hasMore: boolean;
  isLoading: boolean;
  /** Adds the members of the next plan. */
  loadMore: () => void;
  suggestedAccounts: AccountFragment[];
}

/**
 * The Connect list, in the Connect order: pinned profiles, then Ultra, Pro and
 * Basic members with more followers first, minus anyone the reader already
 * follows or blocks. The Connect page and the sidebar "Who to follow" card
 * both read it here, so the card always shows the top of the same list.
 */
const useConnectSuggestions = ({
  enabled,
  minCount,
  showPinnedAccounts = false
}: UseConnectSuggestionsOptions): UseConnectSuggestionsResult => {
  const { currentAccount } = useAccountStore();
  const viewerAddress = currentAccount?.address;

  const {
    error,
    hasMore,
    isLoading: membersLoading,
    isLoadingMore,
    loadMore,
    pages
  } = useConnectPremiumAccounts({ enabled, viewerAddress });

  const { accounts: pinnedAccounts, isLoading: pinnedAccountsLoading } =
    useConnectPinnedAccounts({ enabled: enabled && showPinnedAccounts });
  const pinnedAddresses = useMemo(
    () => pinnedAccounts.map((account) => account.address),
    [pinnedAccounts]
  );
  // Members bring their status with them; a followed pinned profile must be
  // dropped before it can take the first slot.
  const { loading: pinnedStatusLoading, map: pinnedStatusMap } =
    useBulkFollowStatusMap({ accountAddresses: pinnedAddresses });

  // Follows from before this list opened. A tap in the list itself only turns
  // the button: the row stays under the reader's finger.
  const [followedBefore] = useState(() =>
    Object.entries(optimisticFollowStore.getState().followStateByAddress)
  );
  const followStatusMap = useMemo(
    () =>
      new Map([
        ...pages.flatMap((page) =>
          page.followed.map((address) => [address, true] as const)
        ),
        ...pinnedStatusMap,
        ...followedBefore
      ]),
    [followedBefore, pages, pinnedStatusMap]
  );

  const suggestedAccounts = useMemo(
    () =>
      resolveConnectSuggestions(
        pages.flatMap((page) => page.members),
        showPinnedAccounts ? pinnedAccounts : [],
        viewerAddress,
        followStatusMap
      ),
    [followStatusMap, pages, pinnedAccounts, showPinnedAccounts, viewerAddress]
  );

  // Someone who follows most of one plan still gets a full first screen.
  const isShort =
    hasMore && !membersLoading && suggestedAccounts.length < minCount;

  useEffect(() => {
    if (isShort && !isLoadingMore) {
      loadMore();
    }
  }, [isLoadingMore, isShort, loadMore]);

  // The pinned block is part of the promise the list makes, so wait for it: a
  // row that lands late at the top would shift every row under it.
  const isLoading =
    !enabled ||
    membersLoading ||
    isShort ||
    (showPinnedAccounts && (pinnedAccountsLoading || pinnedStatusLoading));

  return {
    error,
    followStatusMap,
    hasMore,
    isLoading,
    loadMore,
    suggestedAccounts
  };
};

export default useConnectSuggestions;
