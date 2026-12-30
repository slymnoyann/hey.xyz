import { type ReactNode, useMemo } from "react";
import { Link } from "react-router";
import LoanSafety from "@/components/Shared/TokenizedStock/Loan/LoanSafety";
import EarnRow from "@/components/Stock/Loan/EarnRow";
import LoanActions from "@/components/Stock/Loan/LoanActions";
import LoanAtRisk from "@/components/Stock/Loan/LoanAtRisk";
import LoanHowItWorks from "@/components/Stock/Loan/LoanHowItWorks";
import {
  EarnRowSkeleton,
  LoanCardSkeleton,
  LoanHowSkeleton,
  LoanSafetySkeleton
} from "@/components/Stock/Loan/LoanSkeletons";
import { LOAN_LIGHT } from "@/components/Stock/Loan/loanSigns";
import StockLogo from "@/components/Stock/StockLogo";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { formatLoanLimit } from "@/helpers/stockLoan/formatLoanLimit";
import {
  AAVE_STOCKS_RESERVE_TOKENS,
  type StockLoanMarket
} from "@/helpers/stockLoan/market";
import {
  bestLoanShare,
  isLoanOffered,
  MIN_LOAN_USDC,
  type StockLoanOffers,
  stockLoanOffers
} from "@/helpers/stockLoan/offers";
import {
  loanCollateralOf,
  type StockLoanPosition
} from "@/helpers/stockLoan/position";
import { recallStockLoanTerms } from "@/helpers/stockWalletMemory";
import { SURFACE_CARD_CLASS } from "@/helpers/surfaceLayers";
import {
  buildStockDetailPath,
  formatStockSymbol
} from "@/helpers/tokenizedStocks";
import { useLocale } from "@/hooks/useLocale";
import type { StockHoldingRow } from "@/hooks/useStockHoldings";
import {
  type StockLoanView,
  useShownStockLoanPosition,
  viewStockLoan
} from "@/hooks/useStockLoan";
import { formatTranslation } from "@/i18n/formatTranslation";
import "@/components/Stock/stock.css";

const TITLE_ID = "stock-loan-title";

/** Stocks named beside the figure; the rest are counted. */
const SHOWN_PARTS = 4;

const CardShell = ({
  children,
  footer
}: {
  children: ReactNode;
  footer: ReactNode;
}) => (
  <section
    aria-labelledby={TITLE_ID}
    className={cn(
      SURFACE_CARD_CLASS,
      "@container relative isolate overflow-hidden"
    )}
    style={LOAN_LIGHT}
  >
    <span
      aria-hidden
      className="stock-glow pointer-events-none absolute inset-0 -z-10 opacity-30"
    />
    <div className="px-4 pt-4 pb-1 sm:px-5 sm:pt-5">{children}</div>
    {footer}
  </section>
);

const CardTitle = ({ children }: { children: ReactNode }) => (
  <h2
    className="text-balance font-bold text-2xl text-text-primary tracking-tight"
    id={TITLE_ID}
  >
    {children}
  </h2>
);

const How = ({ market }: { market: StockLoanMarket }) => {
  const { t } = useLocale();

  return (
    <div className="mt-3 border-border-subtle border-t pt-1">
      <LoanHowItWorks market={market}>
        <span className="font-semibold text-text-primary">
          {t("stock.browse.howItWorks")}
        </span>
      </LoanHowItWorks>
    </div>
  );
};

