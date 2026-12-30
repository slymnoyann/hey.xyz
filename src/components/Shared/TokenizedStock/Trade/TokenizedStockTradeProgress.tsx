import type {
  StockTradeStep,
  StockTradeStepKey
} from "@/helpers/tokenizedStockTrade/tradeProgress";
import { useLocale } from "@/hooks/useLocale";
import SheetProgress from "./SheetProgress";

interface TokenizedStockTradeProgressProps {
  /** What the trade does, "Buy $AAPLc": the step itself and its button. */
  actionLabel: string;
  isContinuing?: boolean;
  onContinue?: () => void;
  phase: "approved" | "approving" | "swapping";
  steps: StockTradeStep[];
}

/** The trade's own steps and headings on the shared progress screen. */
const TokenizedStockTradeProgress = ({
  actionLabel,
  phase,
  ...rest
}: TokenizedStockTradeProgressProps) => {
  const { t } = useLocale();
  // The loan's words for the same steps. "Approve", "Swap" and "Confirmed" are
  // the wallet's; a reader who came to buy a share buys it.
  const labels: Record<StockTradeStepKey, string> = {
    approve: t("stockLoan.stepApprove"),
    confirmed: t("stockLoan.stepDone"),
    swap: actionLabel
  };

  return (
    <SheetProgress
      {...rest}
      continueLabel={actionLabel}
      heading={phase === "approving" ? labels.approve : actionLabel}
      isHandoff={phase === "approved"}
      labels={labels}
    />
  );
};

export default TokenizedStockTradeProgress;
