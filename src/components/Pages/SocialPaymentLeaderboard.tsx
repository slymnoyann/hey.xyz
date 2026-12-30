import { useApolloClient } from "@apollo/client";
import { CheckCircleIcon } from "@heroicons/react/24/outline";
import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { PROFILE_SHELL_CLASS } from "@/components/Account/profileLayout";
import PageHeader from "@/components/Pages/PageHeader";
import PremiumBadge from "@/components/Premium/PremiumBadge";
import AccountNameWithPremiumBadge from "@/components/Shared/Account/AccountNameWithPremiumBadge";
import BackButton from "@/components/Shared/BackButton";
import LeaderboardPodium, {
  LeaderboardPodiumSkeleton
} from "@/components/Shared/Leaderboard/LeaderboardPodium";
import LeaderboardTableSkeleton from "@/components/Shared/Leaderboard/LeaderboardTableSkeleton";
import MobileScrollLinkedPageHeader from "@/components/Shared/MobileScrollLinkedPageHeader";
import PageLayoutFeed from "@/components/Shared/PageLayoutFeed";
import { AvatarImage } from "@/components/Shared/UI/Image";
import TabsStretchGrid from "@/components/Shared/UI/TabsStretchGrid";
import { useOptionalMainColumnScrollRef } from "@/context/MainColumnScrollRefContext";
import { NATIVE_TOKEN_SYMBOL } from "@/data/constants";
import {
  type CreatorAwardsMonth,
  getCreatorAwardsRewardGho,
  getDefaultCreatorAwardsMonth,
  isCreatorAwardsMonth
} from "@/data/creatorAwardsMonths";
import cn from "@/helpers/cn";
import { fetchAccountsByAddresses } from "@/helpers/fetchAccountsByAddresses";
import formatAddress from "@/helpers/formatAddress";
import { formatCompactNumber } from "@/helpers/formatCompactNumber";
import getAccount from "@/helpers/getAccount";
import getAvatar from "@/helpers/getAvatar";
import { scrollMainColumnToTop } from "@/helpers/scrollMainColumnToTop";
import { buildMarketingPageJsonLd } from "@/helpers/seo/buildJsonLd";
import { resolveMarketingPageDescription } from "@/helpers/seo/resolveMarketingMetaDescription";
import {
  AUTHOR_PAYOUT_LEADERBOARD_TOP_N,
  type AuthorPayoutLeaderboardRow,
  fetchAuthorPayoutLeaderboardTop
} from "@/helpers/supabase/fetchAuthorPayoutLeaderboard";
import { getSupabaseConfig } from "@/helpers/supabase/getSupabaseConfig";
import { useLocale } from "@/hooks/useLocale";
import usePageContent from "@/hooks/usePageContent";
import { getInitialLocale } from "@/i18n/getInitialLocale";
import { socialPaymentLeaderboardContent } from "@/i18n/locales/pages/socialPaymentLeaderboard";

// The route chunk owns this module: start the locale fetch as soon as it
// evaluates so the fallback waits only on the network, not on chunk order.
// `load` never rejects (failures cache English), so Suspense cannot loop.
void socialPaymentLeaderboardContent.load(getInitialLocale());

import type { AccountFragment } from "@/indexer/generated";

interface LeaderboardLine extends AuthorPayoutLeaderboardRow {
  account: AccountFragment | null;
}

/** 0.01 GHO author share (same unit as GHO HP). */
const AUTHOR_SHARE_UNIT_WEI = 10n ** 16n;

const formatAuthorShareCount = (wei: string): string => {
  try {
    const units = BigInt(wei) / AUTHOR_SHARE_UNIT_WEI;
    if (units <= 0n) {
      return formatCompactNumber(0);
    }
    if (units > BigInt(Number.MAX_SAFE_INTEGER)) {
      return units.toString();
    }

    return formatCompactNumber(Number(units));
  } catch {
    return formatCompactNumber(0);
  }
};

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

