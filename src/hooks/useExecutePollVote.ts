import { useCallback } from "react";
import type { Address, Hex } from "viem";
import { useConfig } from "wagmi";
import { CHAIN } from "@/data/chain";
import { CONTRACTS } from "@/data/contracts";
import { ERRORS } from "@/data/errors";
import { encodeActionHubExecutePostActionData } from "@/helpers/actionHubSocialPaymentTx";
import { formatUnknownErrorForLog } from "@/helpers/evmRevertExplanation";
import { patchSelfFundedRawIfDirectModuleCall } from "@/helpers/patchSelfFundedPostActionTxForActionHub";
import {
  buildExecutePollVoteRequest,
  pollVoteHubKeyValues
} from "@/helpers/pollAction";
import { sendTransactionWithOrbSponsorship } from "@/helpers/sendOrbSponsoredTransaction";
import { resolveTransactionWalletClient } from "@/helpers/signless/resolveTransactionWalletClient";
import { waitForOnChainTransactionReceipt } from "@/helpers/waitForOnChainTransactionReceipt";
import { getWalletClientWithRetry } from "@/helpers/walletConnectionResilience";
import { useExecutePostActionMutation } from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import { useSignlessPreferencesStore } from "@/store/persisted/useSignlessPreferencesStore";
import type { ApolloClientError } from "@/types/errors";
import useHandleWrongNetwork from "./useHandleWrongNetwork";
import useTransactionLifecycle from "./useTransactionLifecycle";

const executePostActionMutateOptions = {
  errorPolicy: "all" as const
};

interface PostSnapshotForHubExecute {
  feed?: { address?: null | string } | null;
  id: string;
}

interface UseExecutePollVoteOptions {
  onError: (error: unknown) => void;
}

const getGraphQLErrorMessage = (err: unknown): string => {
  if (
    typeof err === "object" &&
    err !== null &&
    "message" in err &&
    typeof (err as { message: unknown }).message === "string"
  ) {
    return (err as { message: string }).message;
  }

  return String(err);
};

const isPostActionDisabledExecuteError = (err: unknown): boolean => {
  const msg = getGraphQLErrorMessage(err).toLowerCase();
  if (msg.includes("post action is disabled")) {
    return true;
  }

  if (msg.includes("the post action is disabled")) {
    return true;
  }

  return msg.includes("post action") && msg.includes("disabled");
};

const resolveFeedAddressForHub = (
  post?: PostSnapshotForHubExecute | null
): Address | undefined => {
  const rawFeed = post?.feed?.address;
  if (typeof rawFeed === "string" && rawFeed.startsWith("0x")) {
    return rawFeed as Address;
  }

  return undefined;
};

const asTxHash = (value: unknown): Hex | null => {
  if (
    typeof value !== "string" ||
    !value.startsWith("0x") ||
    value.length < 66
  ) {
    return null;
  }

  return value as Hex;
};

const useExecutePollVote = ({ onError }: UseExecutePollVoteOptions) => {
  const config = useConfig();
  const { currentAccount } = useAccountStore();
  const { isSignlessEnabledForAccount } = useSignlessPreferencesStore();
  const handleTransactionLifecycle = useTransactionLifecycle();
  const handleWrongNetwork = useHandleWrongNetwork();
  const [mutate] = useExecutePostActionMutation();
  const isSignlessEnabled = currentAccount?.address
    ? isSignlessEnabledForAccount(currentAccount.address)
    : false;

  const executePollVote = useCallback(
    async (options: {
      optionIndices: number[];
      post: PostSnapshotForHubExecute;
    }) => {
      const executeViaActionHub = async (feedAddr: Address) => {
        await handleWrongNetwork({
          lensAccountAddress: currentAccount?.address
        });

        const walletClient = await resolveTransactionWalletClient({
          accountAddress: currentAccount?.address,
          isSignlessEnabled,
          onError,
          wagmiConfig: config
        });

        if (!walletClient?.account) {
          throw new Error(ERRORS.SignWallet);
        }

        const data = encodeActionHubExecutePostActionData({
          feed: feedAddr,
          moduleAddress: CONTRACTS.pollVoteAction,
          params: pollVoteHubKeyValues(options.optionIndices),
          postId: BigInt(options.post.id)
        });

        const hash = await sendTransactionWithOrbSponsorship(
          walletClient,
          {
            data,
            to: CONTRACTS.actionHub,
            value: 0n
          },
          {
            /**
             * The ActionHub call has no Lens paymaster, so Orb is the only
             * sponsor. When Orb passes, the self-funded fallback must sign with
             * a wallet that can pay gas: the signless manager is a throwaway key
             * with no balance, so leaving it in place turned an Orb quota miss
             * into "insufficient funds". The owner wallet is the only signer
             * here that may hold GHO.
             */
            resolveSelfFundedWalletClient: async () =>
              getWalletClientWithRetry(config, { chainId: CHAIN.id }).catch(
                () => null
              )
          }
        );

        await waitForOnChainTransactionReceipt(hash);
      };

      try {
        const request = buildExecutePollVoteRequest(
          options.post.id,
          options.optionIndices
        );

        const result = await mutate({
          variables: { request },
          ...executePostActionMutateOptions
        });

        if (result.errors?.length) {
          const err = result.errors[0];
          if (isPostActionDisabledExecuteError(err)) {
            const feedAddr = resolveFeedAddressForHub(options.post);
            if (feedAddr) {
              await executeViaActionHub(feedAddr);
              return;
            }
          }
          const apolloErr = err as ApolloClientError;
          onError(apolloErr);
          throw apolloErr;
        }

        const executePostAction = result.data?.executePostAction;
        if (!executePostAction) {
          const err = {
            message: "Poll vote failed",
            name: "ExecutePostAction"
          } as ApolloClientError;
          onError(err);
          throw err;
        }

        let transactionData = executePostAction;

        if (transactionData.__typename === "SelfFundedTransactionRequest") {
          transactionData = {
            ...transactionData,
            raw: patchSelfFundedRawIfDirectModuleCall(transactionData.raw, {
              hubAddress: CONTRACTS.actionHub,
              moduleAddress: CONTRACTS.pollVoteAction
            })
          };
        }

        if (transactionData.__typename === "ExecutePostActionResponse") {
          const hash = asTxHash(transactionData.hash);
          if (hash) {
            await waitForOnChainTransactionReceipt(hash);
          }
          return;
        }

        if (transactionData.__typename === "TransactionWillFail") {
          const feedAddr = resolveFeedAddressForHub(options.post);

          if (feedAddr) {
            await executeViaActionHub(feedAddr);
            return;
          }

          onError({
            message: transactionData.reason,
            name: "ExecutePostAction"
          } as ApolloClientError);
          throw new Error(transactionData.reason);
        }

        const hash = await new Promise<string>((resolve, reject) => {
          void handleTransactionLifecycle({
            onCompleted: (txHash) => resolve(txHash),
            onError: reject,
            transactionData
          });
        });
        const confirmedHash = asTxHash(hash);
        if (confirmedHash) {
          await waitForOnChainTransactionReceipt(confirmedHash);
        }
      } catch (error) {
        console.error("[Hey Poll] executePollVote failed", {
          parsed: formatUnknownErrorForLog(error),
          postId: options.post.id,
          raw: error
        });
        throw error;
      }
    },
    [
      config,
      currentAccount?.address,
      handleTransactionLifecycle,
      handleWrongNetwork,
      isSignlessEnabled,
      mutate,
      onError
    ]
  );

  return executePollVote;
};

export default useExecutePollVote;
