import {
  ArrowDownRightIcon,
  ArrowUpOnSquareIcon,
  ArrowUpRightIcon,
  ChartBarIcon
} from "@heroicons/react/24/outline";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { PROFILE_SHELL_CLASS } from "@/components/Account/profileLayout";
import AnalyticsBarList from "@/components/Analytics/AnalyticsBarList";
import AnalyticsPostRow from "@/components/Analytics/AnalyticsPostRow";
import AnalyticsRangeTabs from "@/components/Analytics/AnalyticsRangeTabs";
import AnalyticsShareDialog from "@/components/Analytics/AnalyticsShareDialog";
import AnalyticsStatCard from "@/components/Analytics/AnalyticsStatCard";
import ViewsChart from "@/components/Analytics/ViewsChart";
import BackButton from "@/components/Shared/BackButton";
import MobileScrollLinkedPageHeader from "@/components/Shared/MobileScrollLinkedPageHeader";
import NotLoggedIn from "@/components/Shared/NotLoggedIn";
import PageLayoutFeed from "@/components/Shared/PageLayoutFeed";
import Skeleton from "@/components/Shared/Skeleton";
import Button from "@/components/Shared/UI/Button";
import Card from "@/components/Shared/UI/Card";
import EmptyState from "@/components/Shared/UI/EmptyState";
import Spinner from "@/components/Shared/UI/Spinner";
import { Caption } from "@/components/Shared/UI/Typography";
import { useOptionalMainColumnScrollRef } from "@/context/MainColumnScrollRefContext";
import { TRANSFORMS } from "@/data/constants";
import {
  type AccountAnalyticsRangeKey,
  ANALYTICS_POST_SAFETY_CEILING,
  ANALYTICS_POSTS_PER_PAGE,
  DEFAULT_ACCOUNT_ANALYTICS_RANGE
} from "@/data/postAnalytics";
import { isActivePremiumTier, PREMIUM_TIER_BADGE_URLS } from "@/data/premium";
import { isAccountAnalyticsRangeKey } from "@/helpers/analytics/accountAnalyticsRange";
import {
  buildAnalyticsShareCardData,
  buildAnalyticsSharePostText,
  getAnalyticsShareFilename
} from "@/helpers/analytics/analyticsShare";
import {
  type AnalyticsPostSort,
  ENGAGEMENT_FIELDS,
  type EngagementField,
  sortAnalyticsPosts
} from "@/helpers/analytics/buildAccountAnalytics";
import {
  formatAnalyticsDayFull,
  formatAnalyticsDayLabel,
  formatAnalyticsWeekday
} from "@/helpers/analytics/formatAnalyticsDay";
import { canUseAccountAnalytics } from "@/helpers/canUseAccountAnalytics";
import cn from "@/helpers/cn";
import { formatDisplayCount } from "@/helpers/formatDisplayCount";
import getAvatar from "@/helpers/getAvatar";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { isPremiumSubscriptionActive } from "@/helpers/isPremiumSubscriptionActive";
import {
  getPostStatCountedLabel,
  type PostStatCountedKind
} from "@/helpers/postStatCountedLabel";
import { scrollMainColumnToTop } from "@/helpers/scrollMainColumnToTop";
import { useAccountAnalytics } from "@/hooks/useAccountAnalytics";
import { useLocale } from "@/hooks/useLocale";
import usePremiumTier from "@/hooks/usePremiumTier";
import { formatTranslation } from "@/i18n/formatTranslation";
import { getAccountAnalyticsPage } from "@/i18n/locales/pages/accountAnalytics";
import { useAccountStore } from "@/store/persisted/useAccountStore";

const formatAverage = (value: number): string =>
  formatDisplayCount(
    value >= 10 ? Math.round(value) : Math.round(value * 10) / 10
  );

const POST_SORTS: AnalyticsPostSort[] = ["views", "engagements", "rate"];

