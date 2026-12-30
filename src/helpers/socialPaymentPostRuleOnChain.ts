import { type Address, createPublicClient, zeroAddress } from "viem";
import { CHAIN } from "@/data/chain";
import { formatUnknownErrorForLog } from "@/helpers/evmRevertExplanation";
import getRpc from "@/helpers/getRpc";
import { formatConfigSaltForLog } from "@/helpers/lensPostRuleConfigSalt";
import {
  canPrepaidOriginalPostOnFeed,
  getSocialPaymentPostRuleFeeWei,
  parseSocialPaymentGroupAddress,
  payForInteractionLastAddress,
  SOCIAL_PAYMENT_POST_RULE_READ_ABI,
  type SocialPaymentPostRuleContext
} from "@/helpers/socialPaymentPostRule";

const lensPublicClient = createPublicClient({
  chain: CHAIN,
  transport: getRpc()
});

const PAY_FOR_INTERACTION_ABI = [
  {
    inputs: [
      { name: "feed", type: "address" },
      { name: "configSalt", type: "bytes32" },
      { name: "entityId", type: "uint256" },
      { name: "actionType", type: "uint8" },
      { name: "account", type: "address" }
    ],
    name: "payForInteraction",
    outputs: [],
    stateMutability: "payable",
    type: "function"
  }
] as const;

const PAY_FOR_INTERACTION_WITH_GROUP_ABI = [
  {
    inputs: [
      { name: "feed", type: "address" },
      { name: "configSalt", type: "bytes32" },
      { name: "entityId", type: "uint256" },
      { name: "actionType", type: "uint8" },
      { name: "account", type: "address" },
      { name: "group", type: "address" }
    ],
    name: "payForInteraction",
    outputs: [],
    stateMutability: "payable",
    type: "function"
  }
] as const;

export const readSocialPaymentPostRuleHasPrepaid = async (
  context: SocialPaymentPostRuleContext,
  payer: Address
): Promise<boolean> => {
  if (context.feedAddress.toLowerCase() === zeroAddress) {
    return false;
  }

  return lensPublicClient.readContract({
    abi: SOCIAL_PAYMENT_POST_RULE_READ_ABI,
    address: context.ruleAddress,
    args: [
      context.feedAddress,
      context.configSalt,
      context.rootPostId,
      payer,
      context.actionType
    ],
    functionName: "hasPrepaid"
  });
};

export const assertSocialPaymentPostRuleConfigured = async (
  context: SocialPaymentPostRuleContext,
  payer: Address
): Promise<void> => {
  if (!canPrepaidOriginalPostOnFeed(context.feedAddress)) {
    const error = new Error(
      "Original post prepaid requires a Lens feed address"
    );
    console.error("[Hey PostRule] payForInteraction skipped zero feed", {
      actionType: context.actionType,
      configSalt: formatConfigSaltForLog(context.configSalt),
      feed: context.feedAddress,
      payer,
      rootPostId: context.rootPostId.toString(),
      ruleAddress: context.ruleAddress,
      ruleId: context.ruleId
    });
    throw error;
  }

  const feeWei = getSocialPaymentPostRuleFeeWei(context);
  const group = parseSocialPaymentGroupAddress(context.group);
  const lastAddress = payForInteractionLastAddress(context);

  try {
    if (group) {
      await lensPublicClient.simulateContract({
        abi: PAY_FOR_INTERACTION_WITH_GROUP_ABI,
        account: payer,
        address: context.ruleAddress,
        args: [
          context.feedAddress,
          context.configSalt,
          context.rootPostId,
          context.actionType,
          lastAddress,
          group
        ],
        functionName: "payForInteraction",
        value: feeWei
      });
      return;
    }

    await lensPublicClient.simulateContract({
      abi: PAY_FOR_INTERACTION_ABI,
      account: payer,
      address: context.ruleAddress,
      args: [
        context.feedAddress,
        context.configSalt,
        context.rootPostId,
        context.actionType,
        lastAddress
      ],
      functionName: "payForInteraction",
      value: feeWei
    });
  } catch (error) {
    console.error("[Hey PostRule] payForInteraction simulation failed", {
      actionType: context.actionType,
      configSalt: formatConfigSaltForLog(context.configSalt),
      feed: context.feedAddress,
      payer,
      rootPostId: context.rootPostId.toString(),
      ruleAddress: context.ruleAddress,
      ruleId: context.ruleId,
      ...formatUnknownErrorForLog(error)
    });
    throw error;
  }
};
