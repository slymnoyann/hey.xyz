import { useCallback } from "react";
import { type Address, createPublicClient, type Hash } from "viem";
import { useConfig } from "wagmi";
import { CHAIN } from "@/data/chain";
import { ERRORS, WALLET_ERRORS } from "@/data/errors";
import { parseNativeTokenAmountFromWei } from "@/helpers/formatNativeTokenAmountLabel";
import getRpc from "@/helpers/getRpc";
import { resolveOwnerWalletClientForSelfFunded } from "@/helpers/resolveOwnerWalletClientForSelfFunded";
import { sendSocialPaymentPostActionBatchTx } from "@/helpers/sendSocialPaymentPostActionBatchTx";
import { assertSignlessSessionHealthy } from "@/helpers/signless/ensureSignlessSessionHealth";
import type { SignlessSessionRecord } from "@/helpers/signless/signlessSessionStore";
import { createSignlessWalletClient } from "@/helpers/signless/signlessTransactionSender";
import {
  getSocialPaymentTotalFee,
  type SocialPaymentActionType
} from "@/helpers/socialPaymentAction";
import useHandleWrongNetwork from "@/hooks/useHandleWrongNetwork";
import useOpenLensAccountTopUp, {
  computeLensAccountTopUpAmount
} from "@/hooks/useOpenLensAccountTopUp";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import type { ApolloClientError } from "@/types/errors";

const lensPublicClient = createPublicClient({
  chain: CHAIN,
  transport: getRpc()
});

interface PostSnapshotForHubBatch {
  feed?: { address?: string | null } | null;
}

interface UseSocialPaymentPostActionBatchOptions {
  onError: (error: unknown) => void;
}

const resolveFeedAddressForHub = (
  post?: PostSnapshotForHubBatch | null
): Address | undefined => {
  const rawFeed = post?.feed?.address;
  if (typeof rawFeed === "string" && rawFeed.startsWith("0x")) {
    return rawFeed as Address;
  }
  return undefined;
};

const useSocialPaymentPostActionBatch = ({
  onError
}: UseSocialPaymentPostActionBatchOptions) => {
  const config = useConfig();
  const handleWrongNetwork = useHandleWrongNetwork();
  const { currentAccount } = useAccountStore();
  const openLensAccountTopUp = useOpenLensAccountTopUp();

  const executeSocialPaymentPostActionBatch = useCallback(
    async (options: {
      action: SocialPaymentActionType;
      executeOnly?: boolean;
      onTransactionSubmitted?: (hash: Hash) => void;
      originalAuthor?: Address;
      post?: PostSnapshotForHubBatch | null;
      postId: string;
    }): Promise<Hash> => {
      const lensAccountAddress = currentAccount?.address as Address | undefined;

      if (!lensAccountAddress) {
        onError({
          message: ERRORS.SignWallet,
          name: "SocialPaymentBatch"
        } as ApolloClientError);
        throw new Error(ERRORS.SignWallet);
      }

      const feedAddr = resolveFeedAddressForHub(options.post);
      if (!feedAddr) {
        const err = {
          message:
            "Cannot pay network fee: post has no feed address for Action Hub.",
          name: "SocialPaymentBatch"
        } as ApolloClientError;
        onError(err);
        throw new Error(err.message);
      }

      const postId = BigInt(options.postId);
      const feeWei = getSocialPaymentTotalFee(options.action);

      const lensAccountBalance = await lensPublicClient.getBalance({
        address: lensAccountAddress
      });

      if (lensAccountBalance < feeWei) {
        const requiredAmount = parseNativeTokenAmountFromWei(feeWei);
        const nativeBalance = parseNativeTokenAmountFromWei(lensAccountBalance);
        openLensAccountTopUp({
          amountToTopUp: computeLensAccountTopUpAmount(
            nativeBalance,
            requiredAmount
          ),
          requiredLensBalance: requiredAmount,
          showToast: false
        });
        onError({
          message: WALLET_ERRORS.INSUFFICIENT_LENS_ACCOUNT_BALANCE,
          name: "SocialPaymentBatch"
        } as ApolloClientError);
        throw new Error(WALLET_ERRORS.INSUFFICIENT_LENS_ACCOUNT_BALANCE);
      }

      let signlessSession: SignlessSessionRecord;

      try {
        signlessSession =
          await assertSignlessSessionHealthy(lensAccountAddress);
      } catch {
        onError({
          message: WALLET_ERRORS.SIGNLESS_SESSION_UNHEALTHY,
          name: "SocialPaymentBatch"
        } as ApolloClientError);
        throw new Error(WALLET_ERRORS.SIGNLESS_SESSION_UNHEALTHY);
      }

      const walletClient = await createSignlessWalletClient(
        signlessSession.privateKey
      );

      if (!walletClient.account) {
        onError({
          message: ERRORS.SignWallet,
          name: "SocialPaymentBatch"
        } as ApolloClientError);
        throw new Error(ERRORS.SignWallet);
      }

      const hash = await sendSocialPaymentPostActionBatchTx({
        action: options.action,
        executeOnly: options.executeOnly,
        feed: feedAddr,
        lensAccountAddress,
        originalAuthor: options.originalAuthor,
        postId,
        publicClient: lensPublicClient,
        resolveSelfFundedWalletClient: async () => {
          await handleWrongNetwork();
          return resolveOwnerWalletClientForSelfFunded(config);
        },
        walletClient
      });
      options.onTransactionSubmitted?.(hash);
      return hash;
    },
    [
      config,
      currentAccount?.address,
      handleWrongNetwork,
      onError,
      openLensAccountTopUp
    ]
  );

  return executeSocialPaymentPostActionBatch;
};

export default useSocialPaymentPostActionBatch;
