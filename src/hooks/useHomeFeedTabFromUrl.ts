import { useEffect, useRef } from "react";
import { useSearchParams } from "react-router";
import { HomeFeedType } from "@/data/enums";
import {
  HOME_FEED_TAB_QUERY_KEY,
  parseHomeFeedTabFromQuery
} from "@/helpers/homeFeedTabQuery";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import { hydrateAuthTokens } from "@/store/persisted/useAuthStore";
import { useHomeTabStore } from "@/store/persisted/useHomeTabStore";

export const useHomeFeedTabFromUrl = (): void => {
  const [searchParams] = useSearchParams();
  const { currentAccount } = useAccountStore();
  const { feedType, setFeedType } = useHomeTabStore();
  const hasAppliedUrlTabRef = useRef(false);

  useEffect(() => {
    if (hasAppliedUrlTabRef.current) {
      return;
    }

    const tabFromUrl = parseHomeFeedTabFromQuery(
      searchParams.get(HOME_FEED_TAB_QUERY_KEY)
    );

    if (tabFromUrl) {
      if (tabFromUrl !== feedType) {
        setFeedType(tabFromUrl);
      }

      hasAppliedUrlTabRef.current = true;
      return;
    }

    const hasAuthSession = Boolean(
      currentAccount?.address || hydrateAuthTokens().accessToken
    );

    // Guests land on Discover unless a tab was explicitly requested via URL.
    if (!hasAuthSession && feedType !== HomeFeedType.HIGHLIGHTS) {
      setFeedType(HomeFeedType.HIGHLIGHTS);
    }

    hasAppliedUrlTabRef.current = true;
  }, [currentAccount?.address, feedType, searchParams, setFeedType]);
};
