import { memo, type ReactNode } from "react";
import Skeleton from "@/components/Shared/Skeleton";
import cn from "@/helpers/cn";
import {
  SIDEBAR_CARD_BODY_CLASS,
  SIDEBAR_CARD_TITLE_CLASS,
  STAT_TILE_CLASS,
  STAT_TILE_LABEL_CLASS,
  STAT_TILE_VALUE_CLASS
} from "@/helpers/designSystem";
import { formatDisplayCountFull } from "@/helpers/formatDisplayCount";
import {
  SURFACE_CARD_CLASS,
  SURFACE_WELL_CLASS
} from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import usePlatformViewTotals from "@/hooks/usePlatformViewTotals";

interface PlatformStatProps {
  label: string;
  value: ReactNode;
}

const PlatformStat = ({ label, value }: PlatformStatProps) => (
  <div
    className={cn(
      STAT_TILE_CLASS,
      SURFACE_WELL_CLASS,
      "p-3 ring-1 ring-border-subtle"
    )}
  >
    {/* The tile clamps its caption to one line; the title keeps the full copy
        reachable when a longer translation is ellipsized. */}
    <dt className={STAT_TILE_LABEL_CLASS} title={label}>
      {label}
    </dt>
    <dd className={STAT_TILE_VALUE_CLASS}>{value}</dd>
  </div>
);

const PlatformStatsCard = () => {
  const { t } = useLocale();
  const { isLoading, totals } = usePlatformViewTotals();

  if (!isLoading && !totals) {
    return null;
  }

  const renderCount = (count: number | undefined): ReactNode =>
    isLoading || count === undefined ? (
      <Skeleton className="mt-1 h-5 w-20 rounded" />
    ) : (
      formatDisplayCountFull(count)
    );

  return (
    <div className={cn(SURFACE_CARD_CLASS, "overflow-hidden")}>
      <div className={SIDEBAR_CARD_BODY_CLASS}>
        <h2 className={SIDEBAR_CARD_TITLE_CLASS}>
          {t("sidebar.platformStats.title")}
        </h2>
        <dl className="grid grid-cols-2 gap-x-3 gap-y-2">
          <PlatformStat
            label={t("sidebar.platformStats.views")}
            value={renderCount(totals?.totalCount)}
          />
          <PlatformStat
            label={t("sidebar.platformStats.posts")}
            value={renderCount(totals?.postCount)}
          />
        </dl>
      </div>
    </div>
  );
};

export default memo(PlatformStatsCard);
