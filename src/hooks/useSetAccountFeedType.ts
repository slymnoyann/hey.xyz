import { startTransition, useCallback } from "react";
import { useSearchParams } from "react-router";
import type { AccountFeedType } from "@/data/enums";
import {
  ACCOUNT_FEED_TAB_QUERY_KEY,
  accountFeedTabToQuery
} from "@/helpers/accountFeedTabQuery";
import { useAccountFeedTabStore } from "@/store/persisted/useAccountFeedTabStore";

export const useSetAccountFeedType = (accountAddress: string | undefined) => {
  const { setFeedTypeForAddress } = useAccountFeedTabStore();
  const [searchParams, setSearchParams] = useSearchParams();

  return useCallback(
    (nextType: AccountFeedType) => {
      if (!accountAddress) {
        return;
      }

      startTransition(() => {
        setFeedTypeForAddress(accountAddress.toLowerCase(), nextType);

        const nextParams = new URLSearchParams(searchParams);
        nextParams.set(
          ACCOUNT_FEED_TAB_QUERY_KEY,
          accountFeedTabToQuery(nextType)
        );
        setSearchParams(nextParams, { replace: true });
      });
    },
    [accountAddress, searchParams, setFeedTypeForAddress, setSearchParams]
  );
};
