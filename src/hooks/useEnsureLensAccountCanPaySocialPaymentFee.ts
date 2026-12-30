import { useCallback } from "react";
import type { Address } from "viem";
import { parseNativeTokenAmountFromWei } from "@/helpers/formatNativeTokenAmountLabel";
import { readLensAccountNativeBalanceWei } from "@/helpers/readLensAccountNativeBalanceWei";
import {
  getSocialPaymentTotalFee,
  type SocialPaymentActionType
} from "@/helpers/socialPaymentAction";
import useOpenLensAccountTopUp, {
  computeLensAccountTopUpAmount
} from "@/hooks/useOpenLensAccountTopUp";
import { useAccountStore } from "@/store/persisted/useAccountStore";

const useEnsureLensAccountCanPaySocialPaymentFee = () => {
  const { currentAccount } = useAccountStore();
  const openLensAccountTopUp = useOpenLensAccountTopUp();

  return useCallback(
    async (
      action: SocialPaymentActionType,
      options?: { feeWei?: bigint }
    ): Promise<boolean> => {
      const lensAccountAddress = currentAccount?.address as Address | undefined;

      if (!lensAccountAddress) {
        return false;
      }

      const feeWei = options?.feeWei ?? getSocialPaymentTotalFee(action);
      const balanceWei =
        await readLensAccountNativeBalanceWei(lensAccountAddress);

      if (balanceWei >= feeWei) {
        return true;
      }

      const requiredAmount = parseNativeTokenAmountFromWei(feeWei);
      const nativeBalance = parseNativeTokenAmountFromWei(balanceWei);

      openLensAccountTopUp({
        amountToTopUp: computeLensAccountTopUpAmount(
          nativeBalance,
          requiredAmount
        ),
        requiredLensBalance: requiredAmount,
        showToast: false
      });

      return false;
    },
    [currentAccount?.address, openLensAccountTopUp]
  );
};

export default useEnsureLensAccountCanPaySocialPaymentFee;
