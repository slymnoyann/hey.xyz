import { useEffect, useState } from "react";
import LoanActions from "@/components/Stock/Loan/LoanActions";
import LoanHowItWorks from "@/components/Stock/Loan/LoanHowItWorks";
import {
  LoanActionsSkeleton,
  LoanHowLineSkeleton,
  LoanShareSkeleton
} from "@/components/Stock/Loan/LoanSkeletons";
import { LOAN_LIGHT } from "@/components/Stock/Loan/loanSigns";
import { LoanBoxHeading } from "@/components/Stock/Loan/StockLoanBox";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { scheduleIdle } from "@/helpers/scheduleIdle";
import { AAVE_STOCKS_RESERVE_TOKENS } from "@/helpers/stockLoan/market";
import { isLoanOffered, loanShareOf } from "@/helpers/stockLoan/offers";
import { recallStockLoanTerms } from "@/helpers/stockWalletMemory";
import type { TokenizedStockCatalogToken } from "@/helpers/tokenizedStocks";
import { useLocale } from "@/hooks/useLocale";
import {
  useShownStockLoanPosition,
  useStockLoanMarket
} from "@/hooks/useStockLoan";
import useStockPosition from "@/hooks/useStockPosition";
import { formatTranslation } from "@/i18n/formatTranslation";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import "@/components/Stock/stock.css";

const BOX_CLASS =
  "stock-loan-tint mt-4 rounded-panel border border-border-subtle px-3 pt-3";

/**
 * That a stock can bring in USDC without being sold, for whoever does not hold
 * it yet, with the same three buttons its holders have under their position. The
 * sheet behind them says what to buy first.
 */
const StockLoanNote = ({ token }: { token: TokenizedStockCatalogToken }) => {
  const { locale, t } = useLocale();
  const { currentAccount } = useAccountStore();
  const owner = currentAccount?.owner;
  const holding = useStockPosition(owner, token);
  const { data: loan, isLoading: isLoanLoading } =
    useShownStockLoanPosition(owner);
  const key = token.contractAddress.toLowerCase();
  const isListed = AAVE_STOCKS_RESERVE_TOKENS.includes(key);
  const isHeld = Boolean(holding && holding.balance > 0n);
  // The price and the chart come first.
  const [isAwake, setIsAwake] = useState(false);
  useEffect(() => {
    if (isListed && !isHeld) {
      return scheduleIdle(() => setIsAwake(true), { delayMs: 300 });
    }
  }, [isHeld, isListed]);
  const { data: market, isPending: isMarketPending } =
    useStockLoanMarket(isAwake);

  if (!isListed || isHeld) {
    return null;
  }

  const title = t("stockLoan.noteTitle");

  // Whose stock it is decides what stands here, so nothing is said before that.
  if (isMarketPending || isLoanLoading || holding === undefined) {
    const { canBorrow, isKnown } = recallStockLoanTerms();

    return canBorrow || !isKnown ? (
      <div aria-busy="true" className={BOX_CLASS} style={LOAN_LIGHT}>
        <LoanBoxHeading title={title}>
          <LoanShareSkeleton />
        </LoanBoxHeading>
        <LoanActionsSkeleton className="mt-2.5" isHolder={false} />
        <LoanHowLineSkeleton />
      </div>
    ) : null;
  }

  const stock = market?.stocks[key];

  if (!isLoanOffered(market) || !stock?.isSuppliable) {
    return null;
  }

  return (
    <div className={BOX_CLASS} style={LOAN_LIGHT}>
      <LoanBoxHeading title={title}>
        <span className="text-pretty text-text-secondary text-xs">
          {formatTranslation(t("stockLoan.noteBody"), {
            percent: formatLocaleNumber(
              Math.floor(loanShareOf(stock) * 100) / 100,
              { maximumFractionDigits: 0, style: "percent" },
              locale
            )
          })}
        </span>
      </LoanBoxHeading>
      <LoanActions
        className="mt-2.5"
        contractAddress={token.contractAddress}
        isPending={false}
        market={market}
        position={loan}
      />
      <LoanHowItWorks className="px-1" market={market}>
        <span className="font-semibold text-text-primary">
          {t("stock.browse.howItWorks")}
        </span>
      </LoanHowItWorks>
    </div>
  );
};

export default StockLoanNote;
