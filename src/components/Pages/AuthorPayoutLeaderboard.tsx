import { useApolloClient } from "@apollo/client";
import { ChevronDownIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import YourRankCard from "@/components/Shared/Leaderboard/YourRankCard";
import MobileScrollLinkedPageHeader from "@/components/Shared/MobileScrollLinkedPageHeader";
import PageLayoutFeed from "@/components/Shared/PageLayoutFeed";
import FeedLoadMoreFooter from "@/components/Shared/Post/FeedLoadMoreFooter";
import { AvatarImage } from "@/components/Shared/UI/Image";
import { Caption, Text } from "@/components/Shared/UI/Typography";
import { useOptionalMainColumnScrollRef } from "@/context/MainColumnScrollRefContext";
import { PAGE_HEADER_HEYTOKEN_IMAGE } from "@/data/constants";
import cn from "@/helpers/cn";
import { fetchAccountsByAddresses } from "@/helpers/fetchAccountsByAddresses";
import formatAddress from "@/helpers/formatAddress";
import { formatCompactNumber } from "@/helpers/formatCompactNumber";
import getAccount from "@/helpers/getAccount";
import getAvatar from "@/helpers/getAvatar";
import { hapticSelection } from "@/helpers/haptics";
import { scrollMainColumnToTop } from "@/helpers/scrollMainColumnToTop";
import { buildMarketingPageJsonLd } from "@/helpers/seo/buildJsonLd";
import { resolveMarketingPageDescription } from "@/helpers/seo/resolveMarketingMetaDescription";
import {
  AUTHOR_PAYOUT_TOTALS_PAGE_SIZE,
  type AuthorPayoutTotalsRankedRow,
  type AuthorPayoutTotalsRow,
  fetchAuthorPayoutTotalsPage,
  fetchAuthorPayoutTotalsRankByAddress,
  fetchLeaderboardStats,
  type LeaderboardStats,
  parseLeaderboardTotalHp
} from "@/helpers/supabase/fetchAuthorPayoutTotalsLeaderboard";
import { getSupabaseConfig } from "@/helpers/supabase/getSupabaseConfig";
import { SURFACE_INSET_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import usePostFeedInfiniteScroll from "@/hooks/usePostFeedInfiniteScroll";
import { getAuthorPayoutLeaderboardPage } from "@/i18n/locales/pages/authorPayoutLeaderboard";
import type { AccountFragment } from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";

interface LeaderboardLine extends AuthorPayoutTotalsRow {
  account: AccountFragment | null;
  rank: number;
}

const formatLeaderboardHpPoints = (count: number, unit: string): string =>
  `${formatCompactNumber(count)} ${unit}`;

const STAT_TILE_CLASS = cn(
  "flex min-h-11 flex-col items-center justify-center rounded-control px-3 py-2.5 text-center",
  SURFACE_INSET_CLASS
);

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

const AuthorPayoutLeaderboard = () => {
  const { locale, t } = useLocale();
  const content = getAuthorPayoutLeaderboardPage(locale);
  const apolloClient = useApolloClient();
  const mainColumnScrollRef = useOptionalMainColumnScrollRef();
  const { currentAccount } = useAccountStore();
  const hasSupabase = Boolean(getSupabaseConfig());

  const [lines, setLines] = useState<LeaderboardLine[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [leaderboardStats, setLeaderboardStats] =
    useState<LeaderboardStats | null>(null);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [yourRankRow, setYourRankRow] =
    useState<AuthorPayoutTotalsRankedRow | null>(null);
  const [yourRankAccount, setYourRankAccount] =
    useState<AccountFragment | null>(null);
  const [isYourRankLoading, setIsYourRankLoading] = useState(false);

  const offsetRef = useRef(0);
  const isMountedRef = useRef(true);

  const handleLeaderboardTitleClick = useCallback(() => {
    scrollMainColumnToTop(mainColumnScrollRef?.current ?? null);
  }, [mainColumnScrollRef]);

  const enrichRowsWithAccounts = useCallback(
    async (
      rows: AuthorPayoutTotalsRow[],
      startRank: number
    ): Promise<LeaderboardLine[]> => {
      if (rows.length === 0) {
        return [];
      }

      const addresses = rows.map((row) => row.payout_author_address);
      const accounts = await fetchAccountsByAddresses(apolloClient, addresses);
      const accountByAddress = new Map(
        accounts.map((account) => [account.address.toLowerCase(), account])
      );

      return rows.map((row, index) => ({
        ...row,
        account:
          accountByAddress.get(row.payout_author_address.toLowerCase()) ?? null,
        rank: startRank + index
      }));
    },
    [apolloClient]
  );

  const appendPage = useCallback(
    async (offset: number, replace = false) => {
      const page = await fetchAuthorPayoutTotalsPage(offset);

      if (!isMountedRef.current) {
        return;
      }

      if (page.rows.length === 0 && offset === 0) {
        setLines([]);
        setTotalCount(page.totalCount);
        return;
      }

      const enriched = await enrichRowsWithAccounts(page.rows, offset + 1);

      if (!isMountedRef.current) {
        return;
      }

      setLines((previous) => (replace ? enriched : [...previous, ...enriched]));
      setTotalCount(page.totalCount);
      offsetRef.current = offset + page.rows.length;
    },
    [enrichRowsWithAccounts]
  );

  useEffect(() => {
    isMountedRef.current = true;

    if (!hasSupabase) {
      setIsInitialLoading(false);
      return;
    }

    void (async () => {
      setLoadError(false);
      setIsInitialLoading(true);
      offsetRef.current = 0;

      try {
        const [, stats] = await Promise.all([
          appendPage(0, true),
          fetchLeaderboardStats()
        ]);

        if (isMountedRef.current) {
          setLeaderboardStats(stats);
        }
      } catch {
        if (isMountedRef.current) {
          setLoadError(true);
        }
      } finally {
        if (isMountedRef.current) {
          setIsInitialLoading(false);
        }
      }
    })();

    return () => {
      isMountedRef.current = false;
    };
  }, [appendPage, hasSupabase]);

  useEffect(() => {
    if (!hasSupabase || !currentAccount?.address) {
      setYourRankRow(null);
      setYourRankAccount(null);
      setIsYourRankLoading(false);
      return;
    }

    let cancelled = false;

    void (async () => {
      setIsYourRankLoading(true);

      try {
        const row = await fetchAuthorPayoutTotalsRankByAddress(
          currentAccount.address
        );

        if (cancelled) {
          return;
        }

        setYourRankRow(row);

        if (!row) {
          setYourRankAccount(null);
          return;
        }

        const accounts = await fetchAccountsByAddresses(apolloClient, [
          row.payout_author_address
        ]);

        if (!cancelled) {
          setYourRankAccount(accounts[0] ?? null);
        }
      } catch {
        if (!cancelled) {
          setYourRankRow(null);
          setYourRankAccount(null);
        }
      } finally {
        if (!cancelled) {
          setIsYourRankLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [apolloClient, currentAccount?.address, hasSupabase]);

  const hasMore = lines.length < totalCount;

  const handleLoadMore = useCallback(async () => {
    if (!hasMore || isLoadingMore || isInitialLoading) {
      return;
    }

    setIsLoadingMore(true);

    try {
      await appendPage(offsetRef.current, false);
    } catch {
      setLoadError(true);
    } finally {
      setIsLoadingMore(false);
    }
  }, [appendPage, hasMore, isInitialLoading, isLoadingMore]);

  const { loadMoreSentinelRef } = usePostFeedInfiniteScroll({
    handleEndReached: handleLoadMore,
    hasMore,
    isLoadingMore,
    scrollRootRef: mainColumnScrollRef ?? undefined
  });

  const showSignInPrompt = useMemo(
    () => hasSupabase && !currentAccount?.address,
    [currentAccount?.address, hasSupabase]
  );

  const currentAddress = currentAccount?.address?.toLowerCase() ?? null;

  const handleSignInClick = () => {
    hapticSelection();
  };

  const description = resolveMarketingPageDescription(
    locale,
    "authorPayoutLeaderboard"
  );

  return (
    <PageLayoutFeed
      description={description}
      jsonLd={buildMarketingPageJsonLd(
        "/leaderboard",
        content.pageTitle,
        description
      )}
      title={content.pageTitle}
    >
      <MobileScrollLinkedPageHeader
        flatTop
        icon={<BackButton path="/" />}
        onTitleClick={handleLeaderboardTitleClick}
        title={content.title}
        titleAs="h1"
        titleClickAriaLabel={t("post.page.scrollToTop")}
      />
      <div className={PROFILE_SHELL_CLASS}>
        <LeaderboardModeTabs active="all-time" />
        <div className="px-4 pt-3 sm:px-5">
          <PageHeader
            backgroundImageUrl={PAGE_HEADER_HEYTOKEN_IMAGE}
            backgroundPosition="center"
            backgroundSize="100% auto"
            className="h-32 overflow-hidden rounded-panel sm:h-36"
            hideOverlay
            hideTitle
          />
        </div>
        <div className="min-w-0 space-y-4 p-4 sm:p-5">
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold text-base text-text-primary">
                {content.sectionTitle}
              </h2>
              <Caption className="linkify text-pretty leading-snug">
                {content.userRewardsBeforeLink}
                <Link to="/user-rewards">{content.userRewardsLinkLabel}</Link>
                {content.userRewardsAfterLink}
              </Caption>
            </div>
            {leaderboardStats ? (
              <div className="grid grid-cols-2 gap-2 md:gap-3">
                <div className={STAT_TILE_CLASS}>
                  <Text className="font-semibold tabular-nums">
                    {formatCompactNumber(leaderboardStats.participantCount)}
                  </Text>
                  <Caption className="mt-0.5">
                    {content.statsParticipantsLabel}
                  </Caption>
                </div>
                <div className={STAT_TILE_CLASS}>
                  <Text className="font-semibold tabular-nums">
                    {formatLeaderboardHpPoints(
                      leaderboardStats.totalPoints,
                      content.pointsUnit
                    )}
                  </Text>
                  <Caption className="mt-0.5">
                    {content.statsTotalHpLabel}
                  </Caption>
                </div>
              </div>
            ) : null}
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
              <Caption className="linkify mt-2 block text-pretty leading-relaxed">
                {content.transactionCountNoteBeforeLink}
                <Link to="/social-payment">
                  {content.transactionCountNoteLinkLabel}
                </Link>
                {content.transactionCountNoteAfterLink}{" "}
                {t("experience.dailyIncluded")}
              </Caption>
            </details>
          </section>

          {showSignInPrompt ? (
            <div
              className={cn(
                "rounded-control px-4 py-3 text-sm text-text-secondary",
                SURFACE_INSET_CLASS
              )}
            >
              <p>{content.signInForRank}</p>
              <Link
                className="mt-1 inline-flex min-h-11 items-center gap-0.5 font-semibold text-brand-text text-sm"
                onClick={handleSignInClick}
                to="/connect"
              >
                {content.signInLink}
                <ChevronRightIcon
                  aria-hidden
                  className="size-icon-sm shrink-0"
                />
              </Link>
            </div>
          ) : currentAccount?.address ? (
            <YourRankCard
              account={yourRankAccount}
              content={content}
              currentAccount={currentAccount}
              isLoading={isYourRankLoading}
              row={yourRankRow}
            />
          ) : null}

          <section aria-label={content.sectionTitle} className="space-y-2">
            {!hasSupabase || loadError ? (
              <p className="text-sm text-text-secondary">
                {content.unavailable}
              </p>
            ) : isInitialLoading ? (
              <>
                <LeaderboardPodiumSkeleton />
                <LeaderboardTableSkeleton
                  authorLabel={content.author}
                  pointsLabel={content.totalPoints}
                  rankLabel={content.rank}
                  rows={AUTHOR_PAYOUT_TOTALS_PAGE_SIZE}
                />
              </>
            ) : lines.length === 0 ? (
              <p className="text-sm text-text-secondary">{content.empty}</p>
            ) : (
              <>
                <LeaderboardPodium
                  entries={lines.slice(0, 3).map((line) => ({
                    account: line.account,
                    address: line.payout_author_address,
                    points: formatLeaderboardHpPoints(
                      parseLeaderboardTotalHp(line),
                      content.pointsUnit
                    ),
                    rank: line.rank
                  }))}
                  label={content.sectionTitle}
                />
                <div className="min-w-0 overflow-hidden rounded-control border border-border-default">
                  <table className="w-full table-fixed text-left text-xs sm:text-sm">
                    <colgroup>
                      <col className="w-9 sm:w-10" />
                      <col />
                      <col className="w-[6.75rem] sm:w-36" />
                    </colgroup>
                    <thead className="border-border-default border-b bg-surface-inset text-sm text-text-secondary sm:text-xs">
                      <tr>
                        <th className="px-2 py-2.5 font-medium sm:px-4 sm:py-3">
                          {content.rank}
                        </th>
                        <th className="px-2 py-2.5 font-medium sm:px-4 sm:py-3">
                          {content.author}
                        </th>
                        <th className="whitespace-nowrap px-2 py-2.5 text-right font-medium leading-tight sm:px-4 sm:py-3">
                          {content.totalPoints}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {lines.map((line, index) => {
                        const isCurrent =
                          currentAddress !== null &&
                          line.payout_author_address.toLowerCase() ===
                            currentAddress;

                        return (
                          <tr
                            aria-current={isCurrent ? "true" : undefined}
                            className={cn(
                              "border-border-default border-b last:border-b-0",
                              isCurrent
                                ? "bg-brand-500/[0.08] dark:bg-brand-400/10"
                                : index % 2 === 0
                                  ? "bg-surface-raised"
                                  : "bg-surface-inset/60"
                            )}
                            key={line.payout_author_address}
                          >
                            <td className="px-2 py-2.5 text-text-secondary tabular-nums sm:px-4 sm:py-3">
                              {line.rank}
                            </td>
                            <td className="min-w-0 px-2 py-2.5 sm:px-4 sm:py-3">
                              <LeaderboardAuthorCell
                                account={line.account}
                                address={line.payout_author_address}
                              />
                            </td>
                            <td className="px-2 py-2.5 text-right font-medium text-sm tabular-nums sm:px-4 sm:py-3">
                              {formatLeaderboardHpPoints(
                                parseLeaderboardTotalHp(line),
                                content.pointsUnit
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {isLoadingMore ? (
                  <Caption className="text-center">
                    {content.loadingMore}
                  </Caption>
                ) : null}
                <FeedLoadMoreFooter loadMoreSentinelRef={loadMoreSentinelRef} />
              </>
            )}
          </section>
        </div>
      </div>
    </PageLayoutFeed>
  );
};

export default memo(AuthorPayoutLeaderboard);
