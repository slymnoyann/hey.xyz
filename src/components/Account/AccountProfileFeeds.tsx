import {
  memo,
  type SetStateAction,
  useCallback,
  useEffect,
  useState
} from "react";
import type { AccountFeedType } from "@/data/enums";
import { resolveAccountFeedSearchQuery } from "@/helpers/buildAccountFeedPostsRequest";
import { useDebounce } from "@/hooks/browserHooks";
import { useAccountFeedTabFromUrl } from "@/hooks/useAccountFeedTabFromUrl";
import { useSetAccountFeedType } from "@/hooks/useSetAccountFeedType";
import { bumpAccountFeedSoftRefresh } from "@/store/non-persisted/account/useAccountFeedManualRefreshStore";
import { useAccountFeedTabStore } from "@/store/persisted/useAccountFeedTabStore";
import AccountFeedPanels from "./AccountFeedPanels";
import FeedType from "./FeedType";

const SEARCH_DEBOUNCE_MS = 300;

interface AccountProfileFeedsProps {
  address: string;
  hadWarmFeedCache?: boolean;
  username: string;
}

const AccountProfileFeeds = ({
  address,
  hadWarmFeedCache = false,
  username
}: AccountProfileFeedsProps) => {
  const accountAddressKey = address.toLowerCase();
  const { getFeedTypeForAddress } = useAccountFeedTabStore();
  const feedType = getFeedTypeForAddress(accountAddressKey);
  const setAccountFeedType = useSetAccountFeedType(accountAddressKey);
  const [searchText, setSearchText] = useState("");
  const debouncedSearchText = useDebounce(searchText, SEARCH_DEBOUNCE_MS);
  const searchQuery = resolveAccountFeedSearchQuery(debouncedSearchText);

  useEffect(() => {
    setSearchText("");
  }, [address]);

  const handleFeedTypeChange = useCallback(
    (nextFeedType: SetStateAction<AccountFeedType>) => {
      const resolvedFeedType =
        typeof nextFeedType === "function"
          ? nextFeedType(feedType)
          : nextFeedType;

      if (resolvedFeedType !== feedType) {
        // Soft-refresh destination tab so keep-alive lists force network.
        bumpAccountFeedSoftRefresh(address, resolvedFeedType);
      }

      setAccountFeedType(resolvedFeedType);
    },
    [address, feedType, setAccountFeedType]
  );

  useAccountFeedTabFromUrl({
    accountAddress: accountAddressKey,
    feedType,
    setFeedType: (nextType) => {
      handleFeedTypeChange(nextType);
    }
  });

  return (
    <>
      <FeedType
        address={address}
        feedType={feedType}
        onSearchTextChange={setSearchText}
        searchText={searchText}
        setFeedType={handleFeedTypeChange}
      />
      <AccountFeedPanels
        address={address}
        feedType={feedType}
        hadWarmFeedCache={hadWarmFeedCache}
        key={address}
        onSwipe={handleFeedTypeChange}
        searchQuery={searchQuery}
        username={username}
      />
    </>
  );
};

export default memo(AccountProfileFeeds);
