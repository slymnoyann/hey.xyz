import { useMemo } from "react";
import {
  composeHomePinnedFeedTabs,
  type HomePinnedFeedTab
} from "@/helpers/homeGroupFeedTab";
import { useLocale } from "@/hooks/useLocale";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import { useHomePinnedGroupFeedsStore } from "@/store/persisted/useHomePinnedGroupFeedsStore";

export const useHomePinnedFeedTabs = (): HomePinnedFeedTab[] => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const accountKey = currentAccount?.address?.toLowerCase();
  const { byAccount } = useHomePinnedGroupFeedsStore();
  const pinnedGroups = accountKey ? (byAccount[accountKey] ?? []) : [];
  // All posts is a fixed tab for everyone, guests included — it is no longer
  // something an account pins (the old per-account flag is ignored).
  const isAllPostsPinned = true;
  const allPostsName = t("home.feed.pinnedAllPosts");

  return useMemo(
    () =>
      composeHomePinnedFeedTabs(pinnedGroups, {
        allPostsName,
        isAllPostsPinned
      }),
    [allPostsName, isAllPostsPinned, pinnedGroups]
  );
};
