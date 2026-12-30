import { useQuery } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import type { AccountAnalyticsRangeKey } from "@/data/postAnalytics";
import {
  addUtcDays,
  resolveAccountAnalyticsWindow,
  toUtcDayKey
} from "@/helpers/analytics/accountAnalyticsRange";
import {
  type AnalyticsFormat,
  type AnalyticsPost,
  type AnalyticsReport,
  type AnalyticsSourcePost,
  buildAccountAnalytics
} from "@/helpers/analytics/buildAccountAnalytics";
import { resolveTargetPostFromAny } from "@/helpers/postHelpers";
import {
  fetchPostViewDailySeries,
  fetchPostViewDataStart,
  fetchPostViewTotals
} from "@/helpers/supabase/postViewAnalytics";
import useAuthorPosts, { type AuthorPost } from "@/hooks/useAuthorPosts";

const VIEW_DATA_STALE_MS = 60_000;
const DATA_START_STALE_MS = 24 * 60 * 60_000;

const FORMAT_BY_METADATA: Record<string, AnalyticsFormat> = {
  ArticleMetadata: "article",
  AudioMetadata: "audio",
  ImageMetadata: "image",
  LinkMetadata: "link",
  LivestreamMetadata: "video",
  ShortVideoMetadata: "video",
  TextOnlyMetadata: "text",
  VideoMetadata: "video"
};

type SourcePost = AnalyticsSourcePost & AuthorPost;

export type AccountAnalyticsPost = AnalyticsPost & AuthorPost;

export interface AccountAnalyticsResult extends AnalyticsReport<SourcePost> {
  dataStart: string | null;
  didHitCeiling: boolean;
  isError: boolean;
  isInitialLoading: boolean;
  isScanning: boolean;
  isViewDataLoading: boolean;
  /** Re-runs the indexer scan and the view-count reads after a failure. */
  retry: () => void;
}

export const useAccountAnalytics = (
  address: string | undefined,
  rangeKey: AccountAnalyticsRangeKey
): AccountAnalyticsResult => {
  const rangeWindow = useMemo(
    () => resolveAccountAnalyticsWindow(rangeKey),
    [rangeKey]
  );
  const previousSince = useMemo(
    () =>
      toUtcDayKey(addUtcDays(rangeWindow.start, -rangeWindow.dayKeys.length)),
    [rangeWindow]
  );
  const scan = useAuthorPosts(address);
  const postIds = useMemo(
    () => scan.posts.map((post) => post.id),
    [scan.posts]
  );
  const sourcePosts = useMemo<SourcePost[]>(
    () =>
      scan.posts.map((item) => {
        const target = resolveTargetPostFromAny(item.post);

        return {
          ...item,
          format:
            FORMAT_BY_METADATA[target?.metadata?.__typename ?? ""] ?? "other",
          stats: target?.stats
        };
      }),
    [scan.posts]
  );
  const isSettled = !(scan.isInitialLoading || scan.isScanning);
  const canLoadViewData = Boolean(address) && isSettled && postIds.length > 0;

  const totalsQuery = useQuery({
    enabled: canLoadViewData,
    queryFn: async () => {
      const totals = await fetchPostViewTotals(postIds, rangeWindow.since);

      if (!totals) {
        throw new Error("Failed to load post view totals");
      }

      return totals;
    },
    queryKey: ["account-analytics-totals", address, rangeKey, postIds],
    staleTime: VIEW_DATA_STALE_MS
  });

  const seriesQuery = useQuery({
    enabled: canLoadViewData,
    queryFn: async () => {
      const series = await fetchPostViewDailySeries(postIds, previousSince);

      if (!series) {
        throw new Error("Failed to load daily post views");
      }

      return series;
    },
    queryKey: ["account-analytics-series", address, rangeKey, postIds],
    staleTime: VIEW_DATA_STALE_MS
  });

  const dataStartQuery = useQuery({
    enabled: Boolean(address) && isSettled,
    queryFn: fetchPostViewDataStart,
    queryKey: ["account-analytics-data-start"],
    staleTime: DATA_START_STALE_MS
  });

  const dataStart = dataStartQuery.data ?? null;
  const report = useMemo(
    () =>
      buildAccountAnalytics({
        dataStart,
        posts: sourcePosts,
        previousSince,
        series: seriesQuery.data ?? [],
        totals: totalsQuery.data ?? [],
        window: rangeWindow
      }),
    [
      dataStart,
      previousSince,
      rangeWindow,
      seriesQuery.data,
      sourcePosts,
      totalsQuery.data
    ]
  );

  const { refetch: refetchTotals } = totalsQuery;
  const { refetch: refetchSeries } = seriesQuery;
  const { refetch: refetchDataStart } = dataStartQuery;

  const retry = useCallback(() => {
    scan.retry();
    void refetchTotals();
    void refetchSeries();
    void refetchDataStart();
  }, [refetchDataStart, refetchSeries, refetchTotals, scan.retry]);

  return {
    ...report,
    dataStart,
    didHitCeiling: scan.didHitCeiling,
    isError: scan.isError || totalsQuery.isError || seriesQuery.isError,
    isInitialLoading: scan.isInitialLoading,
    isScanning: scan.isScanning,
    isViewDataLoading:
      !isSettled ||
      dataStartQuery.isPending ||
      (canLoadViewData && (totalsQuery.isPending || seriesQuery.isPending)),
    retry
  };
};

export default useAccountAnalytics;
