import { useCallback } from "react";
import { type Address, createPublicClient } from "viem";
import { useConfig } from "wagmi";
import { CHAIN } from "@/data/chain";
import { ERRORS, PREMIUM_ERRORS, WALLET_ERRORS } from "@/data/errors";
import { PremiumTier, type PremiumTierValue } from "@/data/premium";
import {
  findRevertDataHex,
  formatUnknownErrorForLog
} from "@/helpers/evmRevertExplanation";
import getRpc from "@/helpers/getRpc";
import {
  encodeLensAccountPremiumCall,
  simulateLensAccountPremiumExecution
} from "@/helpers/premiumLensAccountTx";
import {
  applyPremiumUpgradePaymentBuffer,
  encodePremiumGift,
  encodePremiumSubscribe,
  encodePremiumUpgrade,
  getPremiumPriceWeiForTier,
  isPremiumSubscriptionActive,
  PREMIUM_INSUFFICIENT_PAYMENT_SELECTOR,
  PREMIUM_NO_ACTIVE_SUBSCRIPTION_SELECTOR,
  readPremiumSubscriptionExpiry,
  readPremiumUpgradeQuoteWei,
  shouldUseUpgradeForTier
} from "@/helpers/premiumSubscription";
import { sendTransactionWithOrbSponsorship } from "@/helpers/sendOrbSponsoredTransaction";
import { waitForOnChainTransactionReceipt } from "@/helpers/waitForOnChainTransactionReceipt";
import { getWalletClientWithRetry } from "@/helpers/walletConnectionResilience";
import type { ApolloClientError } from "@/types/errors";
import useHandleWrongNetwork from "./useHandleWrongNetwork";
import usePremiumPrices from "./usePremiumPrices";

const lensPublicClient = createPublicClient({
  chain: CHAIN,
  transport: getRpc()
});

type PremiumSubscriptionAction =
  | { type: "subscribe"; tier: PremiumTierValue }
  | { type: "upgrade"; tier: PremiumTierValue }
  | { type: "gift"; recipient: Address; tier: PremiumTierValue };

interface UsePremiumSubscriptionActionOptions {
  lensAccountAddress: Address;
  currentTier: PremiumTierValue;
  subscriptionExpiryUnix: bigint;
  onError: (error: ApolloClientError) => void;
}

const resolvePremiumActionErrorMessage = (error: unknown): string => {
  const revertHex = findRevertDataHex(error)?.toLowerCase();

  if (revertHex?.startsWith(PREMIUM_INSUFFICIENT_PAYMENT_SELECTOR)) {
    return WALLET_ERRORS.INSUFFICIENT_LENS_ACCOUNT_BALANCE;
  }

  if (revertHex?.startsWith(PREMIUM_NO_ACTIVE_SUBSCRIPTION_SELECTOR)) {
    return PREMIUM_ERRORS.NO_ACTIVE_SUBSCRIPTION;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return ERRORS.SomethingWentWrong;
};

const usePremiumSubscriptionAction = ({
  currentTier,
  lensAccountAddress,
  onError,
  subscriptionExpiryUnix
}: UsePremiumSubscriptionActionOptions) => {
  const config = useConfig();
  const handleWrongNetwork = useHandleWrongNetwork();
  const { prices } = usePremiumPrices();

  const executePremiumAction = useCallback(
    async (
      action: PremiumSubscriptionAction
    ): Promise<`0x${string}` | null> => {
      try {
        await handleWrongNetwork();

        const walletClient = await getWalletClientWithRetry(config, {
          chainId: CHAIN.id
        });

        if (!walletClient?.account) {
          onError({
            message: ERRORS.SignWallet,
            name: "PremiumSubscription"
          });
          return null;
        }

        if (action.tier === PremiumTier.NONE) {
          onError({
            message: ERRORS.SomethingWentWrong,
            name: "PremiumSubscription"
          });
          return null;
        }

        let premiumCalldata: `0x${string}`;
        let valueWei: bigint;
        let isUpgradePayment = false;

        if (action.type === "gift") {
          if (
            action.recipient.toLowerCase() === lensAccountAddress.toLowerCase()
          ) {
            onError({
              message: PREMIUM_ERRORS.CANNOT_GIFT_SELF,
              name: "PremiumSubscription"
            });
            return null;
          }
          premiumCalldata = encodePremiumGift(action.recipient, action.tier);
          valueWei = getPremiumPriceWeiForTier(action.tier, prices);
        } else {
          const wantsUpgrade =
            action.type === "upgrade" ||
            shouldUseUpgradeForTier(
              currentTier,
              action.tier,
              subscriptionExpiryUnix
            );

          if (wantsUpgrade) {
            const onChainExpiry = await readPremiumSubscriptionExpiry(
              lensPublicClient,
              lensAccountAddress
            );

            if (!isPremiumSubscriptionActive(onChainExpiry)) {
              onError({
                message: PREMIUM_ERRORS.NO_ACTIVE_SUBSCRIPTION,
                name: "PremiumSubscription"
              });
              return null;
            }

            premiumCalldata = encodePremiumUpgrade(action.tier);
            const quoteWei = await readPremiumUpgradeQuoteWei(
              lensPublicClient,
              lensAccountAddress,
              action.tier
            );
            valueWei = applyPremiumUpgradePaymentBuffer(quoteWei);
            isUpgradePayment = true;
          } else {
            premiumCalldata = encodePremiumSubscribe(action.tier);
            valueWei = getPremiumPriceWeiForTier(action.tier, prices);
          }
        }

        const lensAccountBalanceWei = await lensPublicClient.getBalance({
          address: lensAccountAddress
        });

        if (lensAccountBalanceWei < valueWei) {
          onError({
            message: WALLET_ERRORS.INSUFFICIENT_LENS_ACCOUNT_BALANCE,
            name: "PremiumSubscription"
          });
          return null;
        }

        try {
          await simulateLensAccountPremiumExecution(lensPublicClient, {
            lensAccountAddress,
            ownerAddress: walletClient.account.address,
            premiumCalldata,
            valueWei
          });
        } catch (simulationError) {
          console.error("[Hey Premium] Simulation failed", {
            isUpgradePayment,
            ...formatUnknownErrorForLog(simulationError),
            valueWei: valueWei.toString()
          });
          onError({
            message: resolvePremiumActionErrorMessage(simulationError),
            name: "PremiumSubscription"
          });
          return null;
        }

        const data = encodeLensAccountPremiumCall({
          premiumCalldata,
          value: valueWei
        });

        const hash = await sendTransactionWithOrbSponsorship(walletClient, {
          data,
          to: lensAccountAddress,
          value: 0n
        });

        await waitForOnChainTransactionReceipt(hash);
        return hash;
      } catch (error) {
        console.error("[Hey Premium] Transaction failed", {
          ...formatUnknownErrorForLog(error)
        });
        onError({
          message: resolvePremiumActionErrorMessage(error),
          name: "PremiumSubscription"
        });
        return null;
      }
    },
    [
      config,
      currentTier,
      handleWrongNetwork,
      lensAccountAddress,
      onError,
      prices,
      subscriptionExpiryUnix
    ]
  );

  return executePremiumAction;
};

export default usePremiumSubscriptionAction;
