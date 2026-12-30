import type { Address, Hash, Hex, PublicClient, WalletClient } from "viem";
import { CONTRACTS } from "@/data/contracts";
import {
  encodeActionHubConfigurePostActionData,
  encodeActionHubExecutePostActionData,
  moduleKeyValuesFromSocialPaymentAction
} from "@/helpers/actionHubSocialPaymentTx";
import {
  formatUnknownErrorForLog,
  isLikelyDuplicateConfigureRevert
} from "@/helpers/evmRevertExplanation";
import { encodeLensAccountExecuteTransactions } from "@/helpers/lensAccountTx";
import {
  type SendTransactionWithOrbSponsorshipOptions,
  sendTransactionWithOrbSponsorship
} from "@/helpers/sendOrbSponsoredTransaction";
import {
  getSocialPaymentTotalFee,
  type SocialPaymentActionType
} from "@/helpers/socialPaymentAction";
import { readSocialPaymentHubPostActionState } from "@/helpers/socialPaymentHubPostActionState";
import {
  encodeLensAccountSocialPaymentBatch,
  encodeLensAccountSocialPaymentExecute
} from "@/helpers/socialPaymentLensAccountTx";
import { isAlreadySettledRevert } from "@/helpers/socialPaymentRevert";
import { waitForOnChainTransactionReceipt } from "@/helpers/waitForOnChainTransactionReceipt";
import { assertLensAccountBatchSimulates } from "./pendingSocialPaymentFee/simulateSocialPaymentBatch";

const BATCH_LOG = "[Hey SocialPaymentBatch]";

const SOCIAL_PAYMENT_FEE_ALREADY_EXECUTED_MESSAGE =
  "Social payment fee already executed on Action Hub";

const ALREADY_SETTLED_MESSAGE_PATTERN =
  /already\s+(?:been\s+)?(?:executed|paid|prepaid)/i;

/**
 * Two ways to learn the fee is settled: the hub log scan (synthetic message) or
 * a revert that names the duplicate — e.g. a sponsored retry landing after the
 * first batch already went through.
 */
export const isSocialPaymentFeeAlreadyExecutedError = (
  error: unknown
): boolean => {
  if (isSocialPaymentFeeAlreadyExecutedMessage(error)) {
    return true;
  }

  if (isAlreadySettledRevert(error)) {
    return true;
  }

  const message = error instanceof Error ? error.message : "";

  return ALREADY_SETTLED_MESSAGE_PATTERN.test(message);
};

const isSocialPaymentFeeAlreadyExecutedMessage = (error: unknown): boolean =>
  error instanceof Error &&
  error.message === SOCIAL_PAYMENT_FEE_ALREADY_EXECUTED_MESSAGE;

interface SendSocialPaymentPostActionBatchInput {
  action: SocialPaymentActionType;
  executeOnly?: boolean;
  feed: Address;
  lensAccountAddress: Address;
  originalAuthor?: Address;
  postId: bigint;
  publicClient: PublicClient;
  resolveSelfFundedWalletClient?: SendTransactionWithOrbSponsorshipOptions["resolveSelfFundedWalletClient"];
  walletClient: WalletClient;
}

type SendLensAccountTxOptions = SendTransactionWithOrbSponsorshipOptions;

const sendLensAccountTx = async (
  walletClient: WalletClient,
  lensAccountAddress: Address,
  data: Hex,
  options?: SendLensAccountTxOptions
): Promise<Hash> => {
  const hash = await sendTransactionWithOrbSponsorship(
    walletClient,
    {
      data,
      to: lensAccountAddress,
      value: 0n
    },
    options
  );

  await waitForOnChainTransactionReceipt(hash);
  return hash;
};

