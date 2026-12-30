import LoanSafety from "@/components/Shared/TokenizedStock/Loan/LoanSafety";
import Button from "@/components/Shared/UI/Button";
import { hapticSelection } from "@/helpers/haptics";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { askToSafe, CENTS_BELOW_USDC } from "@/helpers/stockLoan/loanMath";
import type { StockLoanMarket } from "@/helpers/stockLoan/market";
import {
  type loanCollateralOf,
  loanPowerUsd,
  type StockLoanPosition
} from "@/helpers/stockLoan/position";
import { findLoanRescue } from "@/helpers/stockLoan/rescue";
import { formatStockSymbol } from "@/helpers/tokenizedStocks";
import { useLocale } from "@/hooks/useLocale";
import type { StockHoldingRow } from "@/hooks/useStockHoldings";
import type { StockLoanView } from "@/hooks/useStockLoan";
import { formatTranslation } from "@/i18n/formatTranslation";
import { useStockLoanModalStore } from "@/store/non-persisted/modal/useStockLoanModalStore";

/** The loan spelled out with the two ways out, once it gets close. */
const LoanAtRisk = ({
  collateral,
  holdings,
  market,
  position,
  view
}: {
  collateral: ReturnType<typeof loanCollateralOf>;
  holdings: readonly StockHoldingRow[];
  market: StockLoanMarket;
  position: StockLoanPosition;
  view: StockLoanView;
}) => {
  const { locale, t } = useLocale();
  const { openLoan } = useStockLoanModalStore();
  const power = loanPowerUsd(position);
  const pay = askToSafe(power, view.debtUsd);
  const payDigits = view.debtUsd < CENTS_BELOW_USDC ? 2 : 0;
  const payLabel = formatLocaleNumber(
    pay,
    { maximumFractionDigits: payDigits, minimumFractionDigits: payDigits },
    locale
  );
  const rescue = findLoanRescue(holdings, market, power, view.debtUsd);
  const shares = (value: number) =>
    formatLocaleNumber(value, { maximumFractionDigits: 4 }, locale);

  const act = (options: Parameters<typeof openLoan>[0]) => {
    hapticSelection();
    openLoan(options);
  };

  return (
    <div className="space-y-2.5">
      <LoanSafety
        className="dark:bg-surface-inset"
        collateral={collateral.map((item) => ({
          ...item,
          symbol: formatStockSymbol(
            market.stocks[item.contractAddress]?.symbol ?? ""
          )
        }))}
        health={position.health}
      >
        {rescue
          ? formatTranslation(t("stockLoan.safetyFixAdd"), {
              amount: shares(rescue.amount),
              symbol: rescue.symbol,
              usdc: payLabel
            })
          : formatTranslation(t("stockLoan.safetyFixPay"), {
              usdc: payLabel
            })}
      </LoanSafety>
      <div className="flex gap-2">
        <Button
          className="min-w-0 flex-1"
          onClick={() => act({ presetAmount: String(pay), tab: "repay" })}
        >
          {formatTranslation(t("stockLoan.payAmount"), { amount: payLabel })}
        </Button>
        {rescue ? (
          <Button
            className="min-w-0 flex-1"
            onClick={() =>
              act({
                contractAddress: rescue.contractAddress,
                presetAmount: String(rescue.amount),
                tab: "collateral"
              })
            }
            outline
          >
            {formatTranslation(t("stockLoan.addAmount"), {
              amount: shares(rescue.amount),
              symbol: rescue.symbol
            })}
          </Button>
        ) : null}
      </div>
    </div>
  );
};

export default LoanAtRisk;
