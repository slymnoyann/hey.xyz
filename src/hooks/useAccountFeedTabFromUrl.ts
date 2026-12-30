import { useEffect, useRef } from "react";
import { useSearchParams } from "react-router";
import type { AccountFeedType } from "@/data/enums";
import {
  ACCOUNT_FEED_TAB_QUERY_KEY,
  parseAccountFeedTabFromQuery
} from "@/helpers/accountFeedTabQuery";

interface UseAccountFeedTabFromUrlOptions {
  accountAddress: string | undefined;
  feedType: AccountFeedType;
  setFeedType: (nextType: AccountFeedType) => void;
}

export const useAccountFeedTabFromUrl = ({
  accountAddress,
  feedType,
  setFeedType
}: UseAccountFeedTabFromUrlOptions): void => {
  const [searchParams] = useSearchParams();
  const hasAppliedUrlTabRef = useRef(false);

  useEffect(() => {
    hasAppliedUrlTabRef.current = false;
  }, [accountAddress]);

  useEffect(() => {
    if (!accountAddress || hasAppliedUrlTabRef.current) {
      return;
    }

    const tabFromUrl = parseAccountFeedTabFromQuery(
      searchParams.get(ACCOUNT_FEED_TAB_QUERY_KEY)
    );

    if (!tabFromUrl || tabFromUrl === feedType) {
      hasAppliedUrlTabRef.current = true;
      return;
    }

    setFeedType(tabFromUrl);
    hasAppliedUrlTabRef.current = true;
  }, [accountAddress, feedType, searchParams, setFeedType]);
};
