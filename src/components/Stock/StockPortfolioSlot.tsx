import { type ComponentProps, lazy, Suspense, useState } from "react";
import Skeleton from "@/components/Shared/Skeleton";
import { Caption } from "@/components/Shared/UI/Typography";
import cn from "@/helpers/cn";
import {
  getLoadedStockPortfolio,
  loadStockPortfolio
} from "@/helpers/loadStockPortfolio";
import { SURFACE_CARD_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";

const LazyStockPortfolioCard = lazy(loadStockPortfolio);

/**
 * The portfolio card's outline, line for line, for the moment before the prices
 * are here. Its own words are already known, so only the figures are grey.
 */
export const StockPortfolioSkeleton = ({
  hasLoan = false
}: {
  hasLoan?: boolean;
}) => {
  const { t } = useLocale();

  return (
    <div
      aria-busy="true"
      className={cn(SURFACE_CARD_CLASS, "@container relative p-4 sm:p-5")}
    >
      <div className="flex @md:flex-row flex-col @md:items-center @md:justify-between gap-4">
        <div className="min-w-0 flex-1">
          <Caption className="flex h-6 items-center font-semibold tracking-wide">
            {t("stock.portfolioValue")}
          </Caption>
          <Skeleton className="mt-1.5 h-10 w-40 rounded-control sm:h-12 sm:w-52" />
          {hasLoan ? <Skeleton className="mt-1 h-4 w-44 rounded" /> : null}
        </div>
        <div className="flex h-27 @md:w-54 w-full shrink-0 items-center justify-center">
          <Skeleton className="size-25 rounded-full" />
        </div>
      </div>
      <div className="mt-4 flex items-start gap-2">
        <Skeleton className="h-16.75 min-w-0 flex-1 rounded-well sm:h-12.5" />
        <div className="@md:static absolute top-4 right-4 flex shrink-0 gap-2">
          <Skeleton className="@md:size-12.5 size-10 rounded-well" />
          <Skeleton className="@md:size-12.5 size-10 rounded-well" />
        </div>
      </div>
      <span className="sr-only">{t("stock.browse.balancesLoading")}</span>
    </div>
  );
};

/** The portfolio, at once when its code is already here, else after its outline. */
const StockPortfolioSlot = ({
  hasLoan,
  ...props
}: ComponentProps<typeof LazyStockPortfolioCard> & { hasLoan?: boolean }) => {
  const [Loaded] = useState(getLoadedStockPortfolio);

  return Loaded ? (
    <Loaded {...props} />
  ) : (
    <Suspense fallback={<StockPortfolioSkeleton hasLoan={hasLoan} />}>
      <LazyStockPortfolioCard {...props} />
    </Suspense>
  );
};

export default StockPortfolioSlot;
