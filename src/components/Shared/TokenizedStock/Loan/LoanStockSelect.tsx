import AssetSelect from "@/components/Shared/TokenizedStock/Trade/AssetSelect";
import { hapticSelection } from "@/helpers/haptics";
import { formatLoanLimit } from "@/helpers/stockLoan/formatLoanLimit";
import type { StockLoanStock } from "@/helpers/stockLoan/market";
import {
  buildStockIconUrl,
  formatStockSymbol
} from "@/helpers/tokenizedStocks";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";

export interface LoanChoice {
  /** Most USDC with this stock put up. */
  limitUsd: number;
  stock: StockLoanStock;
}

/** Which of the reader's stocks to put up, each with what it would bring in. */
const LoanStockSelect = ({
  choices,
  chosen,
  onChoose
}: {
  choices: readonly LoanChoice[];
  /** Lowercase token address. */
  chosen: string | null;
  onChoose: (contractAddress: string) => void;
}) => {
  const { locale, t } = useLocale();

  return (
    <AssetSelect
      ariaLabel={t("stockLoan.collateral")}
      onChange={(contractAddress) => {
        hapticSelection();
        onChoose(contractAddress);
      }}
      options={choices.map(({ limitUsd, stock }) => ({
        icon: buildStockIconUrl(stock.symbol),
        label: formatStockSymbol(stock.symbol),
        selected: stock.contractAddress === chosen,
        subtitle: formatTranslation(t("stockLoan.upTo"), {
          value: `${formatLoanLimit(limitUsd, locale)} USDC`
        }),
        value: stock.contractAddress
      }))}
      optionsClassName="w-60"
    />
  );
};

export default LoanStockSelect;
