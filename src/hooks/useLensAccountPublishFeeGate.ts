import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import type { Address } from "viem";
import { parseNativeTokenAmountFromWei } from "@/helpers/formatNativeTokenAmountLabel";
import { readLensAccountNativeBalanceWei } from "@/helpers/readLensAccountNativeBalanceWei";
import {
  getSocialPaymentTotalFee,
  type SocialPaymentActionType
} from "@/helpers/socialPaymentAction";
import { useFundModalStore } from "@/store/non-persisted/modal/useFundModalStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";

const LENS_ACCOUNT_BALANCE_QUERY_KEY = "lensAccountNativeBalanceWei";

interface UseLensAccountPublishFeeGateOptions {
  action: SocialPaymentActionType;
  enabled?: boolean;
  feeWei?: bigint;
}

const useLensAccountPublishFeeGate = ({
  action,
  enabled = true,
  feeWei
}: UseLensAccountPublishFeeGateOptions) => {
  const { currentAccount } = useAccountStore();
  const { showFundModal } = useFundModalStore();
  const lensAccountAddress = currentAccount?.address as Address | undefined;
  const requiredFeeWei = feeWei ?? getSocialPaymentTotalFee(action);

  const balanceQuery = useQuery({
    enabled: Boolean(lensAccountAddress) && enabled,
    queryFn: () => {
      if (!lensAccountAddress) {
        return 0n;
      }

      return readLensAccountNativeBalanceWei(lensAccountAddress);
    },
    queryKey: [LENS_ACCOUNT_BALANCE_QUERY_KEY, lensAccountAddress],
    refetchInterval: showFundModal ? 3_000 : false,
    staleTime: 15_000
  });

  const balanceWei = balanceQuery.data ?? 0n;
  const nativeBalance = useMemo(
    () => parseNativeTokenAmountFromWei(balanceWei),
    [balanceWei]
  );
  const canAffordPublishFee =
    !enabled || !balanceQuery.isSuccess || balanceWei >= requiredFeeWei;

  return {
    canAffordPublishFee,
    isBalanceLoading: balanceQuery.isLoading,
    nativeBalance,
    refetchBalance: balanceQuery.refetch,
    requiredFeeWei
  };
};

export default useLensAccountPublishFeeGate;
