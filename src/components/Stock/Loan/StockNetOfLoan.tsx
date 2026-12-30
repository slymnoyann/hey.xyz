import { formatStockCurrency } from "@/helpers/intl/formatStockCurrency";
import { useLocale } from "@/hooks/useLocale";
import { useShownStockLoanPosition, viewStockLoan } from "@/hooks/useStockLoan";
import { useAccountStore } from "@/store/persisted/useAccountStore";

/** "After your loan $5,727.52", under the portfolio's total. */
const StockNetOfLoan = ({ totalUsd }: { totalUsd: number }) => {
  const { locale, t } = useLocale();
  const { currentAccount } = useAccountStore();
  const { data: position } = useShownStockLoanPosition(currentAccount?.owner);
  const view = viewStockLoan(position);

  if (!view) {
    return null;
  }

  const [before, after] = t("stockLoan.netValue").split("{value}");

  return (
    <p className="mt-1 text-text-secondary text-xs">
      {before}
      <span className="stock-amount font-semibold text-text-primary tabular-nums">
        {formatStockCurrency(totalUsd - view.debtUsd, locale, {
          maximumFractionDigits: 2,
          minimumFractionDigits: 2
        })}
      </span>
      {after}
    </p>
  );
};

export default StockNetOfLoan;
