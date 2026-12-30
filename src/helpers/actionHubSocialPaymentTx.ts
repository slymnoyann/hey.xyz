import { type Address, encodeFunctionData, type Hex } from "viem";
import {
  buildSocialPaymentRawParams,
  type SocialPaymentActionType
} from "@/helpers/socialPaymentAction";

const ACTION_HUB_SOCIAL_PAYMENT_ABI = [
  {
    inputs: [
      { name: "action", type: "address" },
      { name: "feed", type: "address" },
      { name: "postId", type: "uint256" },
      {
        components: [
          { name: "key", type: "bytes32" },
          { name: "value", type: "bytes" }
        ],
        name: "params",
        type: "tuple[]"
      }
    ],
    name: "configurePostAction",
    outputs: [{ name: "returnData", type: "bytes" }],
    stateMutability: "payable",
    type: "function"
  },
  {
    inputs: [
      { name: "action", type: "address" },
      { name: "feed", type: "address" },
      { name: "postId", type: "uint256" },
      {
        components: [
          { name: "key", type: "bytes32" },
          { name: "value", type: "bytes" }
        ],
        name: "params",
        type: "tuple[]"
      }
    ],
    name: "executePostAction",
    outputs: [{ name: "returnData", type: "bytes" }],
    stateMutability: "payable",
    type: "function"
  }
] as const;

export const moduleKeyValuesFromSocialPaymentAction = (
  action: SocialPaymentActionType,
  originalAuthor?: Address
): Array<{ key: Hex; value: Hex }> =>
  buildSocialPaymentRawParams(action, originalAuthor).map((p) => ({
    key: p.key,
    value: p.data
  }));

export const encodeActionHubConfigurePostActionData = (input: {
  feed: Address;
  moduleAddress: Address;
  params: Array<{ key: Hex; value: Hex }>;
  postId: bigint;
}): Hex =>
  encodeFunctionData({
    abi: ACTION_HUB_SOCIAL_PAYMENT_ABI,
    args: [input.moduleAddress, input.feed, input.postId, input.params],
    functionName: "configurePostAction"
  });

export const encodeActionHubExecutePostActionData = (input: {
  feed: Address;
  moduleAddress: Address;
  params: Array<{ key: Hex; value: Hex }>;
  postId: bigint;
}): Hex =>
  encodeFunctionData({
    abi: ACTION_HUB_SOCIAL_PAYMENT_ABI,
    args: [input.moduleAddress, input.feed, input.postId, input.params],
    functionName: "executePostAction"
  });
