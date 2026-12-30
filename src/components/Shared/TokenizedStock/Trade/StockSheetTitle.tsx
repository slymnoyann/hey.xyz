import StockLogo from "@/components/Stock/StockLogo";
import { formatStockCurrency } from "@/helpers/intl/formatStockCurrency";
import { formatStockSymbol } from "@/helpers/tokenizedStocks";
import { spokenCompanyName } from "@/helpers/tokenizedStockTrade/portfolioShare";
import { useLocale } from "@/hooks/useLocale";

/** Whose stock a sheet is about, and what it costs: its logo, name and price. */
const StockSheetTitle = ({
  iconUrl,
  name,
  priceUsd,
  symbol
}: {
  iconUrl?: string | null;
  name: string;
  priceUsd: number | null;
  symbol: string;
}) => {
  const { locale } = useLocale();

  return (
    <span className="flex max-w-68 items-end gap-3">
      <StockLogo
        className="size-9 rounded-well ring-1 ring-border-subtle"
        iconUrl={iconUrl ?? null}
        isEager
        name={name}
        pixels={36}
      />
      <span className="min-w-0">
        <span className="block truncate font-bold text-base">
          {spokenCompanyName(name)}
        </span>
        <span className="block truncate font-medium text-text-secondary text-xs tabular-nums tracking-normal">
          {formatStockSymbol(symbol)}
          {priceUsd === null
            ? null
            : ` · ${formatStockCurrency(priceUsd, locale, { maximumFractionDigits: 2, minimumFractionDigits: 2 })}`}
        </span>
      </span>
    </span>
  );
};

export default StockSheetTitle;