const sendSplitLensAccountBatch = async (
  input: SendSocialPaymentPostActionBatchInput,
  options?: SendLensAccountTxOptions
): Promise<Hash> => {
  const params = moduleKeyValuesFromSocialPaymentAction(
    input.action,
    input.originalAuthor
  );
  const feeWei = getSocialPaymentTotalFee(input.action);
  const hubState = await readSocialPaymentHubPostActionState(
    input.publicClient,
    input.feed,
    input.postId
  );
  const shouldSkipConfigure =
    input.executeOnly === true || hubState.configured || hubState.executed;

  if (!shouldSkipConfigure) {
    const configureCalldata = encodeActionHubConfigurePostActionData({
      feed: input.feed,
      moduleAddress: CONTRACTS.socialPaymentAction,
      params,
      postId: input.postId
    });
    const configureLensData = encodeLensAccountExecuteTransactions([
      {
        data: configureCalldata,
        target: CONTRACTS.actionHub,
        value: 0n
      }
    ]);

    try {
      await sendLensAccountTx(
        input.walletClient,
        input.lensAccountAddress,
        configureLensData,
        options
      );
    } catch (configureError) {
      const refreshedState = await readSocialPaymentHubPostActionState(
        input.publicClient,
        input.feed,
        input.postId
      );

      if (
        refreshedState.configured ||
        isLikelyDuplicateConfigureRevert(configureError)
      ) {
        console.warn(
          `${BATCH_LOG} Configure skipped — already configured on hub`,
          {
            postId: input.postId.toString(),
            ...formatUnknownErrorForLog(configureError)
          }
        );
      } else {
        throw configureError;
      }
    }
  } else if (hubState.configured && !input.executeOnly) {
    console.info(
      `${BATCH_LOG} Split batch skipping configure — hub already configured`,
      {
        postId: input.postId.toString()
      }
    );
  }

  if (hubState.executed) {
    throw new Error(SOCIAL_PAYMENT_FEE_ALREADY_EXECUTED_MESSAGE);
  }

  const executeCalldata = encodeActionHubExecutePostActionData({
    feed: input.feed,
    moduleAddress: CONTRACTS.socialPaymentAction,
    params,
    postId: input.postId
  });
  const executeLensData = encodeLensAccountExecuteTransactions([
    {
      data: executeCalldata,
      target: CONTRACTS.actionHub,
      value: feeWei
    }
  ]);

  await assertLensAccountBatchSimulates({
    data: executeLensData,
    from: input.walletClient.account?.address,
    label: "split execute",
    publicClient: input.publicClient,
    to: input.lensAccountAddress
  });

  return sendLensAccountTx(
    input.walletClient,
    input.lensAccountAddress,
    executeLensData,
    options
  );
};

export const sendSocialPaymentPostActionBatchTx = async (
  input: SendSocialPaymentPostActionBatchInput
): Promise<Hash> => {
  const batchInput = {
    action: input.action,
    feed: input.feed,
    originalAuthor: input.originalAuthor,
    postId: input.postId
  };

  const hubState = await readSocialPaymentHubPostActionState(
    input.publicClient,
    input.feed,
    input.postId
  );

  if (hubState.executed) {
    throw new Error(SOCIAL_PAYMENT_FEE_ALREADY_EXECUTED_MESSAGE);
  }

  const useExecuteOnly =
    input.executeOnly === true || (hubState.configured && !hubState.executed);

  const data = useExecuteOnly
    ? encodeLensAccountSocialPaymentExecute(batchInput)
    : encodeLensAccountSocialPaymentBatch(batchInput);

  const sponsorshipOptions: SendLensAccountTxOptions = {
    resolveSelfFundedWalletClient: input.resolveSelfFundedWalletClient
  };

  const batchLabel = useExecuteOnly ? "execute-only" : "configure+execute";

  await assertLensAccountBatchSimulates({
    data,
    from: input.walletClient.account?.address,
    label: batchLabel,
    publicClient: input.publicClient,
    to: input.lensAccountAddress
  });

  try {
    return await sendLensAccountTx(
      input.walletClient,
      input.lensAccountAddress,
      data,
      sponsorshipOptions
    );
  } catch (batchError) {
    console.warn(
      `${BATCH_LOG} ${useExecuteOnly ? "Execute-only" : "Configure+execute"} Lens account batch failed; trying split self-funded fallback`,
      {
        executeOnly: useExecuteOnly,
        hubConfigured: hubState.configured,
        postId: input.postId.toString(),
        ...formatUnknownErrorForLog(batchError)
      }
    );
  }

  return sendSplitLensAccountBatch(
    {
      ...input,
      executeOnly: useExecuteOnly || hubState.configured
    },
    {
      resolveSelfFundedWalletClient: input.resolveSelfFundedWalletClient,
      skipOrbSponsor: true
    }
  );
};
