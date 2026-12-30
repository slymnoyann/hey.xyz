import {
  type Address,
  decodeFunctionData,
  encodeFunctionData,
  type Hex
} from "viem";
import { CREATE_POST_ABI } from "@/helpers/createPostAbi";
import {
  buildSocialPaymentPostRuleParams,
  SOCIAL_PAYMENT_POST_RULE_ZERO_CONFIG_SALT,
  type SocialPaymentPostRuleContext
} from "@/helpers/socialPaymentPostRule";

const PROCESS_CREATE_POST_SELECTOR = "0x2194fb46" as Hex;

const buildSocialPaymentRuleChange = (context: {
  group?: Address;
  ruleAddress: Address;
}) => {
  const params = buildSocialPaymentPostRuleParams(
    context.group ? { group: context.group } : undefined
  );

  return {
    configSalt: SOCIAL_PAYMENT_POST_RULE_ZERO_CONFIG_SALT,
    configurationChanges: {
      configure: true,
      ruleParams: params.flatMap((param) =>
        param.raw?.key && param.raw.data
          ? [{ key: param.raw.key as Hex, value: param.raw.data as Hex }]
          : []
      )
    },
    ruleAddress: context.ruleAddress,
    selectorChanges: [
      {
        enabled: true,
        isRequired: true,
        ruleSelector: PROCESS_CREATE_POST_SELECTOR
      }
    ]
  };
};

export const injectSocialPaymentPostRuleIntoCreatePostCalldata = (
  data: Hex,
  context: Pick<SocialPaymentPostRuleContext, "group" | "ruleAddress">
): Hex => {
  const decoded = decodeFunctionData({
    abi: CREATE_POST_ABI,
    data
  });

  if (decoded.functionName !== "createPost") {
    return data;
  }

  const [
    postParams,
    customParams,
    feedRulesParams,
    rootPostRulesParams,
    quotedPostRulesParams
  ] = decoded.args;
  const ruleAddress = context.ruleAddress;
  const alreadyAttached = postParams.ruleChanges.some(
    (change) => change.ruleAddress.toLowerCase() === ruleAddress.toLowerCase()
  );

  if (alreadyAttached) {
    return data;
  }

  return encodeFunctionData({
    abi: CREATE_POST_ABI,
    args: [
      {
        ...postParams,
        ruleChanges: [
          ...postParams.ruleChanges,
          buildSocialPaymentRuleChange(context)
        ]
      },
      customParams,
      feedRulesParams,
      rootPostRulesParams,
      quotedPostRulesParams
    ],
    functionName: "createPost"
  });
};