const ENGAGEMENT_KIND: Record<EngagementField, PostStatCountedKind> = {
  bookmarks: "bookmark",
  collects: "collect",
  comments: "comment",
  quotes: "quote",
  reposts: "repost",
  tips: "tip",
  upvotes: "like"
};

const AccountAnalytics = () => {
  const { currentAccount } = useAccountStore();
  const { locale, t } = useLocale();
  const content = getAccountAnalyticsPage(locale);
  const [searchParams, setSearchParams] = useSearchParams();
  const mainColumnScrollRef = useOptionalMainColumnScrollRef();
  const [sort, setSort] = useState<AnalyticsPostSort>("views");
  const [visibleCount, setVisibleCount] = useState(ANALYTICS_POSTS_PER_PAGE);
  const [isShareOpen, setIsShareOpen] = useState(false);

  const rawRange = searchParams.get("range");
  const rangeKey: AccountAnalyticsRangeKey = isAccountAnalyticsRangeKey(
    rawRange
  )
    ? rawRange
    : DEFAULT_ACCOUNT_ANALYTICS_RANGE;

  const {
    expiry,
    isLoading: isPremiumLoading,
    tier
  } = usePremiumTier(currentAccount?.address);
  const canUseAnalytics = canUseAccountAnalytics(
    tier,
    expiry,
    isPremiumLoading
  );

  const analytics = useAccountAnalytics(
    canUseAnalytics ? currentAccount?.address : undefined,
    rangeKey
  );

  useEffect(() => {
    setVisibleCount(ANALYTICS_POSTS_PER_PAGE);
  }, [rangeKey]);

  const handleRangeChange = useCallback(
    (nextRange: string) => {
      if (!isAccountAnalyticsRangeKey(nextRange) || nextRange === rangeKey) {
        return;
      }

      hapticSelection();
      setSearchParams({ range: nextRange }, { replace: true });
      scrollMainColumnToTop(mainColumnScrollRef?.current ?? null);
    },
    [mainColumnScrollRef, rangeKey, setSearchParams]
  );

  const handleTitleClick = useCallback(() => {
    scrollMainColumnToTop(mainColumnScrollRef?.current ?? null);
  }, [mainColumnScrollRef]);

  const handleShowMore = useCallback(() => {
    hapticSelection();
    setVisibleCount((count) => count + ANALYTICS_POSTS_PER_PAGE);
  }, []);

  const handleShowLess = useCallback(() => {
    hapticSelection();
    setVisibleCount(ANALYTICS_POSTS_PER_PAGE);
  }, []);

  const handleSort = (nextSort: AnalyticsPostSort) => {
    hapticSelection();
    setSort(nextSort);
    setVisibleCount(ANALYTICS_POSTS_PER_PAGE);
  };

  const handleRetry = useCallback(() => {
    hapticSelection();
    analytics.retry();
  }, [analytics.retry]);

  const username = currentAccount?.username?.localName ?? null;
  const badgeUrl =
    isActivePremiumTier(tier) && isPremiumSubscriptionActive(expiry)
      ? `/premium/${PREMIUM_TIER_BADGE_URLS[tier].split("/").pop()}`
      : null;

  const avatarUrl = currentAccount
    ? getAvatar(currentAccount, TRANSFORMS.AVATAR_BIG)
    : null;

  const shareMetrics = useMemo(
    () => ({
      avatarUrl,
      badgeUrl,
      change: analytics.change,
      dailyAverage: analytics.dailyAverage,
      engagementRate: analytics.engagementRate,
      engagements: analytics.engagements,
      lifetimeTotal: analytics.lifetimeTotal,
      publishedCount: analytics.publishedCount,
      rangeKey,
      rangeTotal: analytics.rangeTotal,
      username
    }),
    [
      analytics.change,
      analytics.dailyAverage,
      analytics.engagementRate,
      analytics.engagements,
      analytics.lifetimeTotal,
      analytics.publishedCount,
      analytics.rangeTotal,
      avatarUrl,
      badgeUrl,
      rangeKey,
      username
    ]
  );

  const shareCard = useMemo(
    () =>
      analytics.isViewDataLoading || analytics.isRangeBeforeDataStart
        ? null
        : buildAnalyticsShareCardData(shareMetrics),
    [
      analytics.isRangeBeforeDataStart,
      analytics.isViewDataLoading,
      shareMetrics
    ]
  );

  const sharePostText = useMemo(
    () =>
      analytics.isViewDataLoading || analytics.isRangeBeforeDataStart
        ? ""
        : buildAnalyticsSharePostText(shareMetrics),
    [
      analytics.isRangeBeforeDataStart,
      analytics.isViewDataLoading,
      shareMetrics
    ]
  );

  if (!currentAccount) {
    return <NotLoggedIn variant="analytics" />;
  }

  if (!canUseAnalytics) {
    return (
      <PageLayoutFeed noIndex title={content.pageTitle}>
        <MobileScrollLinkedPageHeader
          flatTop
          icon={<BackButton />}
          onTitleClick={handleTitleClick}
          title={content.title}
          titleAs="h1"
          titleClickAriaLabel={t("post.page.scrollToTop")}
        />
        <div className={PROFILE_SHELL_CLASS}>
          <p className="linkify p-4 text-sm text-text-secondary leading-relaxed sm:p-5">
            {content.upgradePrompt.beforeLink}
            <Link to="/premium">{content.upgradePrompt.linkLabel}</Link>
            {content.upgradePrompt.afterLink}
          </p>
        </div>
      </PageLayoutFeed>
    );
  }

  const isPending = analytics.isViewDataLoading;
  const formatPercent = (value: number) =>
    formatLocaleNumber(
      value,
      { maximumFractionDigits: 1, style: "percent" },
      locale
    );
  const highlights = [
    {
      label: content.stats.dailyAverage,
      value: formatAverage(analytics.dailyAverage)
    },
    {
      label: content.stats.peakDay,
      value: analytics.peakDay
        ? `${formatAnalyticsDayLabel(analytics.peakDay.dayKey, locale)} · ${formatDisplayCount(analytics.peakDay.viewCount)}`
        : "—"
    },
    {
      label: content.stats.lifetimeViews,
      value: formatDisplayCount(analytics.lifetimeTotal)
    }
  ];
  const engagementItems = ENGAGEMENT_FIELDS.filter(
    (field) => analytics.engagementCounts[field] > 0
  )
    .map((field) => ({
      key: field,
      label: getPostStatCountedLabel(
        locale,
        ENGAGEMENT_KIND[field],
        analytics.engagementCounts[field]
      ),
      value: analytics.engagementCounts[field],
      valueLabel: formatDisplayCount(analytics.engagementCounts[field])
    }))
    .sort((left, right) => right.value - left.value);
  const toAverageItem = (key: string, label: string, value: number) => ({
    key,
    label,
    value,
    valueLabel: formatAverage(value)
  });
  const weekdayItems = analytics.byWeekday.map(({ average, key }) =>
    toAverageItem(String(key), formatAnalyticsWeekday(key, locale), average)
  );
  const hourItems = analytics.byHourBlock.map(({ average, key }) =>
    toAverageItem(
      String(key),
      `${String(key * 4).padStart(2, "0")}:00 – ${String(key * 4 + 4).padStart(2, "0")}:00`,
      average
    )
  );
  const formatItems = analytics.byFormat.map(({ average, key, samples }) =>
    toAverageItem(key, `${content.formats.labels[key]} (${samples})`, average)
  );
  const sortedPosts = sortAnalyticsPosts(analytics.posts, sort);
  const visiblePosts = sortedPosts.slice(0, visibleCount);
  const remainingCount = Math.max(0, analytics.posts.length - visibleCount);
  const canCollapse = analytics.posts.length > ANALYTICS_POSTS_PER_PAGE;
  const hasNoPosts =
    !(analytics.isInitialLoading || analytics.isScanning) &&
    analytics.posts.length === 0;

  return (
    <PageLayoutFeed noIndex title={content.pageTitle}>
      <MobileScrollLinkedPageHeader
        flatTop
        icon={<BackButton />}
        onTitleClick={handleTitleClick}
        title={content.title}
        titleAs="h1"
        titleClickAriaLabel={t("post.page.scrollToTop")}
      />
      <div className={PROFILE_SHELL_CLASS}>
        <div className="space-y-4 px-4 py-4 sm:px-5">
          <p className="text-sm text-text-secondary leading-relaxed">
            {content.subtitle}
          </p>

          <AnalyticsRangeTabs
            active={rangeKey}
            content={content.range}
            onChange={handleRangeChange}
          />

          {analytics.isError ? (
            <Card variant="panel">
              <div className="flex flex-col items-start gap-3 p-4 sm:p-5">
                <p className="text-sm text-text-secondary">{content.error}</p>
                <Button onClick={handleRetry} outline size="sm" type="button">
                  {content.errorRetry}
                </Button>
              </div>
            </Card>
          ) : analytics.isInitialLoading ? (
            <div aria-busy="true" className="space-y-4">
              <Card className="space-y-4 px-4 py-4 sm:px-5" variant="panel">
                <div className="space-y-2">
                  <Skeleton className="h-3.5 w-24 rounded" />
                  <Skeleton className="h-9 w-32 rounded" />
                </div>
                <div className="flex h-40 items-end gap-2 pt-2 sm:h-48">
                  {[42, 68, 55, 88, 62, 95, 48, 74, 60, 82].map(
                    (height, index) => (
                      <Skeleton
                        className="flex-1 rounded-t"
                        key={`analytics-chart-bar-${index}`}
                        style={{ height: `${height}%` }}
                      />
                    )
                  )}
                </div>
              </Card>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {Array.from({ length: 4 }).map((_, index) => (
                  <Card
                    className="space-y-2 px-4 py-3"
                    key={`analytics-stat-skeleton-${index}`}
                    variant="panel"
                  >
                    <Skeleton className="h-3 w-20 rounded" />
                    <Skeleton className="h-6 w-16 rounded" />
                  </Card>
                ))}
              </div>
              <Card className="overflow-hidden" variant="panel">
                <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
                  <Skeleton className="h-4 w-28 rounded" />
                  <Skeleton className="h-3.5 w-8 rounded" />
                </div>
                <div className="divide-y divide-border-default border-border-default border-t">
                  {Array.from({ length: 4 }).map((_, index) => (
                    <div
                      className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5"
                      key={`analytics-post-skeleton-${index}`}
                    >
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <Skeleton className="h-4 w-4/5 rounded" />
                        <Skeleton className="h-3 w-24 rounded" />
                      </div>
                      <Skeleton className="h-4 w-12 shrink-0 rounded" />
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          ) : hasNoPosts ? (
            <EmptyState
              icon={<ChartBarIcon />}
              message={
                <span>
                  <span className="block font-medium text-text-primary">
                    {content.empty.title}
                  </span>
                  <span className="mt-1 block">{content.empty.body}</span>
                </span>
              }
            />
          ) : (
            <>
              <Card className="px-4 py-4 sm:px-5" variant="panel">
                {analytics.isViewDataLoading ? (
                  <div aria-busy="true" className="space-y-4">
                    <Skeleton className="h-9 w-32 rounded" />
                    <div className="flex h-40 items-end gap-2 sm:h-48">
                      {[38, 62, 50, 84, 58, 92, 46, 70, 56, 78].map(
                        (height, index) => (
                          <Skeleton
                            className="flex-1 rounded-t"
                            key={`analytics-view-bar-${index}`}
                            style={{ height: `${height}%` }}
                          />
                        )
                      )}
                    </div>
                  </div>
                ) : analytics.isRangeBeforeDataStart ? (
                  <div className="space-y-1">
                    <h2 className="font-semibold text-sm text-text-primary">
                      {content.chart.emptyTitle}
                    </h2>
                    <p className="text-sm text-text-secondary leading-relaxed">
                      {content.chart.emptyBody}
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-sm text-text-secondary">
                            {content.stats.rangeViews}
                          </h2>
                          <button
                            aria-label={`${content.share.button} (${content.range.options[rangeKey]})`}
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-full bg-surface-raised/80 px-2.5 py-1 font-medium text-text-secondary text-xs ring-1 ring-border-subtle transition-[background-color,color,transform] duration-150 ease-standard hover:bg-fill-control hover:text-text-primary active:scale-95 motion-reduce:active:scale-100 dark:bg-fill-control/60",
                              FOCUS_RING_CLASS
                            )}
                            onClick={() => {
                              hapticSelection();
                              setIsShareOpen(true);
                            }}
                            type="button"
                          >
                            <ArrowUpOnSquareIcon
                              aria-hidden
                              className="size-icon-xs"
                            />
                            {content.share.button} ·{" "}
                            {content.range.options[rangeKey]}
                          </button>
                        </div>
                        <p className="mt-1 font-bold text-4xl text-text-primary tabular-nums leading-none">
                          {formatDisplayCount(analytics.rangeTotal)}
                        </p>
                        {analytics.change === null ? null : (
                          <p className="mt-2 flex flex-wrap items-center gap-x-1.5 text-text-secondary text-xs">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 font-semibold tabular-nums",
                                analytics.change < 0
                                  ? "text-danger-text"
                                  : "text-success-text"
                              )}
                            >
                              {analytics.change < 0 ? (
                                <ArrowDownRightIcon
                                  aria-hidden
                                  className="size-icon-xs"
                                />
                              ) : (
                                <ArrowUpRightIcon
                                  aria-hidden
                                  className="size-icon-xs"
                                />
                              )}
                              {formatLocaleNumber(
                                analytics.change,
                                {
                                  maximumFractionDigits: 0,
                                  signDisplay: "exceptZero",
                                  style: "percent"
                                },
                                locale
                              )}
                            </span>
                            {content.stats.change}
                          </p>
                        )}
                      </div>
                      <dl className="flex flex-wrap gap-x-4 gap-y-2 sm:gap-x-5">
                        {highlights.map(({ label, value }) => (
                          <div key={label}>
                            <dt className="text-text-secondary text-xs">
                              {label}
                            </dt>
                            <dd className="mt-0.5 font-semibold text-sm text-text-primary tabular-nums">
                              {value}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                    <div className="mt-5">
                      <ViewsChart
                        content={content.chart}
                        key={rangeKey}
                        locale={locale}
                        points={analytics.dailyPoints}
                      />
                    </div>
                    {analytics.dataStart &&
                    analytics.dailyPoints.some((point) => !point.hasData) ? (
                      <Caption className="mt-2">
                        {formatTranslation(content.chart.dataStartNote, {
                          date: formatAnalyticsDayFull(
                            analytics.dataStart,
                            locale
                          )
                        })}
                      </Caption>
                    ) : null}
                  </>
                )}
              </Card>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <AnalyticsStatCard
                  label={content.stats.postsPublished}
                  value={formatDisplayCount(analytics.publishedCount)}
                />
                <AnalyticsStatCard
                  label={content.stats.engagements}
                  value={formatDisplayCount(analytics.engagements)}
                />
                <AnalyticsStatCard
                  label={content.stats.rate}
                  value={
                    isPending || analytics.engagementRate === null
                      ? "—"
                      : formatPercent(analytics.engagementRate)
                  }
                />
                <AnalyticsStatCard
                  label={content.stats.averagePerPost}
                  value={
                    isPending || analytics.averageViewsPerPost === null
                      ? "—"
                      : formatAverage(analytics.averageViewsPerPost)
                  }
                />
              </div>

              {analytics.engagements > 0 ? (
                <Card variant="panel">
                  <AnalyticsBarList
                    items={engagementItems}
                    note={content.engagement.note}
                    title={content.engagement.title}
                  />
                </Card>
              ) : null}

              {isPending ? null : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {weekdayItems.length > 0 ? (
                    <Card className="sm:only:col-span-2" variant="panel">
                      <AnalyticsBarList
                        items={weekdayItems}
                        note={content.weekdays.note}
                        title={content.weekdays.title}
                      />
                    </Card>
                  ) : null}
                  {hourItems.length > 0 ? (
                    <Card className="sm:only:col-span-2" variant="panel">
                      <AnalyticsBarList
                        items={hourItems}
                        note={content.perPostNote}
                        title={content.hours.title}
                      />
                    </Card>
                  ) : null}
                  {formatItems.length > 0 ? (
                    <Card className="sm:last:odd:col-span-2" variant="panel">
                      <AnalyticsBarList
                        items={formatItems}
                        note={content.perPostNote}
                        title={content.formats.title}
                      />
                    </Card>
                  ) : null}
                </div>
              )}

              <Card className="overflow-hidden" variant="panel">
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-3 sm:px-5">
                  <h2 className="font-semibold text-sm text-text-primary">
                    {content.posts.title}
                    <span className="ml-1.5 font-normal text-text-secondary tabular-nums">
                      {analytics.posts.length}
                    </span>
                  </h2>
                  <fieldset
                    aria-label={content.posts.sortLabel}
                    className="flex gap-1"
                  >
                    {POST_SORTS.map((key) => (
                      <button
                        aria-pressed={sort === key}
                        className={cn(
                          "min-h-9 rounded-full px-3 font-medium text-xs transition-colors duration-150 ease-standard",
                          sort === key
                            ? "bg-brand-500/10 text-brand-text"
                            : "text-text-secondary hover:bg-surface-hover hover:text-text-primary"
                        )}
                        key={key}
                        onClick={() => handleSort(key)}
                        type="button"
                      >
                        {content.posts.sorts[key]}
                      </button>
                    ))}
                  </fieldset>
                </div>
                <div className="divide-y divide-border-default border-border-default border-t">
                  {visiblePosts.map((post) => (
                    <AnalyticsPostRow
                      content={content.posts}
                      isCountPending={analytics.isViewDataLoading}
                      key={post.id}
                      locale={locale}
                      post={post}
                      sort={sort}
                    />
                  ))}
                </div>
                {remainingCount > 0 ? (
                  <div className="border-border-default border-t p-3">
                    <Button
                      className="w-full"
                      onClick={handleShowMore}
                      outline
                      size="sm"
                      type="button"
                    >
                      {formatTranslation(content.posts.showMoreWithCount, {
                        count: Math.min(
                          ANALYTICS_POSTS_PER_PAGE,
                          remainingCount
                        )
                      })}
                    </Button>
                  </div>
                ) : canCollapse ? (
                  <div className="border-border-default border-t p-3">
                    <Button
                      className="w-full"
                      onClick={handleShowLess}
                      outline
                      size="sm"
                      type="button"
                    >
                      {content.posts.showLess}
                    </Button>
                  </div>
                ) : null}
              </Card>

              <div className="space-y-1 text-text-secondary text-xs">
                {analytics.isScanning ? (
                  <p className="flex items-center gap-2">
                    <Spinner size="xs" />
                    {content.stats.scanning}
                  </p>
                ) : null}
                <p>{content.lifetimeNote}</p>
                {analytics.didHitCeiling ? (
                  <p>
                    {formatTranslation(content.stats.ceilingNote, {
                      count: ANALYTICS_POST_SAFETY_CEILING
                    })}
                  </p>
                ) : null}
              </div>
            </>
          )}
        </div>
      </div>
      <AnalyticsShareDialog
        activeRange={rangeKey}
        card={shareCard}
        content={content}
        filename={getAnalyticsShareFilename(rangeKey)}
        isLoading={analytics.isViewDataLoading}
        onClose={() => setIsShareOpen(false)}
        onRangeChange={handleRangeChange}
        open={isShareOpen}
        postText={sharePostText}
      />
    </PageLayoutFeed>
  );
};

export default AccountAnalytics;
