import { useMemo } from "react";
import { Link } from "react-router";
import ScrollRow from "@/components/Shared/ScrollRow";
import Skeleton from "@/components/Shared/Skeleton";
import {
  StockChangeLabel,
  StockSparkline
} from "@/components/Stock/StockChange";
import StockLogo from "@/components/Stock/StockLogo";
import useStockMorph from "@/components/Stock/useStockMorph";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { formatStockCurrency } from "@/helpers/intl/formatStockCurrency";
import { pickStockMovers } from "@/helpers/stockMovers";
import { SURFACE_CARD_CLASS } from "@/helpers/surfaceLayers";
import {
  buildStockDetailPath,
  type TokenizedStockCatalogToken
} from "@/helpers/tokenizedStocks";
import { spokenCompanyName } from "@/helpers/tokenizedStockTrade/portfolioShare";
import { useLocale } from "@/hooks/useLocale";

const MOVERS = 10;

/**
 * One mover: who, what it costs, and how its day looks. The day's change stands
 * beside the logo and the name has the card's whole width; side by side, most
 * names ended after six letters.
 */
const Mover = ({ token }: { token: TokenizedStockCatalogToken }) => {
  const { locale } = useLocale();
  const { onPointerDown, open } = useStockMorph(token.symbol);

  return (
    <li className="shrink-0 snap-start">
      <Link
        className={cn(
          SURFACE_CARD_CLASS,
          "flex w-36 flex-col p-3 transition-[background-color,transform] duration-150 ease-standard hover:bg-surface-hover active:scale-[0.97] motion-reduce:active:scale-100",
          FOCUS_RING_CLASS
        )}
        onClick={(event) => {
          hapticSelection();
          open(event);
        }}
        onPointerDown={onPointerDown}
        to={buildStockDetailPath(token.symbol)}
      >
        <span className="flex items-start justify-between">
          <StockLogo
            className="size-8 rounded-icon ring-1 ring-border-subtle"
            iconUrl={token.iconUrl}
            name={token.name}
            pixels={32}
          />
          <span className="flex h-5 items-center text-xs leading-none">
            <StockChangeLabel pill value={token.change24h ?? null} />
          </span>
        </span>
        <span className="mt-2 truncate font-semibold text-sm text-text-primary">
          {spokenCompanyName(token.name)}
        </span>
        <span className="truncate text-text-secondary text-xs tabular-nums">
          {token.price === null
            ? token.ticker
            : formatStockCurrency(token.price, locale, {
                maximumFractionDigits: 2,
                minimumFractionDigits: 2
              })}
        </span>
        <StockSparkline
          className="mt-2"
          height={40}
          points={token.spark7d ?? []}
          today={token.change24h ?? null}
          width={118}
        />
      </Link>
    </li>
  );
};

const RAIL_CLASS = "space-y-2.5 pt-1 lg:hidden";
const RAIL_TITLE_CLASS =
  "px-1 font-bold text-lg text-text-primary tracking-tight";
/** Out to the screen's edges, past the page's own margin. */
const RAIL_ROW_CLASS =
  "-mx-3.5 scroll-px-3.5 px-3.5 sm:-mx-5 sm:scroll-px-5 sm:px-5";
const CARDS_CLASS = "gap-2.5 pb-0.5";

interface StockMoverCardsProps {
  /** Where the row begins and ends. */
  className: string;
  tokens: readonly TokenizedStockCatalogToken[];
}

/** Today's biggest moves as cards to leaf through. */
export const StockMoverCards = ({
  className,
  tokens
}: StockMoverCardsProps) => (
  <ScrollRow className={cn(CARDS_CLASS, className)}>
    {tokens.map((token) => (
      <Mover key={token.contractAddress} token={token} />
    ))}
  </ScrollRow>
);

/** The row before the market has answered, card for card. */
export const StockMoverCardsSkeleton = ({
  className
}: Pick<StockMoverCardsProps, "className">) => (
  <div className={cn("flex overflow-hidden", CARDS_CLASS, className)}>
    {["a", "b", "c", "d", "e"].map((key) => (
      <div className={cn(SURFACE_CARD_CLASS, "w-36 shrink-0 p-3")} key={key}>
        <div className="flex items-start justify-between">
          <Skeleton className="size-8 rounded-icon" />
          <Skeleton className="h-5 w-14 rounded-full" />
        </div>
        <Skeleton className="mt-2.5 h-3.5 w-20 rounded" />
        <Skeleton className="mt-1.5 h-3 w-14 rounded" />
        <Skeleton className="mt-2.5 h-10 w-full rounded-icon" />
      </div>
    ))}
  </div>
);

/** Enough of them to be a row; with fewer there is nothing to leaf through. */
export const useStockMovers = (
  tokens: readonly TokenizedStockCatalogToken[]
): TokenizedStockCatalogToken[] =>
  useMemo(() => {
    const movers = pickStockMovers(tokens, MOVERS);

    return movers.length < 3 ? [] : movers;
  }, [tokens]);

export const StockMoversRailSkeleton = () => {
  const { t } = useLocale();

  return (
    <div aria-busy="true" className={RAIL_CLASS}>
      <p className={RAIL_TITLE_CLASS}>{t("sidebar.stockMovers.title")}</p>
      <StockMoverCardsSkeleton className={RAIL_ROW_CLASS} />
    </div>
  );
};

/** Today's biggest moves, for screens without the sidebar that lists them. */
const StockMoversRail = ({
  tokens
}: {
  tokens: readonly TokenizedStockCatalogToken[];
}) => {
  const { t } = useLocale();
  const movers = useStockMovers(tokens);

  if (movers.length === 0) {
    return null;
  }

  return (
    <section aria-label={t("sidebar.stockMovers.title")} className={RAIL_CLASS}>
      <h2 className={RAIL_TITLE_CLASS}>{t("sidebar.stockMovers.title")}</h2>
      <StockMoverCards className={RAIL_ROW_CLASS} tokens={movers} />
    </section>
  );
};

export default StockMoversRail;
