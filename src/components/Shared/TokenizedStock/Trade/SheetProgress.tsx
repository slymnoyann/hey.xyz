import { useEffect, useRef } from "react";
import SheetSteps from "@/components/Shared/MoneySheet/SheetSteps";
import Button from "@/components/Shared/UI/Button";
import { Caption } from "@/components/Shared/UI/Typography";
import cn from "@/helpers/cn";
import { openWalletApp } from "@/helpers/mobileWalletConnect";
import { SHEET_WELL_CLASS } from "@/helpers/surfaceLayers";
import type { SheetStep } from "@/helpers/tokenizedStockTrade/tradeProgress";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";
import useWalletRequestStore from "@/store/non-persisted/wallet/useWalletRequestStore";

interface SheetProgressProps<Key extends string> {
  continueLabel?: string;
  heading: string;
  isContinuing?: boolean;
  /** The next transaction waits for a tap of its own. */
  isHandoff?: boolean;
  labels: Record<Key, string>;
  onContinue?: () => void;
  steps: SheetStep<Key>[];
}

/**
 * The screen a sheet shows while its transactions are being signed and mined,
 * and during the explicit handoff between two of them.
 *
 * Pausing on a handoff with a real button gives mobile and desktop browsers a
 * fresh user gesture for the next wallet redirect, which browsers otherwise
 * silently block after an async confirmation.
 *
 * There is no cancel button: closing the sheet is how a reader backs out, and
 * whoever runs the steps drops what is still waiting when it unmounts.
 */
const SheetProgress = <Key extends string>({
  continueLabel,
  heading,
  isContinuing = false,
  isHandoff = false,
  labels,
  onContinue,
  steps
}: SheetProgressProps<Key>) => {
  const { t } = useLocale();
  const containerRef = useRef<HTMLDivElement>(null);
  const walletRequest = useWalletRequestStore((state) => state.request);
  const walletName = walletRequest?.walletName || t("auth.wallet.walletApp");
  const openUrl = walletRequest?.openUrl ?? null;

  /**
   * The submit button that held focus unmounts with the form, which would drop
   * the user back to the document body without a word. The container takes the
   * focus so the status below is read from the top.
   */
  useEffect(() => {
    containerRef.current?.focus();
  }, []);

  return (
    <div
      className="space-y-4 p-4 outline-none sm:p-5"
      ref={containerRef}
      tabIndex={-1}
    >
      <div className="space-y-1 text-center">
        {/**
         * `<output>` rather than a paragraph with a status role: it carries
         * `role="status"` and its polite live region implicitly, which is what
         * announces the phase change to a screen reader.
         */}
        <output className="block font-semibold text-base text-text-primary">
          {heading}
        </output>
        <Caption>{t("tokenizedStock.trade.confirmInWallet")}</Caption>
      </div>

      <div className={cn(SHEET_WELL_CLASS, "p-3")}>
        <SheetSteps
          label={t("tokenizedStock.trade.progressLabel")}
          labels={labels}
          steps={steps}
        />
      </div>

      {isHandoff && onContinue && continueLabel ? (
        <Button
          className="w-full"
          disabled={isContinuing}
          loading={isContinuing}
          onClick={onContinue}
          size="lg"
        >
          {continueLabel}
        </Button>
      ) : openUrl ? (
        <Button
          className="w-full"
          onClick={() => openWalletApp(openUrl)}
          size="lg"
        >
          {formatTranslation(t("auth.wallet.openApp"), { name: walletName })}
        </Button>
      ) : null}
    </div>
  );
};

export default SheetProgress;
