import { useCallback } from "react";
import { toast } from "sonner";
import { useLocale } from "@/hooks/useLocale";
import {
  fundModalStore,
  useFundModalStore
} from "@/store/non-persisted/modal/useFundModalStore";

interface OpenLensAccountTopUpOptions {
  amountToTopUp?: number;
  requiredLensBalance?: number;
  showToast?: boolean;
  onDepositSuccess?: () => void | Promise<void>;
}

export const computeLensAccountTopUpAmount = (
  nativeBalance: number,
  requiredAmount: number
): number => Math.ceil(Math.max(requiredAmount - nativeBalance, 0) * 20) / 20;

/** Full required amount for deposit (does not subtract existing Lens balance). */
export const computeLensAccountFullTopUpAmount = (
  requiredAmount: number
): number => Math.ceil(Math.max(requiredAmount, 0) * 20) / 20;

const useOpenLensAccountTopUp = () => {
  const { t } = useLocale();
  const { setShowFundModal } = useFundModalStore();

  const openLensAccountTopUp = useCallback(
    (options?: OpenLensAccountTopUpOptions) => {
      if (options?.showToast !== false) {
        // Shares the generic error toast id, so a caller that also reports
        // the same failure through errorToast updates this toast instead of
        // stacking a second copy.
        toast.error(t("premium.insufficientLensAccountBalance"), {
          id: "error"
        });
      }

      if (options?.onDepositSuccess) {
        fundModalStore
          .getState()
          .setPendingDepositSuccess(options.onDepositSuccess);
      }

      setShowFundModal({
        amountToTopUp: options?.amountToTopUp,
        requiredLensBalance: options?.requiredLensBalance,
        showFundModal: true
      });
      umami.track("premium_open_lens_account_top_up");
    },
    [setShowFundModal, t]
  );

  return openLensAccountTopUp;
};

export default useOpenLensAccountTopUp;
