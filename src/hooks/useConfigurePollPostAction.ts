import { useCallback } from "react";
import type { Address } from "viem";
import { useConfig } from "wagmi";
import { CHAIN } from "@/data/chain";
import { CONTRACTS } from "@/data/contracts";
import { ERRORS } from "@/data/errors";
import { encodeActionHubConfigurePostActionData } from "@/helpers/actionHubSocialPaymentTx";
import { formatUnknownErrorForLog } from "@/helpers/evmRevertExplanation";
import { patchSelfFundedRawIfDirectModuleCall } from "@/helpers/patchSelfFundedPostActionTxForActionHub";
import {
  buildConfigurePollActionRequest,
  type PollCreateParams,
  pollConfigureHubKeyValues
} from "@/helpers/pollAction";
import { sendTransactionWithOrbSponsorship } from "@/helpers/sendOrbSponsoredTransaction";
import { waitForOnChainTransactionReceipt } from "@/helpers/waitForOnChainTransactionReceipt";
import { getWalletClientWithRetry } from "@/helpers/walletConnectionResilience";
import { useConfigurePostActionMutation } from "@/indexer/generated";
import type { ApolloClientError } from "@/types/errors";
import useHandleWrongNetwork from "./useHandleWrongNetwork";
import useTransactionLifecycle from "./useTransactionLifecycle";

const configurePostActionMutateOptions = {
  errorPolicy: "all" as const
};

interface PostSnapshotForHubConfigure {
  feed?: { address?: null | string } | null;
}

interface UseConfigurePollPostActionOptions {
  onError: (error: unknown) => void;
}

const useConfigurePollPostAction = ({
  onError
}: UseConfigurePollPostActionOptions) => {
  const config = useConfig();
  const handleTransactionLifecycle = useTransactionLifecycle();
  const handleWrongNetwork = useHandleWrongNetwork();
  const [mutate] = useConfigurePostActionMutation();

  const configurePollPostAction = useCallback(
    async (options: {
      poll: PollCreateParams;
      post?: PostSnapshotForHubConfigure | null;
      postId: string;
    }) => {
      const resolveFeedAddress = (): Address | undefined => {
        const rawFeed = options.post?.feed?.address;
        if (typeof rawFeed === "string" && rawFeed.startsWith("0x")) {
          return rawFeed as Address;
        }

        return undefined;
      };

      const configureViaActionHub = async (feedAddr: Address) => {
        await handleWrongNetwork();

        const walletClient = await getWalletClientWithRetry(config, {
          chainId: CHAIN.id
        });

        if (!walletClient?.account) {
          onError({
            message: ERRORS.SignWallet,
            name: "ConfigurePostAction"
          } as ApolloClientError);
          throw new Error(ERRORS.SignWallet);
        }

        const data = encodeActionHubConfigurePostActionData({
          feed: feedAddr,
          moduleAddress: CONTRACTS.pollVoteAction,
          params: pollConfigureHubKeyValues(options.poll),
          postId: BigInt(options.postId)
        });

        const hash = await sendTransactionWithOrbSponsorship(walletClient, {
          data,
          to: CONTRACTS.actionHub,
          value: 0n
        });

        await waitForOnChainTransactionReceipt(hash);
      };

      try {
        const request = buildConfigurePollActionRequest(
          options.postId,
          options.poll
        );

        const result = await mutate({
          variables: { request },
          ...configurePostActionMutateOptions
        });

        if (result.errors?.length && !result.data?.configurePostAction) {
          const feedAddr = resolveFeedAddress();
          if (feedAddr) {
            await configureViaActionHub(feedAddr);
            return;
          }

          const err = result.errors[0] as ApolloClientError;
          onError(err);
          throw err;
        }

        const configurePostAction = result.data?.configurePostAction;
        if (!configurePostAction) {
          const err = {
            message: "Configure poll action failed",
            name: "ConfigurePostAction"
          } as ApolloClientError;
          onError(err);
          throw err;
        }

        let transactionData = configurePostAction;

        if (transactionData.__typename === "SelfFundedTransactionRequest") {
          transactionData = {
            ...transactionData,
            raw: patchSelfFundedRawIfDirectModuleCall(transactionData.raw, {
              hubAddress: CONTRACTS.actionHub,
              moduleAddress: CONTRACTS.pollVoteAction
            })
          };
        }

        if (transactionData.__typename === "ConfigurePostActionResponse") {
          return;
        }

        if (transactionData.__typename === "TransactionWillFail") {
          const feedAddr = resolveFeedAddress();
          if (feedAddr) {
            await configureViaActionHub(feedAddr);
            return;
          }

          onError({
            message: transactionData.reason,
            name: "ConfigurePostAction"
          } as ApolloClientError);
          throw new Error(transactionData.reason);
        }

        await new Promise<void>((resolve, reject) => {
          void handleTransactionLifecycle({
            onCompleted: () => resolve(),
            onError: reject,
            transactionData
          });
        });
      } catch (error) {
        console.error("[Hey Poll] configurePollPostAction failed", {
          parsed: formatUnknownErrorForLog(error),
          postId: options.postId,
          raw: error
        });
        throw error;
      }
    },
    [config, handleTransactionLifecycle, handleWrongNetwork, mutate, onError]
  );

  return configurePollPostAction;
};

export default useConfigurePollPostAction;
