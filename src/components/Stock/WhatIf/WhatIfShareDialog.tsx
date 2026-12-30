import { useCallback } from "react";
import ShareImageDialog from "@/components/Shared/ShareImage/ShareImageDialog";
import { formatSignedPercent } from "@/components/Stock/StockChange";
import { formatStockCurrency } from "@/helpers/intl/formatStockCurrency";
import { formatStockAxisLabel } from "@/helpers/intl/formatStockDateTime";
import type { StockPriceLine } from "@/helpers/stockPriceLine";
import {
  formatWhatIfAge,
  formatWhatIfMoney,
  whatIfMultiple
} from "@/helpers/stockWhatIf";
import { buildStockDetailPath } from "@/helpers/tokenizedStocks";
import { stockBrandColor } from "@/helpers/tokenizedStockTrade/brandDonutColors";
import { useLocale } from "@/hooks/useLocale";

interface WhatIfShareDialogProps {
  amount: number;
  line: StockPriceLine;
  name: string;
  onClose: () => void;
  open: boolean;
  /** With the `$`. */
  symbol: string;
}

/** The result as a picture. English, like every stock card shared from Hey. */
const WhatIfShareDialog = ({
  amount,
  line,
  name,
  onClose,
  open,
  symbol
}: WhatIfShareDialogProps) => {
  const { t } = useLocale();
  const bareSymbol = symbol.replace(/^\$/, "");
  const sum = formatStockCurrency(amount, "en", { maximumFractionDigits: 0 });
  const age = formatWhatIfAge(line, "en");
  const multiple = whatIfMultiple(line);
  const value = formatWhatIfMoney(amount * multiple, "en");
  const percent = formatSignedPercent((multiple - 1) * 100, "en", {
    isShort: true
  });
  const render = useCallback(
    () =>
      import("@/helpers/tokenizedStockTrade/whatIfShareCard").then(
        ({ renderWhatIfShareCard }) =>
          renderWhatIfShareCard({
            age,
            amount: sum,
            brandColor: stockBrandColor(bareSymbol, true),
            from: formatStockAxisLabel(line.first.timeMs, "en", "MAX"),
            isUp: multiple >= 1,
            line,
            logoUrl: `/stock-logo/${bareSymbol}.png`,
            name,
            percent,
            symbol,
            value
          })
      ),
    [age, bareSymbol, line, multiple, name, percent, sum, symbol, value]
  );

  return (
    <ShareImageDialog
      aspectClassName="aspect-video"
      fileName={`hey-what-if-${bareSymbol}.png`}
      onClose={onClose}
      open={open}
      postText={`${sum} put into ${name} ${age} is worth ${value} today (${percent}).\nTry it with any stock on Hey: https://hey.xyz${buildStockDetailPath(bareSymbol)}`}
      render={render}
      title={t("stock.whatIf.title")}
    />
  );
};

export default WhatIfShareDialog;
