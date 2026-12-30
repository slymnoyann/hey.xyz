import { useApolloClient } from "@apollo/client";
import { memo, useEffect, useState } from "react";
import { useLocation } from "react-router";
import YourRankCard from "@/components/Shared/Leaderboard/YourRankCard";
import { fetchAccountsByAddresses } from "@/helpers/fetchAccountsByAddresses";
import { fetchAuthorPayoutTotalsRankByAddress } from "@/helpers/supabase/fetchAuthorPayoutTotalsLeaderboard";
import { getSupabaseConfig } from "@/helpers/supabase/getSupabaseConfig";
import { useLocale } from "@/hooks/useLocale";
import { getAuthorPayoutLeaderboardPage } from "@/i18n/locales/pages/authorPayoutLeaderboard";
import useSidebarYourRankStore, {
  sidebarYourRankStore
} from "@/store/non-persisted/sidebar/useSidebarYourRankStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import SidebarGuestLeaderboardCard from "./SidebarGuestLeaderboardCard";
import SidebarRewardsNote from "./SidebarRewardsNote";
import SidebarUserRewardsCard from "./SidebarUserRewardsCard";

/**
 * The sidebar remounts on every route, and each mount re-read the rank RPC and
 * the author account even with a cached entry on screen. Payout ranks move on
 * the order of minutes, so a recent read is reused; the cached entry still
 * paints instantly and is revalidated once the window has passed.
 */
const RANK_REVALIDATE_AFTER_MS = 2 * 60_000;
const lastRankFetchAtByAddress = new Map<string, number>();

const SidebarYourRankCard = () => {
  const { locale } = useLocale();
  const { pathname } = useLocation();
  const isLeaderboardPage =
    pathname === "/leaderboard" ||
    pathname.startsWith("/social-payment/leaderboard");
  const isUserRewardsPage =
    pathname === "/user-rewards" || pathname.startsWith("/user-rewards/");
  const content = getAuthorPayoutLeaderboardPage(locale);
  const apolloClient = useApolloClient();
  const { currentAccount } = useAccountStore();
  const hasSupabase = Boolean(getSupabaseConfig());
  const { entries, setEntry } = useSidebarYourRankStore();
  const addressKey = currentAccount?.address?.toLowerCase() ?? null;
  const cachedEntry = addressKey ? entries[addressKey] : undefined;
  const [isFetching, setIsFetching] = useState(false);

  useEffect(() => {
    if (
      !hasSupabase ||
      isLeaderboardPage ||
      !currentAccount?.address ||
      !addressKey
    ) {
      setIsFetching(false);
      return;
    }

    let cancelled = false;
    const hasCache = Boolean(
      sidebarYourRankStore.getState().entries[addressKey]
    );

    const lastFetchAt = lastRankFetchAtByAddress.get(addressKey);

    if (
      hasCache &&
      lastFetchAt !== undefined &&
      Date.now() - lastFetchAt < RANK_REVALIDATE_AFTER_MS
    ) {
      setIsFetching(false);
      return;
    }

    if (!hasCache) {
      setIsFetching(true);
    }

    lastRankFetchAtByAddress.set(addressKey, Date.now());

    void (async () => {
      try {
        const row = await fetchAuthorPayoutTotalsRankByAddress(
          currentAccount.address
        );

        if (cancelled) {
          return;
        }

        if (!row) {
          setEntry(addressKey, { account: null, row: null });
          return;
        }

        const accounts = await fetchAccountsByAddresses(apolloClient, [
          row.payout_author_address
        ]);

        if (!cancelled) {
          setEntry(addressKey, {
            account: accounts[0] ?? null,
            row
          });
        }
      } catch {
        lastRankFetchAtByAddress.delete(addressKey);

        if (
          !cancelled &&
          !sidebarYourRankStore.getState().entries[addressKey]
        ) {
          setEntry(addressKey, { account: null, row: null });
        }
      } finally {
        if (!cancelled) {
          setIsFetching(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    addressKey,
    apolloClient,
    currentAccount?.address,
    hasSupabase,
    isLeaderboardPage,
    setEntry
  ]);

  if (!hasSupabase) {
    return isUserRewardsPage ? null : <SidebarUserRewardsCard />;
  }

  if (!currentAccount) {
    if (isUserRewardsPage) {
      return null;
    }

    return (
      <SidebarGuestLeaderboardCard fallback={<SidebarUserRewardsCard />} />
    );
  }

  // On `/leaderboard` the main column already displays `YourRankCard`, so show
  // the monthly top-3 rewards card in the rail instead of duplicating it.
  if (isLeaderboardPage) {
    return (
      <SidebarGuestLeaderboardCard fallback={<SidebarUserRewardsCard />} />
    );
  }

  // On `/user-rewards` the main column shows the selected month's table and
  // monthly user status; omit the all-time rank card so the two scopes do not
  // conflict.
  if (isUserRewardsPage) {
    return null;
  }

  return (
    <YourRankCard
      account={cachedEntry?.account ?? null}
      compact
      content={content}
      currentAccount={currentAccount}
      footer={
        <SidebarGuestLeaderboardCard
          embedded
          fallback={<SidebarRewardsNote />}
        />
      }
      isLoading={!cachedEntry && isFetching}
      row={cachedEntry?.row ?? null}
    />
  );
};

export default memo(SidebarYourRankCard);
