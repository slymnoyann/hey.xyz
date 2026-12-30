import type { Address, Hex } from "viem";
import { CONTRACTS } from "@/data/contracts";
import {
  encodeActionHubConfigurePostActionData,
  encodeActionHubExecutePostActionData,
  moduleKeyValuesFromSocialPaymentAction
} from "@/helpers/actionHubSocialPaymentTx";
import { encodeLensAccountExecuteTransactions } from "@/helpers/lensAccountTx";
import {
  getSocialPaymentTotalFee,
  type SocialPaymentActionType
} from "@/helpers/socialPaymentAction";
import {
  encodePayForInteraction,
  payForInteractionLastAddress,
  type SocialPaymentPostRuleContext
} from "@/helpers/socialPaymentPostRule";

export const encodeLensAccountSocialPaymentBatch = (input: {
  action: SocialPaymentActionType;
  feed: Address;
  originalAuthor?: Address;
  postId: bigint;
}): Hex => {
  const params = moduleKeyValuesFromSocialPaymentAction(
    input.action,
    input.originalAuthor
  );
  const configureCalldata = encodeActionHubConfigurePostActionData({
    feed: input.feed,
    moduleAddress: CONTRACTS.socialPaymentAction,
    params,
    postId: input.postId
  });
  const executeCalldata = encodeActionHubExecutePostActionData({
    feed: input.feed,
    moduleAddress: CONTRACTS.socialPaymentAction,
    params,
    postId: input.postId
  });
  const feeWei = getSocialPaymentTotalFee(input.action);

  return encodeLensAccountExecuteTransactions([
    {
      data: configureCalldata,
      target: CONTRACTS.actionHub,
      value: 0n
    },
    {
      data: executeCalldata,
      target: CONTRACTS.actionHub,
      value: feeWei
    }
  ]);
};

export const encodeLensAccountSocialPaymentExecute = (input: {
  action: SocialPaymentActionType;
  feed: Address;
  originalAuthor?: Address;
  postId: bigint;
}): Hex => {
  const params = moduleKeyValuesFromSocialPaymentAction(
    input.action,
    input.originalAuthor
  );
  const executeCalldata = encodeActionHubExecutePostActionData({
    feed: input.feed,
    moduleAddress: CONTRACTS.socialPaymentAction,
    params,
    postId: input.postId
  });
  const feeWei = getSocialPaymentTotalFee(input.action);

  return encodeLensAccountExecuteTransactions([
    {
      data: executeCalldata,
      target: CONTRACTS.actionHub,
      value: feeWei
    }
  ]);
};

export const encodeLensAccountPayForInteractionBatch = (input: {
  context: SocialPaymentPostRuleContext;
  feeWei: bigint;
}): Hex => {
  const payCalldata = encodePayForInteraction({
    actionType: input.context.actionType,
    configSalt: input.context.configSalt,
    feed: input.context.feedAddress,
    group: input.context.group,
    lastAddress: payForInteractionLastAddress(input.context),
    rootPostId: input.context.rootPostId
  });

  return encodeLensAccountExecuteTransactions([
    {
      data: payCalldata,
      target: input.context.ruleAddress,
      value: input.feeWei
    }
  ]);
};