/** What the reader's own stocks could bring in, and the way to it. */
const Offer = ({
  market,
  offered: { offers, parts, totalUsd },
  position
}: {
  market: StockLoanMarket;
  offered: StockLoanOffers<StockHoldingRow>;
  position: StockLoanPosition | undefined;
}) => {
  const { locale, t } = useLocale();

  return (
    <>
      <CardTitle>{t("stockLoan.offer")}</CardTitle>
      <p className="mt-2 text-sm text-text-secondary">
        {t("stockLoan.cardFigure")}
      </p>
      <p className="stock-amount mt-0.5 font-bold text-4xl text-text-primary tabular-nums tracking-tight">
        {formatLoanLimit(totalUsd, locale)}{" "}
        <span className="font-semibold text-lg">USDC</span>
      </p>
      {parts.length > 1 ? (
        <ul className="m-0 mt-2.5 flex list-none flex-wrap items-center gap-x-3 gap-y-1.5 p-0 text-xs">
          {parts.slice(0, SHOWN_PARTS).map(({ holding: { token }, usd }) => (
            <li
              className="inline-flex items-center gap-1.5"
              key={token.contractAddress}
            >
              <StockLogo
                className="size-6 rounded-icon ring-1 ring-border-subtle"
                iconUrl={token.iconUrl}
                name={token.name}
                pixels={24}
              />
              <span className="sr-only">{formatStockSymbol(token.symbol)}</span>
              <span className="stock-amount font-semibold text-text-secondary tabular-nums">
                {formatLoanLimit(usd, locale)}
              </span>
            </li>
          ))}
          {parts.length > SHOWN_PARTS ? (
            <li className="font-semibold text-text-secondary tabular-nums">
              {`+${formatLocaleNumber(parts.length - SHOWN_PARTS, {}, locale)}`}
            </li>
          ) : null}
        </ul>
      ) : null}
      <LoanActions
        canPutUp={offers.length > 0}
        className="mt-4"
        isPending={false}
        market={market}
        position={position}
      />
      <How market={market} />
    </>
  );
};

/**
 * For whoever holds none of these stocks: what it is, which ones they are, and
 * the same three buttons. The sheet behind them starts with buying one.
 */