const SocialPaymentLeaderboard = () => {
  const { locale, t } = useLocale();
  const content = usePageContent(socialPaymentLeaderboardContent, locale);
  const apolloClient = useApolloClient();
  const mainColumnScrollRef = useOptionalMainColumnScrollRef();
  const hasSupabase = Boolean(getSupabaseConfig());
  const [month, setMonth] = useState<CreatorAwardsMonth>(
    getDefaultCreatorAwardsMonth
  );

  const handleLeaderboardTitleClick = useCallback(() => {
    scrollMainColumnToTop(mainColumnScrollRef?.current ?? null);
  }, [mainColumnScrollRef]);

  const handleMonthChange = useCallback((type: string) => {
    if (!isCreatorAwardsMonth(type)) {
      return;
    }

    setMonth(type);
  }, []);

  const monthTabs = useMemo(
    () => [
      { name: content.monthTabJuly, type: "july" },
      { name: content.monthTabAugust, type: "august" }
    ],
    [content.monthTabAugust, content.monthTabJuly]
  );

  const subtitle =
    month === "august" ? content.subtitleAugust : content.subtitleJuly;

  const [lines, setLines] = useState<LeaderboardLine[]>([]);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const enrichRowsWithAccounts = useCallback(
    async (rows: AuthorPayoutLeaderboardRow[]): Promise<LeaderboardLine[]> => {
      if (rows.length === 0) {
        return [];
      }

      const addresses = rows.map((row) => row.payout_author_address);
      const accounts = await fetchAccountsByAddresses(apolloClient, addresses);
      const accountByAddress = new Map(
        accounts.map((account) => [account.address.toLowerCase(), account])
      );

      return rows.map((row) => ({
        ...row,
        account:
          accountByAddress.get(row.payout_author_address.toLowerCase()) ?? null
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
        const result = await fetchAuthorPayoutLeaderboardTop(month);
        const enriched = await enrichRowsWithAccounts(result.rows);

        if (!cancelled) {
          setLines(enriched);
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

  const description = resolveMarketingPageDescription(
    locale,
    "socialPaymentLeaderboard"
  );

  return (
    <PageLayoutFeed
      description={description}
      jsonLd={buildMarketingPageJsonLd(
        "/social-payment/leaderboard",
        content.pageTitle,
        description
      )}
      title={content.pageTitle}
    >
      <MobileScrollLinkedPageHeader
        flatTop
        icon={<BackButton path="/social-payment" />}
        onTitleClick={handleLeaderboardTitleClick}
        title={content.title}
        titleClickAriaLabel={t("post.page.scrollToTop")}
      />
      <div className={PROFILE_SHELL_CLASS}>
        <div className="px-4 pt-3 sm:px-5">
          <PageHeader
            className="h-32 overflow-hidden rounded-panel"
            title={content.heroTitle}
          />
        </div>
        <div className="min-w-0 space-y-3 px-4 py-4 sm:px-5">
          <div className="space-y-2 text-sm text-text-secondary leading-relaxed">
            <p>{subtitle}</p>
            <p className="linkify">
              {content.premiumCta.beforeLink}
              <Link to="/premium">{content.premiumCta.linkLabel}</Link>
              {content.premiumCta.afterLink}
            </p>
            <p>{content.transactionCountNote}</p>
            <p>{content.transactionCountExample}</p>
            <p>{content.manualReviewNote}</p>
          </div>
        </div>
        <div className="min-w-0 space-y-4 px-4 pb-8 sm:px-5">
          <TabsStretchGrid
            active={month}
            ariaLabel={content.title}
            layoutId="creator_awards_month_tab"
            setActive={handleMonthChange}
            tabs={monthTabs}
          />
          {month === "july" ? (
            <output className="!mt-6 flex items-start gap-2.5 rounded-control border border-success-500/20 bg-success-500/[0.07] px-3.5 py-3 dark:border-success-400/20 dark:bg-success-400/10">
              <CheckCircleIcon
                aria-hidden
                className="mt-0.5 size-icon-lg shrink-0 text-success-text"
              />
              <p className="text-sm text-success-text leading-snug">
                {content.julyTipsSentNote}
              </p>
            </output>
          ) : null}
          {!hasSupabase || loadError ? (
            <p className="text-sm text-text-secondary">{content.unavailable}</p>
          ) : isInitialLoading ? (
            <>
              <LeaderboardPodiumSkeleton />
              <LeaderboardTableSkeleton
                authorLabel={content.author}
                pointsLabel={content.payoutCount}
                rankLabel={content.rank}
                rewardLabel={content.rewardGho}
                rows={AUTHOR_PAYOUT_LEADERBOARD_TOP_N}
              />
            </>
          ) : lines.length === 0 ? (
            <p className="text-sm text-text-secondary">{content.empty}</p>
          ) : (
            <>
              <LeaderboardPodium
                entries={lines.slice(0, 3).map((line, index) => ({
                  account: line.account,
                  address: line.payout_author_address,
                  points: formatAuthorShareCount(line.total_author_wei),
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
                        {content.payoutCount}
                      </th>
                      <th className="px-2 py-2.5 text-right font-medium leading-tight sm:px-4 sm:py-3">
                        {content.rewardGho}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {lines.map((line, index) => {
                      const rank = index + 1;
                      const rewardLabel = `${getCreatorAwardsRewardGho(month, rank)} ${NATIVE_TOKEN_SYMBOL}`;

                      return (
                        <tr
                          className={cn(
                            "border-border-default border-b last:border-b-0",
                            index % 2 === 0
                              ? "bg-surface-raised"
                              : "bg-surface-inset/60"
                          )}
                          key={line.payout_author_address}
                        >
                          <td className="px-2 py-2.5 text-text-secondary tabular-nums sm:px-4 sm:py-3">
                            {index + 1}
                          </td>
                          <td className="min-w-0 px-2 py-2.5 sm:px-4 sm:py-3">
                            <LeaderboardAuthorCell
                              account={line.account}
                              address={line.payout_author_address}
                            />
                          </td>
                          <td className="px-2 py-2.5 text-right text-text-secondary tabular-nums sm:px-4 sm:py-3">
                            {formatAuthorShareCount(line.total_author_wei)}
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

export default memo(SocialPaymentLeaderboard);
