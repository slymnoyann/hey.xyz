import { useEffect } from "react";
import { toast } from "sonner";
import type { Hex } from "viem";
import { useWithdrawReceipt } from "@/components/Wallet/useWithdrawReceipt";
import { NATIVE_TOKEN_SYMBOL } from "@/data/constants";
import { hapticSuccess } from "@/helpers/haptics";
import { useLocale } from "@/hooks/useLocale";

interface WithdrawWatchProps {
  hash: Hex;
  onSettled: (isPaid: boolean) => void;
}

/** Waits for the payment, whether or not its sheet is still open. */
const WithdrawWatch = ({ hash, onSettled }: WithdrawWatchProps) => {
  const { t } = useLocale();
  const { data: receipt } = useWithdrawReceipt(hash);

  useEffect(() => {
    if (!receipt) {
      return;
    }

    if (receipt.status === "success") {
      toast.success(t("wallet.withdraw.withdrawalSuccessful"));
      hapticSuccess();
      umami.track("wallet_withdraw", { token: NATIVE_TOKEN_SYMBOL });
    } else {
      toast.error(t("wallet.withdraw.withdrawalFailed"));
    }

    onSettled(receipt.status === "success");
  }, [onSettled, receipt, t]);

  return null;
};

export default WithdrawWatch;
