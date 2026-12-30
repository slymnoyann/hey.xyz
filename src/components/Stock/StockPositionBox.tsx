import { LockClosedIcon } from "@heroicons/react/24/outline";
import StockLoanBox from "@/components/Stock/Loan/StockLoanBox";
import StockAmountsToggle from "@/components/Stock/StockAmountsToggle";
import { StockPositionPnlLine } from "@/components/Stock/StockPnl";
import cn from "@/helpers/cn";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { formatStockCurrency } from "@/helpers/intl/formatStockCurrency";
import { stockUnitsToNumber } from "@/helpers/stockLoan/position";
import { SURFACE_INSET_CLASS } from "@/helpers/surfaceLayers";
import type { TokenizedStockCatalogToken } from "@/helpers/tokenizedStocks";
import {
  stockHoldingShareCount,
  stockHoldingValueUsd
} from "@/helpers/tokenizedStockTrade/holdings";
import { useLocale } from "@/hooks/useLocale";
import useStockPosition from "@/hooks/useStockPosition";
import { formatTranslation } from "@/i18n/formatTranslation";
import { useAccountStore } from "@/store/persisted/useAccountStore";

/**
 * Amount and value of the reader's holding, shown next to Buy/Sell, with what
 * can be done with it other than selling right below.
 */
const StockPositionBox = ({ token }: { token: TokenizedStockCatalogToken }) => {
  const { locale, t } = useLocale();
  const { currentAccount } = useAccountStore();
  const position = useStockPosition(currentAccount?.owner, token);

  if (!position || position.balance <= 0n) {
    return null;
  }

  const shares = (balance: bigint) =>
    formatTranslation(t("stock.browse.amount"), {
      amount: formatLocaleNumber(
        stockHoldingShareCount(
          { balance, decimals: position.decimals },
          token.multiplier
        ),
        { maximumFractionDigits: 4 },
        locale
      )
    });
  const valueUsd = stockHoldingValueUsd(position, token.price);

  return (
    <div
      className={cn(
        "mt-4 overflow-hidden rounded-panel border border-border-subtle text-sm",
        SURFACE_INSET_CLASS
      )}
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <span className="shrink-0 text-text-secondary">
          <span className="flex items-center gap-0.5">
            {t("stock.browse.positionTitle")}
            <StockAmountsToggle />
          </span>
          {position.collateral > 0n ? (
            <span className="mt-0.5 flex items-center gap-1 whitespace-nowrap text-xs">
              <LockClosedIcon aria-hidden className="size-icon-2xs shrink-0" />
              <span className="stock-amount">
                {formatTranslation(t("stockLoan.collateralNote"), {
                  amount: shares(position.collateral)
                })}
              </span>
            </span>
          ) : null}
        </span>
        <span className="min-w-0 space-y-0.5 text-right tabular-nums">
          <span className="block">
            <span className="stock-amount font-semibold text-text-primary">
              {valueUsd === null
                ? "—"
                : formatStockCurrency(valueUsd, locale, {
                    maximumFractionDigits: 2,
                    minimumFractionDigits: 2
                  })}
            </span>
            <span className="stock-amount ml-2 text-text-secondary text-xs">
              {shares(position.balance)}
            </span>
          </span>
          <StockPositionPnlLine holding={{ ...position, price: token.price }} />
        </span>
      </div>
      <StockLoanBox
        contractAddress={token.contractAddress}
        walletAmount={stockUnitsToNumber(
          position.balance - position.collateral
        )}
      />
    </div>
  );
};

export default StockPositionBox;
