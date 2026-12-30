import { useLocation, useNavigate } from "react-router";
import { SheetDisclaimer } from "@/components/Shared/TokenizedStock/Trade/TradeSheetParts";
import Button from "@/components/Shared/UI/Button";
import StockLogo from "@/components/Stock/StockLogo";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import type {
  StockLoanMarket,
  StockLoanStock
} from "@/helpers/stockLoan/market";
import { bestLoanShare, loanShareOf } from "@/helpers/stockLoan/offers";
import {
  buildStockDetailPath,
  buildStockIconUrl,
  formatStockSymbol
} from "@/helpers/tokenizedStocks";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";
import { useStockBuyStore } from "@/store/non-persisted/modal/useStockBuyStore";

interface LoanNeedsStockProps {
  /** Some of it is there, but too little to borrow a cent against. */
  hasSome: boolean;
  market: StockLoanMarket;
  onClose: () => void;
  onUse: (contractAddress: string) => void;
  /** Another stock in the wallet that would do. */
  other: StockLoanStock | null;
  /** The one the reader came from; null asks which. */
  stock: StockLoanStock | null;
}

/**
 * The first step for whoever has nothing to put up yet: which stock to get, and
 * the way to buying it. After the purchase the trade's receipt leads back here.
 */
const LoanNeedsStock = ({
  hasSome,
  market,
  onClose,
  onUse,
  other,
  stock
}: LoanNeedsStockProps) => {
  const { locale, t } = useLocale();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { askToBuy } = useStockBuyStore();
  const symbol = stock ? formatStockSymbol(stock.symbol) : "";

  const buy = (next: StockLoanStock) => {
    hapticSelection();
    onClose();
    askToBuy(next.contractAddress);

    // Its own page is the one that opens the sheet; a stock's page asks only
    // about itself, so there it is open already.
    if (!stock || !pathname.startsWith("/stock/")) {
      navigate(buildStockDetailPath(next.symbol));
    }
  };

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <div className="flex flex-col items-center text-center">
        {stock ? (
          <StockLogo
            className="mb-3 size-14 rounded-control ring-1 ring-border-subtle"
            iconUrl={buildStockIconUrl(stock.symbol)}
            isEager
            name={symbol.replace(/^\$/, "")}
            pixels={56}
          />
        ) : null}
        <p className="text-balance font-bold text-lg text-text-primary tracking-tight">
          {stock
            ? formatTranslation(
                t(hasSome ? "stockLoan.needMore" : "stockLoan.needStock"),
                { symbol }
              )
            : t("stockLoan.needOne")}
        </p>
        <p className="mt-1.5 max-w-xs text-pretty text-sm text-text-secondary">
          {formatTranslation(t("stockLoan.needBody"), {
            percent: formatLocaleNumber(
              Math.floor(
                (stock ? loanShareOf(stock) : bestLoanShare(market)) * 100
              ) / 100,
              { maximumFractionDigits: 0, style: "percent" },
              locale
            )
          })}
        </p>
      </div>
      {stock ? (
        <div className="space-y-2">
          <Button className="w-full" onClick={() => buy(stock)} size="lg">
            {formatTranslation(t("tokenizedStock.buy"), { symbol })}
          </Button>
          {other ? (
            <Button
              className="w-full"
              onClick={() => {
                hapticSelection();
                onUse(other.contractAddress);
              }}
              outline
              size="lg"
            >
              {formatTranslation(t("stockLoan.useOther"), {
                symbol: formatStockSymbol(other.symbol)
              })}
            </Button>
          ) : null}
        </div>
      ) : (
        <ul className="m-0 grid list-none grid-cols-5 gap-x-1 gap-y-2 p-0">
          {Object.values(market.stocks)
            .filter((item) => item.isSuppliable)
            .toSorted((left, right) => left.reserveId - right.reserveId)
            .map((item) => {
              const name = formatStockSymbol(item.symbol);

              return (
                <li key={item.contractAddress}>
                  <button
                    aria-label={formatTranslation(t("tokenizedStock.buy"), {
                      symbol: name
                    })}
                    className={cn(
                      "flex w-full flex-col items-center gap-1.5 rounded-control py-2 transition-[background-color,transform] duration-150 ease-standard hover:bg-surface-hover active:scale-95 motion-reduce:active:scale-100",
                      FOCUS_RING_CLASS
                    )}
                    onClick={() => buy(item)}
                    type="button"
                  >
                    <StockLogo
                      className="size-11 rounded-control ring-1 ring-border-subtle"
                      iconUrl={buildStockIconUrl(item.symbol)}
                      isEager
                      name={name.replace(/^\$/, "")}
                      pixels={44}
                    />
                    <span className="max-w-full truncate font-semibold text-text-secondary text-xs">
                      {name}
                    </span>
                  </button>
                </li>
              );
            })}
        </ul>
      )}
      <SheetDisclaimer lead={t("stockLoan.powered")} />
    </div>
  );
};

export default LoanNeedsStock;
