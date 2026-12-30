import { memo, type ReactNode, useMemo } from "react";
import { Link } from "react-router";
import Skeleton from "@/components/Shared/Skeleton";
import { StockChangeLabel } from "@/components/Stock/StockChange";
import StockLogo from "@/components/Stock/StockLogo";
import useStockMorph from "@/components/Stock/useStockMorph";
import cn from "@/helpers/cn";
import {
  SIDEBAR_CARD_HEADER_LINK_CLASS,
  SIDEBAR_CARD_TITLE_CLASS
} from "@/helpers/designSystem";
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
import { useTokenizedStockCatalog } from "@/hooks/useTokenizedStock";

const MOVERS_COUNT = 5;
const ROW_CLASS = "flex h-12 items-center gap-2.5 px-2.5";

const Frame = ({
  action,
  children,
  isBusy = false
}: {
  action: ReactNode;
  children: ReactNode;
  isBusy?: boolean;
}) => {
  const { t } = useLocale();

  return (
    <section
      aria-busy={isBusy || undefined}
      aria-label={t("sidebar.stockMovers.title")}
      className={cn(SURFACE_CARD_CLASS, "overflow-hidden pt-3 pb-1.5")}
    >
      <div className="flex items-start justify-between gap-3 px-4 pb-1.5">
        <h2 className={SIDEBAR_CARD_TITLE_CLASS}>
          {t("sidebar.stockMovers.title")}
        </h2>
        {action}
      </div>
      <ul className="m-0 flex list-none flex-col px-1.5">{children}</ul>
    </section>
  );
};

const Mover = ({ token }: { token: TokenizedStockCatalogToken }) => {
  const { locale } = useLocale();
  const { logoStyle, onPointerDown, onPointerEnter, onPointerLeave, open } =
    useStockMorph(token.symbol, `mover-${token.symbol}`);

  return (
    <li>
      <Link
        className={cn(
          ROW_CLASS,
          "rounded-control transition-[background-color,transform] duration-150 ease-standard hover:bg-surface-hover active:scale-[0.985] motion-reduce:active:scale-100",
          FOCUS_RING_CLASS
        )}
        onClick={(event) => {
          hapticSelection();
          open(event);
        }}
        onPointerDown={onPointerDown}
        onPointerEnter={onPointerEnter}
        onPointerLeave={onPointerLeave}
        to={buildStockDetailPath(token.symbol)}
      >
        <StockLogo
          className="size-8 rounded-icon ring-1 ring-border-subtle"
          iconUrl={token.iconUrl}
          name={token.name}
          pixels={32}
          style={logoStyle}
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold text-sm text-text-primary">
            {spokenCompanyName(token.name)}
          </span>
          <span className="block truncate text-text-secondary text-xs">
            {token.ticker}
          </span>
        </span>
        <span className="flex shrink-0 flex-col items-end gap-0.5">
          {token.price === null ? null : (
            <span className="font-semibold text-sm text-text-primary tabular-nums">
              {formatStockCurrency(token.price, locale)}
            </span>
          )}
          <span className="flex h-4 items-center text-xs leading-none">
            <StockChangeLabel pill value={token.change24h ?? null} />
          </span>
        </span>
      </Link>
    </li>
  );
};

/**
 * The stocks moving most today, beside a stock page. Reads the catalog the
 * page already loaded, so it costs no request of its own.
 */
const SidebarStockMoversCard = ({
  currentSymbol
}: {
  currentSymbol?: string;
}) => {
  const { t } = useLocale();
  const { data: catalog, isPending } = useTokenizedStockCatalog();
  const movers = useMemo(
    () => pickStockMovers(catalog?.tokens ?? [], MOVERS_COUNT, currentSymbol),
    [catalog, currentSymbol]
  );

  if (isPending && !catalog) {
    return (
      <Frame action={<Skeleton className="h-4 w-16 rounded" />} isBusy>
        {Array.from({ length: MOVERS_COUNT }, (_, index) => (
          <li className={ROW_CLASS} key={`stock-mover-skeleton-${index}`}>
            <Skeleton className="size-8 shrink-0 rounded-icon" />
            <span className="min-w-0 flex-1 space-y-1.5">
              <Skeleton className="h-3.5 w-20 rounded" />
              <Skeleton className="h-3 w-10 rounded" />
            </span>
            <span className="flex shrink-0 flex-col items-end gap-1.5">
              <Skeleton className="h-3.5 w-14 rounded" />
              <Skeleton className="h-3.5 w-12 rounded-full" />
            </span>
          </li>
        ))}
      </Frame>
    );
  }

  if (movers.length === 0) {
    return null;
  }

  return (
    <Frame
      action={
        <Link
          className={SIDEBAR_CARD_HEADER_LINK_CLASS}
          onClick={hapticSelection}
          to="/stock"
        >
          {t("sidebar.stockMovers.seeAll")}
        </Link>
      }
    >
      {movers.map((token) => (
        <Mover key={token.contractAddress} token={token} />
      ))}
    </Frame>
  );
};

export default memo(SidebarStockMoversCard);
