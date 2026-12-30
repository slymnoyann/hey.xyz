import { memo } from "react";
import TopUpButton from "@/components/Shared/Account/TopUp/Button";
import { NATIVE_TOKEN_SYMBOL } from "@/data/constants";
import cn from "@/helpers/cn";
import { formatBalanceNumber } from "@/helpers/formatCompactNumber";
import {
  formatNativeTokenAmountLabel,
  parseNativeTokenAmountFromWei
} from "@/helpers/formatNativeTokenAmountLabel";
import { useLocale } from "@/hooks/useLocale";
import { computeLensAccountFullTopUpAmount } from "@/hooks/useOpenLensAccountTopUp";

interface PremiumLensAccountBalanceAlertProps {
  className?: string;
  nativeBalance: number;
  requiredAmountWei: bigint;
}

const PremiumLensAccountBalanceAlert = ({
  className,
  nativeBalance,
  requiredAmountWei
}: PremiumLensAccountBalanceAlertProps) => {
  const { t } = useLocale();
  const requiredAmount = parseNativeTokenAmountFromWei(requiredAmountWei);

  if (nativeBalance >= requiredAmount) {
    return null;
  }

  const balanceLabel = formatBalanceNumber(nativeBalance);
  const requiredLabel = formatNativeTokenAmountLabel(requiredAmountWei);
  const amountToTopUp = computeLensAccountFullTopUpAmount(requiredAmount);

  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-control border border-warning-400/80 bg-warning-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between dark:border-warning-500/30 dark:bg-warning-500/10",
        className
      )}
      role="alert"
    >
      <div className="space-y-1 text-sm">
        <p className="font-medium text-warning-text">
          {t("premium.insufficientLensAccountBalance")}
        </p>
        <p className="text-warning-text/90/80">
          {t("premium.lensAccountBalanceDetails")
            .replaceAll("{balance}", balanceLabel)
            .replaceAll("{required}", requiredLabel)
            .replaceAll("{symbol}", NATIVE_TOKEN_SYMBOL)}
        </p>
      </div>
      <TopUpButton
        amountToTopUp={amountToTopUp}
        className="min-h-11 w-full shrink-0 sm:w-auto"
        label={t("premium.topUpLensAccount")}
        requiredLensBalance={requiredAmount}
      />
    </div>
  );
};

export default memo(PremiumLensAccountBalanceAlert);
