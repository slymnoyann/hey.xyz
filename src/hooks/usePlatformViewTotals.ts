import { useQuery } from "@tanstack/react-query";
import { readPublicSidebarBootstrap } from "@/helpers/readPublicSidebarBootstrap";
import { getSupabaseConfig } from "@/helpers/supabase/getSupabaseConfig";
import {
  fetchPlatformViewTotals,
  type PlatformViewTotals
} from "@/helpers/supabase/postViewAnalytics";

const PLATFORM_VIEW_TOTALS_STALE_MS = 300_000;

interface UsePlatformViewTotalsResult {
  isLoading: boolean;
  totals: PlatformViewTotals | null;
}

/**
 * All-time platform view stats for the sidebar. Aggregated by Postgres and
 * cached for a few minutes, so it is safe on every page that renders the
 * sidebar.
 */
const usePlatformViewTotals = (): UsePlatformViewTotalsResult => {
  const hasSupabase = Boolean(getSupabaseConfig());

  const bootstrap = readPublicSidebarBootstrap();
  const seededStats = bootstrap?.platformStats ?? undefined;

  const query = useQuery({
    enabled: hasSupabase || Boolean(seededStats),
    queryFn: () => fetchPlatformViewTotals(),
    queryKey: ["platformViewTotals"],
    staleTime: PLATFORM_VIEW_TOTALS_STALE_MS,
    ...(seededStats
      ? {
          initialData: seededStats,
          initialDataUpdatedAt: bootstrap?.fetchedAt,
          refetchOnMount: false as const,
          refetchOnReconnect: false,
          refetchOnWindowFocus: false
        }
      : {})
  });

  return {
    // A disabled query stays `pending` forever, so gate on the config too.
    isLoading: hasSupabase && query.isPending,
    totals: query.data ?? null
  };
};

export default usePlatformViewTotals;