const Invite = ({
  holdings,
  market,
  position
}: {
  holdings: readonly StockHoldingRow[];
  market: StockLoanMarket;
  position: StockLoanPosition | undefined;
}) => {
  const { locale, t } = useLocale();
  const reserveOf = ({ token }: StockHoldingRow): number | undefined =>
    market.stocks[token.contractAddress.toLowerCase()]?.reserveId;
  // In the order the market took them in, which starts with the best known.
  const stocks = holdings
    .filter((row) => reserveOf(row) !== undefined)
    .toSorted(
      (left, right) => (reserveOf(left) ?? 0) - (reserveOf(right) ?? 0)
    );

  return (
    <>
      <CardTitle>{t("stockLoan.offer")}</CardTitle>
      <p className="mt-1.5 max-w-prose text-pretty text-sm text-text-secondary">
        {formatTranslation(t("stockLoan.cardInvite"), {
          percent: formatLocaleNumber(
            Math.floor(bestLoanShare(market) * 100) / 100,
            { maximumFractionDigits: 0, style: "percent" },
            locale
          )
        })}
      </p>
      {stocks.length > 0 ? (
        <ul className="no-scrollbar scroll-fade-x -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 py-0.5 sm:-mx-5 sm:px-5">
          {stocks.map(({ token: { iconUrl, name, symbol } }) => (
            <li className="shrink-0" key={symbol}>
              <Link
                aria-label={name}
                className={cn(
                  "block rounded-control transition-transform duration-150 ease-standard active:scale-95 motion-reduce:active:scale-100",
                  FOCUS_RING_CLASS
                )}
                onClick={hapticSelection}
                title={name}
                to={buildStockDetailPath(symbol)}
              >
                <StockLogo
                  className="size-11 rounded-control ring-1 ring-border-subtle"
                  iconUrl={iconUrl}
                  name={name}
                  pixels={44}
                />
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      <LoanActions
        className="mt-4"
        isPending={false}
        market={market}
        position={position}
      />
      <How market={market} />
    </>
  );
};

/** The loan itself: how much, how safe, and the three things to do with it. */
const OpenLoan = ({
  canPutUp,
  holdings,
  isMarketPending,
  market,
  position,
  view
}: {
  canPutUp: boolean;
  holdings: readonly StockHoldingRow[];
  isMarketPending: boolean;
  market: StockLoanMarket | undefined;
  position: StockLoanPosition;
  view: StockLoanView;
}) => {
  const { locale, t } = useLocale();
  const collateral = loanCollateralOf(position, market);
  const isAtRisk = view.state === "risk";

  return (
    <>
      <h2 className="font-semibold text-sm text-text-secondary" id={TITLE_ID}>
        {t("stockLoan.loan")}
      </h2>
      <p className="stock-amount mt-0.5 font-bold text-4xl text-text-primary tabular-nums tracking-tight">
        {formatLocaleNumber(
          view.debtUsd,
          { maximumFractionDigits: 2, minimumFractionDigits: 2 },
          locale
        )}{" "}
        <span className="font-semibold text-lg">USDC</span>
      </p>
      <div className="mt-3.5 space-y-3">
        {market && collateral.length > 0 ? (
          isAtRisk ? (
            <LoanAtRisk
              collateral={collateral}
              holdings={holdings}
              market={market}
              position={position}
              view={view}
            />
          ) : (
            <LoanSafety
              className="bg-surface-raised/70 ring-1 ring-border-subtle dark:bg-surface-inset"
              collateral={collateral.map((item) => ({
                ...item,
                symbol: formatStockSymbol(
                  market.stocks[item.contractAddress]?.symbol ?? ""
                )
              }))}
              health={position.health}
            />
          )
        ) : isMarketPending ? (
          <LoanSafetySkeleton />
        ) : null}
        {isAtRisk && market && collateral.length > 0 ? null : (
          <LoanActions
            canPutUp={canPutUp}
            isPending={isMarketPending}
            market={market}
            position={position}
          />
        )}
      </div>
      {market ? (
        <How market={market} />
      ) : isMarketPending ? (
        <LoanHowSkeleton />
      ) : (
        <div className="h-3" />
      )}
    </>
  );
};

interface StockLoanCardProps {
  /** Every stock of the page, held or not. */
  holdings: readonly StockHoldingRow[];
  /** The page shows a portfolio, or will in a moment. */
  isHolder: boolean;
  /** The terms are on their way. */
  isMarketPending: boolean;
  /** The wallet's balances are still being read. */
  isPending: boolean;
  market: StockLoanMarket | undefined;
  owner: string | null | undefined;
}

/**
 * USDC against the reader's stocks without selling them: what they could get and
 * the three steps to it, the loan once there is one, and interest on USDC.
 */
const StockLoanCard = ({
  holdings,
  isHolder,
  isMarketPending,
  isPending,
  market,
  owner
}: StockLoanCardProps) => {
  const { data: position } = useShownStockLoanPosition(owner);
  const view = viewStockLoan(position);
  const offered = useMemo(
    () => stockLoanOffers(holdings, market, position),
    [holdings, market, position]
  );

  // Told apart by the last visit: where nothing is offered, nothing waits.
  const { canBorrow, canLend, isKnown } = recallStockLoanTerms();

  if (!view && (isPending || isMarketPending)) {
    // Until the balances are here, whoever held stocks last time has a few.
    const listed = isPending
      ? isHolder
        ? 2
        : 0
      : holdings.filter(
          ({ balance, token }) =>
            balance > 0n &&
            AAVE_STOCKS_RESERVE_TOKENS.includes(
              token.contractAddress.toLowerCase()
            )
        ).length;

    return canBorrow || !isKnown ? <LoanCardSkeleton listed={listed} /> : null;
  }

  const canOffer = isLoanOffered(market);
  const hasMain = view !== null || canOffer;
  const earn =
    isMarketPending && (canLend || !isKnown) ? (
      <EarnRowSkeleton />
    ) : (
      <EarnRow isFirst={!hasMain} market={market} position={position} />
    );

  if (!hasMain) {
    return (
      <div className={cn(SURFACE_CARD_CLASS, "overflow-hidden empty:hidden")}>
        {earn}
      </div>
    );
  }

  return (
    <CardShell footer={earn}>
      {view && position ? (
        <OpenLoan
          canPutUp={offered.offers.length > 0}
          holdings={holdings}
          isMarketPending={isMarketPending}
          market={market}
          position={position}
          view={view}
        />
      ) : canOffer ? (
        offered.totalUsd >= MIN_LOAN_USDC ? (
          <Offer market={market} offered={offered} position={position} />
        ) : (
          <Invite holdings={holdings} market={market} position={position} />
        )
      ) : null}
    </CardShell>
  );
};

export default StockLoanCard;
