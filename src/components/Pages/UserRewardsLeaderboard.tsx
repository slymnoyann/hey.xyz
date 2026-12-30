import { useApolloClient } from "@apollo/client";
import { ChevronDownIcon } from "@heroicons/react/24/outline";
import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { PROFILE_SHELL_CLASS } from "@/components/Account/profileLayout";
import PageHeader from "@/components/Pages/PageHeader";
import PremiumBadge from "@/components/Premium/PremiumBadge";
import AccountNameWithPremiumBadge from "@/components/Shared/Account/AccountNameWithPremiumBadge";
import BackButton from "@/components/Shared/BackButton";
import LeaderboardModeTabs from "@/components/Shared/Leaderboard/LeaderboardModeTabs";
import LeaderboardPodium, {
  LeaderboardPodiumSkeleton
} from "@/components/Shared/Leaderboard/LeaderboardPodium";
import LeaderboardTableSkeleton from "@/components/Shared/Leaderboard/LeaderboardTableSkeleton";
import MobileScrollLinkedPageHeader from "@/components/Shared/MobileScrollLinkedPageHeader";
import PageLayoutFeed from "@/components/Shared/PageLayoutFeed";
import Skeleton from "@/components/Shared/Skeleton";
import { AvatarImage } from "@/components/Shared/UI/Image";
import { useOptionalMainColumnScrollRef } from "@/context/MainColumnScrollRefContext";
import { NATIVE_TOKEN_SYMBOL } from "@/data/constants";
import {
  getLeaderboardUserRewardGho,
  LEADERBOARD_USER_REWARDS_TOP_N
} from "@/data/leaderboardUserRewards";
import {
  formatRewardsWindow,
  getDefaultUserRewardsMonth,
  getUserRewardsMonthDate,
  getUserRewardsMonths,
  isRewardsPeriodFinished,
  isUserRewardsMonth,
  rewardsPeriods,
  type UserRewardsMonth
} from "@/data/userRewardsMonths";
import cn from "@/helpers/cn";
import { fetchAccountsByAddresses } from "@/helpers/fetchAccountsByAddresses";
import formatAddress from "@/helpers/formatAddress";
import { formatCompactNumber } from "@/helpers/formatCompactNumber";
import getAccount from "@/helpers/getAccount";
import getAvatar from "@/helpers/getAvatar";
import { getLocalizedMonthName } from "@/helpers/getLocalizedMonthName";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { scrollMainColumnToTop } from "@/helpers/scrollMainColumnToTop";
import { buildMarketingPageJsonLd } from "@/helpers/seo/buildJsonLd";
import { resolveMarketingPageDescription } from "@/helpers/seo/resolveMarketingMetaDescription";
import {
  fetchUserRewardsTop,
  type UserRewardsMemberRank,
  type UserRewardsRow
} from "@/helpers/supabase/fetchUserRewardsLeaderboard";
import { getSupabaseConfig } from "@/helpers/supabase/getSupabaseConfig";
import { SURFACE_INSET_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import usePageContent from "@/hooks/usePageContent";
import { formatTranslation } from "@/i18n/formatTranslation";
import { getInitialLocale } from "@/i18n/getInitialLocale";
import { getAuthorPayoutLeaderboardPage } from "@/i18n/locales/pages/authorPayoutLeaderboard";
import { userRewardsLeaderboardContent } from "@/i18n/locales/pages/userRewardsLeaderboard";
import { useAccountStore } from "@/store/persisted/useAccountStore";

// The route chunk owns this module: start the locale fetch as soon as it
// evaluates so the fallback waits only on the network, not on chunk order.
// `load` never rejects (failures cache English), so Suspense cannot loop.
void userRewardsLeaderboardContent.load(getInitialLocale());

import type { AccountFragment } from "@/indexer/generated";

interface LeaderboardLine extends UserRewardsRow {
  account: AccountFragment | null;
}

/** Reward ladder ranks 1..N, rendered even when a rank has no winner yet. */
const REWARD_LADDER_RANKS = Array.from(
  { length: LEADERBOARD_USER_REWARDS_TOP_N },
  (_, index) => index + 1
);

const formatLeaderboardHpPoints = (count: number, unit: string): string =>
  `${formatCompactNumber(count)} ${unit}`;

const LeaderboardAuthorCell = ({
  account,
  address
}: {
  account: AccountFragment | null;
  address: string;
}) => {
  if (account) {
    const { link, name, username } = getAccount(account);

    return (
      <Link className="flex min-w-0 items-center gap-2 outline-none" to={link}>
        <AvatarImage
          alt=""
          className="size-8 shrink-0 rounded-avatar border border-border-default bg-surface-inset sm:size-9"
          height={36}
          loading="lazy"
          src={getAvatar(account)}
          width={36}
        />
        <div className="min-w-0">
          <AccountNameWithPremiumBadge
            address={account.address}
            className="text-xs sm:text-sm"
            name={name}
          />
          <p className="truncate text-sm text-text-secondary sm:text-xs">
            {username.startsWith("#") ? username : `@${username}`}
          </p>
        </div>
      </Link>
    );
  }

  return (
    <Link
      className="flex min-w-0 items-end gap-2 outline-none"
      to={`/account/${address}`}
    >
      <span className="text-sm text-text-primary">
        {formatAddress(address)}
      </span>
      <PremiumBadge address={address} size="sm" />
    </Link>
  );
};

const UserRewardsLeaderboard = () => {
  const { locale, t } = useLocale();
  const content = usePageContent(userRewardsLeaderboardContent, locale);
  const rankLabels = getAuthorPayoutLeaderboardPage(locale);
  const { currentAccount } = useAccountStore();
  const apolloClient = useApolloClient();
  const mainColumnScrollRef = useOptionalMainColumnScrollRef();
  const hasSupabase = Boolean(getSupabaseConfig());
  const [month, setMonth] = useState<UserRewardsMonth>(
    getDefaultUserRewardsMonth
  );

  const handleLeaderboardTitleClick = useCallback(() => {
    scrollMainColumnToTop(mainColumnScrollRef?.current ?? null);
  }, [mainColumnScrollRef]);

  const handleMonthChange = useCallback((type: string) => {
    if (!isUserRewardsMonth(type)) {
      return;
    }

    hapticSelection();
    setMonth(type);
  }, []);

  const monthTabs = useMemo(
    () =>
      getUserRewardsMonths().map((type) => ({
        name: getLocalizedMonthName(locale, getUserRewardsMonthDate(type)),
        shortName: getLocalizedMonthName(
          locale,
          getUserRewardsMonthDate(type),
          "short"
        ),
        type
      })),
    [locale]
  );

  const period = rewardsPeriods[month];

  const [lines, setLines] = useState<LeaderboardLine[]>([]);
  const [ranksByAddress, setRanksByAddress] = useState<
    Record<string, UserRewardsMemberRank>
  >({});
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const enrichRowsWithAccounts = useCallback(
    async (rows: UserRewardsRow[]): Promise<LeaderboardLine[]> => {
      if (rows.length === 0) {
        return [];
      }

      const addresses = rows.map((row) => row.account_address);
      const accounts = await fetchAccountsByAddresses(apolloClient, addresses);
      const accountByAddress = new Map(
        accounts.map((account) => [account.address.toLowerCase(), account])
      );

      return rows.map((row) => ({
        ...row,
        account: accountByAddress.get(row.account_address.toLowerCase()) ?? null
      }));
    },
    [apolloClient]
  );

  useEffect(() => {
    if (!hasSupabase) {
      setIsInitialLoading(false);
      return;
    }

    let cancelled = false;

    void (async () => {
      setLoadError(false);
      setIsInitialLoading(true);

      try {
        const result = await fetchUserRewardsTop(month);
        const enriched = await enrichRowsWithAccounts(result.rows);

        if (!cancelled) {
          setLines(enriched);
          setRanksByAddress(result.ranksByAddress);
        }
      } catch {
        if (!cancelled) {
          setLoadError(true);
        }
      } finally {
        if (!cancelled) {
          setIsInitialLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [enrichRowsWithAccounts, hasSupabase, month]);

  const viewerMonthRank = useMemo(() => {
    const address = currentAccount?.address?.toLowerCase();
    return address ? (ranksByAddress[address] ?? null) : null;
  }, [currentAccount?.address, ranksByAddress]);

  const topTenCutoffPoints =
    lines.length >= LEADERBOARD_USER_REWARDS_TOP_N
      ? (lines[LEADERBOARD_USER_REWARDS_TOP_N - 1]?.total_points ?? null)
      : null;

  const description = resolveMarketingPageDescription(
    locale,
    "userRewardsLeaderboard"
  );

  return (
    <PageLayoutFeed
      description={description}
      jsonLd={buildMarketingPageJsonLd(
        "/user-rewards",
        content.pageTitle,
        description
      )}
      title={content.pageTitle}
    >
      <MobileScrollLinkedPageHeader
        flatTop
        icon={<BackButton path="/leaderboard" />}
        onTitleClick={handleLeaderboardTitleClick}
        title={content.title}
        titleClickAriaLabel={t("post.page.scrollToTop")}
      />
      <div className={PROFILE_SHELL_CLASS}>
        <LeaderboardModeTabs active="monthly" />
        <div className="px-4 pt-3 sm:px-5">
          <PageHeader
            className="h-28 overflow-hidden rounded-panel"
            title={content.heroTitle}
          />
        </div>
        <div className="min-w-0 space-y-3 px-4 py-4 sm:px-5">
          <p className="text-pretty text-sm text-text-secondary leading-relaxed">
            <strong>
              {formatRewardsWindow(month, locale)}
              {isRewardsPeriodFinished(month)
                ? ` · ${t("experience.finished")}`
                : null}
            </strong>
            <br />
            {formatTranslation(t("experience.eligible"), {
              rank: period.prizes.length,
              tiers: period.tiers.join(", ")
            })}
          </p>
          <details
            className={cn(
              "group rounded-control px-3.5 py-2.5",
              SURFACE_INSET_CLASS
            )}
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 font-medium text-text-secondary text-xs [&::-webkit-details-marker]:hidden">
              <span>{t("lifi.howItWorks")}</span>
              <ChevronDownIcon
                aria-hidden
                className="size-icon-sm shrink-0 text-text-tertiary transition-transform duration-150 ease-standard group-open:rotate-180"
              />
            </summary>
            <div className="mt-2 space-y-2 text-sm text-text-secondary leading-relaxed">
              <p className="linkify">
                {content.premiumCta.beforeLink}
                <Link to="/premium">{content.premiumCta.linkLabel}</Link>
                {content.premiumCta.afterLink}
              </p>
              <p>{rankLabels.transactionCountNote}</p>
              {period.dailyClaims ? (
                <p>{t("experience.dailyIncluded")}</p>
              ) : null}
              <p>{content.hpExample}</p>
              <p>{content.manualReviewNote}</p>
            </div>
          </details>
        </div>
        <div className="min-w-0 space-y-4 px-4 pb-8 sm:px-5">
          <div
            aria-label={content.title}
            className={cn(
              SURFACE_INSET_CLASS,
              "grid grid-cols-5 gap-1 rounded-full border border-border-default p-1"
            )}
            role="tablist"
          >
            {monthTabs.map((tab) => {
              const isSelected = tab.type === month;

              return (
                <button
                  aria-label={tab.name}
                  aria-selected={isSelected}
                  className={cn(
                    "min-h-9 truncate rounded-full px-2 py-1.5 text-center text-xs transition-colors duration-150 ease-standard sm:text-sm",
                    FOCUS_RING_CLASS,
                    isSelected
                      ? "bg-surface-raised font-semibold text-text-primary shadow-card dark:bg-fill-control dark:shadow-none"
                      : "font-medium text-text-secondary hover:text-text-primary"
                  )}
                  key={tab.type}
                  onClick={() => handleMonthChange(tab.type)}
                  role="tab"
                  type="button"
                >
                  {/* Five long names do not fit side by side on a phone. */}
                  <span className="sm:hidden">{tab.shortName}</span>
                  <span className="hidden sm:inline">{tab.name}</span>
                </button>
              );
            })}
          </div>
          {currentAccount && isInitialLoading && hasSupabase ? (
            // Same strip as below, so the table does not drop when it lands.
            <div
              aria-hidden
              className={cn(
                "flex items-center justify-between gap-2 rounded-control px-4 py-3 text-sm",
                SURFACE_INSET_CLASS
              )}
            >
              <span className="font-medium">
                <Skeleton className="inline-block h-[0.75em] w-40 rounded align-middle" />
              </span>
              <span className="text-xs">
                <Skeleton className="inline-block h-[0.75em] w-24 rounded align-middle" />
              </span>
            </div>
          ) : null}
          {currentAccount && !isInitialLoading && !loadError && hasSupabase ? (
            <div
              className={cn(
                "flex flex-wrap items-center justify-between gap-2 rounded-control px-4 py-3 text-sm",
                SURFACE_INSET_CLASS
              )}
            >
              <span className="font-medium text-text-primary">
                {`${rankLabels.yourRankTitle} · ${getLocalizedMonthName(locale, getUserRewardsMonthDate(month))}`}
              </span>
              <div className="flex flex-wrap items-center gap-2 tabular-nums">
                {viewerMonthRank ? (
                  <>
                    <span className="rounded-full bg-surface-selected px-2.5 py-0.5 font-semibold text-brand-text text-xs">
                      {`#${viewerMonthRank.rank}`}
                    </span>
                    <span className="font-semibold text-text-primary text-xs">
                      {formatLeaderboardHpPoints(
                        viewerMonthRank.total_points,
                        content.pointsUnit
                      )}
                    </span>
                    {viewerMonthRank.rank > LEADERBOARD_USER_REWARDS_TOP_N &&
                    topTenCutoffPoints !== null ? (
                      <span className="text-text-secondary text-xs">
                        {`· #${LEADERBOARD_USER_REWARDS_TOP_N}: +${formatCompactNumber(
                          Math.max(
                            1,
                            topTenCutoffPoints -
                              viewerMonthRank.total_points +
                              1
                          )
                        )} ${content.pointsUnit}`}
                      </span>
                    ) : null}
                  </>
                ) : (
                  <span className="text-text-secondary text-xs">
                    {`0 ${content.pointsUnit}`}
                    {topTenCutoffPoints !== null
                      ? ` · #${LEADERBOARD_USER_REWARDS_TOP_N}: ${formatCompactNumber(topTenCutoffPoints)} ${content.pointsUnit}`
                      : ""}
                  </span>
                )}
              </div>
            </div>
          ) : null}
          {!hasSupabase || loadError ? (
            <p className="text-sm text-text-secondary">{content.unavailable}</p>
          ) : isInitialLoading ? (
            <>
              <LeaderboardPodiumSkeleton />
              <LeaderboardTableSkeleton
                authorLabel={content.author}
                pointsLabel={content.totalPoints}
                rankLabel={content.rank}
                rewardLabel={content.rewardGho}
                rows={LEADERBOARD_USER_REWARDS_TOP_N}
              />
            </>
          ) : (
            <>
              <LeaderboardPodium
                entries={lines.slice(0, 3).map((line, index) => ({
                  account: line.account,
                  address: line.account_address,
                  points: formatLeaderboardHpPoints(
                    line.total_points,
                    content.pointsUnit
                  ),
                  rank: index + 1
                }))}
                label={content.title}
              />
              <div className="min-w-0 overflow-hidden rounded-control border border-border-default">
                <table className="w-full table-fixed text-left text-xs sm:text-sm">
                  <colgroup>
                    <col className="w-9 sm:w-10" />
                    <col />
                    <col className="w-[4.75rem] sm:w-28" />
                    <col className="w-[5rem] sm:w-28" />
                  </colgroup>
                  <thead className="border-border-default border-b bg-surface-inset text-sm text-text-secondary sm:text-xs">
                    <tr>
                      <th className="px-2 py-2.5 font-medium sm:px-4 sm:py-3">
                        {content.rank}
                      </th>
                      <th className="px-2 py-2.5 font-medium sm:px-4 sm:py-3">
                        {content.author}
                      </th>
                      <th className="px-2 py-2.5 text-right font-medium leading-tight sm:px-4 sm:py-3">
                        {content.totalPoints}
                      </th>
                      <th className="px-2 py-2.5 text-right font-medium leading-tight sm:px-4 sm:py-3">
                        {content.rewardGho}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {REWARD_LADDER_RANKS.map((rank, index) => {
                      const line = lines[index] ?? null;
                      const rewardLabel = `${getLeaderboardUserRewardGho(rank, month)} ${NATIVE_TOKEN_SYMBOL}`;

                      return (
                        <tr
                          className={cn(
                            "border-border-default border-b last:border-b-0",
                            index % 2 === 0
                              ? "bg-surface-raised"
                              : "bg-surface-inset/60"
                          )}
                          key={`user-rewards-rank-${rank}`}
                        >
                          <td className="px-2 py-2.5 text-text-secondary tabular-nums sm:px-4 sm:py-3">
                            {rank}
                          </td>
                          <td className="min-w-0 px-2 py-2.5 sm:px-4 sm:py-3">
                            {line ? (
                              <LeaderboardAuthorCell
                                account={line.account}
                                address={line.account_address}
                              />
                            ) : (
                              <span aria-hidden className="text-text-secondary">
                                —
                              </span>
                            )}
                          </td>
                          <td className="px-2 py-2.5 text-right text-text-secondary tabular-nums sm:px-4 sm:py-3">
                            {line
                              ? formatLeaderboardHpPoints(
                                  line.total_points,
                                  content.pointsUnit
                                )
                              : "—"}
                          </td>
                          <td className="px-2 py-2.5 text-right font-medium text-sm tabular-nums sm:px-4 sm:py-3 sm:text-sm">
                            {rewardLabel}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </PageLayoutFeed>
  );
};

export default memo(UserRewardsLeaderboard);
