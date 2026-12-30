import {
  type Address,
  encodeAbiParameters,
  encodeFunctionData,
  type Hex,
  isAddress,
  keccak256,
  stringToBytes,
  zeroAddress
} from "viem";
import { HEY_TREASURY, LENS_GLOBAL_FEED } from "@/data/constants";
import { CONTRACTS } from "@/data/contracts";
import {
  assertValidConfigSalt,
  resolveConfigSaltFromPostRule
} from "@/helpers/lensPostRuleConfigSalt";
import {
  getSocialPaymentPostRuleV2FeeWei,
  getSocialPaymentTotalFee,
  SocialPaymentActionType,
  type SocialPaymentActionType as SocialPaymentFeeKind
} from "@/helpers/socialPaymentActionTypes";
import { tryPublicationIdToBigInt } from "@/helpers/socialPaymentFeeOnChainReads";
import {
  findSocialPaymentPostRule,
  hasSocialPaymentPostRuleOnPostOrRoot,
  isSocialPaymentPostRule,
  isSocialPaymentPostRuleV2Address,
  type PostSocialPaymentRuleLookup,
  type PostSocialPaymentRuleResolveInput,
  resolveSocialPaymentPostRuleAnchor,
  resolveSocialPaymentPostRuleRoot
} from "@/helpers/socialPaymentPostRuleLookup";
import {
  type PostFragment,
  PostRuleExecuteOn,
  type PostRuleFragment,
  type PostRulesProcessingParams,
  type UnknownPostRuleConfig
} from "@/indexer/generated";

export {
  findSocialPaymentPostRule,
  hasSocialPaymentPostRuleOnPostOrRoot,
  isSocialPaymentPostRule,
  isSocialPaymentPostRuleV2Address,
  resolveSocialPaymentPostRuleAnchor,
  resolveSocialPaymentPostRuleRoot
};
export type { PostSocialPaymentRuleLookup, PostSocialPaymentRuleResolveInput };

const SOCIAL_PAYMENT_POST_RULE_PREPAID_TTL_SECONDS = 600;

export const SOCIAL_PAYMENT_POST_RULE_ZERO_CONFIG_SALT =
  "0x0000000000000000000000000000000000000000000000000000000000000000" as Hex;

const SOCIAL_PAYMENT_POST_RULE_ORIGINAL_POST_ENTITY_ID = 0n;

const PARAM__REPLIES_RESTRICTED =
  "0x4ce0155a596c1a9d5bcefb32cdbf357c849ac621a9b91d222b367cf53fe79a6f" as Hex;
const PARAM__REPOSTS_RESTRICTED =
  "0x4888fd5474d5999daba89bdcba85aa57b7a2ed60bdcccee0a949f2da51050bbd" as Hex;
const PARAM__QUOTES_RESTRICTED =
  "0x323cbd3bdd5537df3af23e8d4c6c6bb31c9fa33346759abf247f998a32cda0a2" as Hex;
const PARAM__POSTS_RESTRICTED = keccak256(
  stringToBytes("lens.param.postsRestricted")
) as Hex;
const PARAM__GROUP = keccak256(stringToBytes("lens.param.group")) as Hex;
const PARAM__PREPAID_TTL_SECONDS = keccak256(
  stringToBytes("lens.param.prepaidTtlSeconds")
) as Hex;

export const SOCIAL_PAYMENT_POST_RULE_READ_ABI = [
  {
    inputs: [
      { name: "feed", type: "address" },
      { name: "configSalt", type: "bytes32" },
      { name: "entityId", type: "uint256" },
      { name: "account", type: "address" },
      { name: "actionType", type: "uint8" }
    ],
    name: "hasPrepaid",
    outputs: [{ type: "bool" }],
    stateMutability: "view",
    type: "function"
  }
] as const;

const PAY_FOR_INTERACTION_ABI = {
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
} as const;

const PAY_FOR_INTERACTION_WITH_GROUP_ABI = {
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
} as const;

export interface SocialPaymentPostRuleContext {
  account: Address;
  actionType: SocialPaymentFeeKind;
  configSalt: Hex;
  feedAddress: Address;
  /** Group contract when posting to a group feed — required for V2 group splits. */
  group?: Address;
  payoutAuthor: Address;
  rootPostId: bigint;
  ruleAddress: Address;
  ruleId: string;
}

const encodeBool = (value: boolean): Hex =>
  encodeAbiParameters([{ type: "bool" }], [value]);

const encodeAddress = (value: Address): Hex =>
  encodeAbiParameters([{ type: "address" }], [value]);

const encodeUint256 = (value: bigint): Hex =>
  encodeAbiParameters([{ type: "uint256" }], [value]);

const buildRuleParam = (key: Hex, data: Hex) => ({
  raw: { data, key }
});

const ruleIdToConfigSalt = (
  rule: Pick<PostRuleFragment, "id"> & Partial<Pick<PostRuleFragment, "config">>
): Hex => {
  const configSalt = resolveConfigSaltFromPostRule(rule);
  if (!configSalt) {
    throw new Error(
      `Could not resolve configSalt from post rule id ${String(rule.id)}`
    );
  }
  assertValidConfigSalt(configSalt, String(rule.id));
  return configSalt;
};

export const buildSocialPaymentPostRuleParams = (options?: {
  group?: Address;
  prepaidTtlSeconds?: number;
  postsRestricted?: boolean;
  quotesRestricted?: boolean;
  repliesRestricted?: boolean;
  repostsRestricted?: boolean;
}) => {
  const params = [
    buildRuleParam(
      PARAM__PREPAID_TTL_SECONDS,
      encodeUint256(
        BigInt(
          options?.prepaidTtlSeconds ??
            SOCIAL_PAYMENT_POST_RULE_PREPAID_TTL_SECONDS
        )
      )
    ),
    buildRuleParam(
      PARAM__POSTS_RESTRICTED,
      encodeBool(options?.postsRestricted ?? true)
    ),
    buildRuleParam(
      PARAM__REPLIES_RESTRICTED,
      encodeBool(options?.repliesRestricted ?? true)
    ),
    buildRuleParam(
      PARAM__REPOSTS_RESTRICTED,
      encodeBool(options?.repostsRestricted ?? true)
    ),
    buildRuleParam(
      PARAM__QUOTES_RESTRICTED,
      encodeBool(options?.quotesRestricted ?? true)
    )
  ];

  if (options?.group && isAddress(options.group)) {
    params.push(buildRuleParam(PARAM__GROUP, encodeAddress(options.group)));
  }

  return params;
};

export const buildSocialPaymentPostRuleAttachConfig = (options?: {
  group?: Address;
}): UnknownPostRuleConfig => ({
  address: CONTRACTS.socialPaymentPostRule,
  executeOn: [PostRuleExecuteOn.CreatingPost],
  params: buildSocialPaymentPostRuleParams(options)
});

export const parseSocialPaymentGroupAddress = (
  value?: string | null
): Address | undefined => {
  if (typeof value !== "string" || !isAddress(value)) {
    return undefined;
  }

  return value as Address;
};

export const readSocialPaymentGroupAddressFromPost = (
  post: unknown
): Address | undefined => {
  if (!post || typeof post !== "object" || !("feed" in post)) {
    return undefined;
  }

  const feed = (
    post as {
      feed?: { group?: { address?: string | null } | null } | null;
    }
  ).feed;

  return parseSocialPaymentGroupAddress(feed?.group?.address);
};

const readSocialPaymentGroupAddressFromRuleParams = (
  params?: Array<{ raw?: { data?: string | null; key?: string | null } | null }>
): Address | undefined => {
  if (!params?.length) {
    return undefined;
  }

  const groupKey = PARAM__GROUP.toLowerCase();

  for (const param of params) {
    const key = param.raw?.key;
    const data = param.raw?.data;

    if (typeof key !== "string" || key.toLowerCase() !== groupKey) {
      continue;
    }

    if (typeof data !== "string" || data.length < 42) {
      continue;
    }

    return parseSocialPaymentGroupAddress(`0x${data.slice(-40)}`);
  }

  return undefined;
};

export const readSocialPaymentGroupAddressFromCreatePostRequest = (
  request: unknown
): Address | undefined => {
  if (!request || typeof request !== "object" || !("rules" in request)) {
    return undefined;
  }

  const required = (
    request as {
      rules?: {
        required?: Array<{
          unknownRule?: {
            params?: Array<{
              raw?: { data?: string | null; key?: string | null } | null;
            }>;
          };
        }>;
      };
    }
  ).rules?.required;

  if (!required?.length) {
    return undefined;
  }

  for (const rule of required) {
    const group = readSocialPaymentGroupAddressFromRuleParams(
      rule.unknownRule?.params
    );

    if (group) {
      return group;
    }
  }

  return undefined;
};

export const isV2OriginalPostRuleContext = (
  context:
    | Pick<SocialPaymentPostRuleContext, "actionType" | "ruleAddress">
    | null
    | undefined
): boolean =>
  Boolean(
    context &&
      isSocialPaymentPostRuleV2Address(context.ruleAddress) &&
      context.actionType === SocialPaymentActionType.POST
  );

export const canPrepaidOriginalPostOnFeed = (
  feed: Address | null | undefined
): boolean =>
  typeof feed === "string" &&
  isAddress(feed) &&
  feed.toLowerCase() !== zeroAddress.toLowerCase();

export const buildPostRulesProcessingParams = (
  ruleId: string
): PostRulesProcessingParams[] => {
  if (!ruleId) {
    return [];
  }

  return [
    {
      unknownRule: {
        id: ruleId
      }
    }
  ];
};

export const payForInteractionLastAddress = (
  context: Pick<
    SocialPaymentPostRuleContext,
    "account" | "payoutAuthor" | "ruleAddress"
  >
): Address =>
  isSocialPaymentPostRuleV2Address(context.ruleAddress)
    ? context.account
    : context.payoutAuthor;

export const encodePayForInteraction = (input: {
  actionType: SocialPaymentFeeKind;
  configSalt: Hex;
  feed: Address;
  group?: Address | null;
  lastAddress: Address;
  rootPostId: bigint;
}): Hex => {
  const group = parseSocialPaymentGroupAddress(input.group);
  if (group) {
    return encodeFunctionData({
      abi: [PAY_FOR_INTERACTION_WITH_GROUP_ABI],
      args: [
        input.feed,
        input.configSalt,
        input.rootPostId,
        input.actionType,
        input.lastAddress,
        group
      ],
      functionName: "payForInteraction"
    });
  }

  return encodeFunctionData({
    abi: [PAY_FOR_INTERACTION_ABI],
    args: [
      input.feed,
      input.configSalt,
      input.rootPostId,
      input.actionType,
      input.lastAddress
    ],
    functionName: "payForInteraction"
  });
};

export const getSocialPaymentPostRuleFeeWei = (
  context:
    | SocialPaymentFeeKind
    | Pick<SocialPaymentPostRuleContext, "actionType" | "ruleAddress">
): bigint => {
  if (typeof context === "number") {
    return getSocialPaymentTotalFee(context);
  }

  if (isSocialPaymentPostRuleV2Address(context.ruleAddress)) {
    return getSocialPaymentPostRuleV2FeeWei();
  }

  return getSocialPaymentTotalFee(context.actionType);
};

/** Publication id where the post rule was configured (Lens `processCreatePost` rootPostId). */
const socialPaymentPostRuleRootPostIdFromPublication = (
  post: Pick<PostFragment, "id">
): bigint | null => tryPublicationIdToBigInt(post.id);

type SocialPaymentPayoutTarget = {
  author?: { address?: string | null } | null;
  root?: { author?: { address?: string | null } | null } | null;
};

/**
 * Author who receives COMMENT / REPOST / QT author share.
 * Always prefers the thread root author so replies to comments pay the
 * original post author (Action Hub `originalAuthor` / Post Rule `payoutAuthor`).
 */
export const resolveSocialPaymentPayoutAuthor = (
  targetPost: SocialPaymentPayoutTarget | null | undefined
): Address | null => {
  if (!targetPost) {
    return null;
  }

  const rootAddress = targetPost.root?.author?.address;
  if (typeof rootAddress === "string" && isAddress(rootAddress)) {
    return rootAddress as Address;
  }

  const authorAddress = targetPost.author?.address;
  if (typeof authorAddress === "string" && isAddress(authorAddress)) {
    return authorAddress as Address;
  }

  return null;
};

/**
 * When the payer is the root author (self-interaction on own post), send the
 * author share to the Hey treasury instead of paying yourself.
 * V1 `payForInteraction` last arg only — V2 redirects on-chain.
 */
export const redirectSelfPayoutToTreasury = (
  payoutAuthor: Address | null,
  payerAddress?: string | null
): Address | null => {
  if (!payoutAuthor) {
    return null;
  }

  if (
    typeof payerAddress !== "string" ||
    !isAddress(payerAddress) ||
    payoutAuthor.toLowerCase() !== payerAddress.toLowerCase()
  ) {
    return payoutAuthor;
  }

  if (!isAddress(HEY_TREASURY)) {
    return payoutAuthor;
  }

  return HEY_TREASURY as Address;
};

export const resolveSocialPaymentPayoutAuthorForPayer = (
  targetPost: SocialPaymentPayoutTarget | null | undefined,
  payerAddress?: string | null
): Address | null =>
  redirectSelfPayoutToTreasury(
    resolveSocialPaymentPayoutAuthor(targetPost),
    payerAddress
  );

export const getOriginalPostSocialPaymentRuleContext = (
  feedAddress: Address | null | undefined,
  account: Address,
  group?: Address | null
): SocialPaymentPostRuleContext | null => {
  if (!isAddress(account)) {
    return null;
  }

  const feed =
    typeof feedAddress === "string" &&
    isAddress(feedAddress) &&
    feedAddress.toLowerCase() !== zeroAddress.toLowerCase()
      ? feedAddress
      : LENS_GLOBAL_FEED;

  return {
    account,
    actionType: SocialPaymentActionType.POST,
    configSalt: SOCIAL_PAYMENT_POST_RULE_ZERO_CONFIG_SALT,
    feedAddress: feed,
    group: parseSocialPaymentGroupAddress(group) ?? undefined,
    payoutAuthor: account,
    rootPostId: SOCIAL_PAYMENT_POST_RULE_ORIGINAL_POST_ENTITY_ID,
    ruleAddress: CONTRACTS.socialPaymentPostRule,
    ruleId: ""
  };
};

export const getSocialPaymentRuleContext = (
  targetPost: PostFragment,
  actionType: SocialPaymentFeeKind,
  payerAddress?: string | null
): SocialPaymentPostRuleContext | null => {
  if (actionType === SocialPaymentActionType.POST) {
    const feedRaw = targetPost.feed?.address;
    const account =
      typeof payerAddress === "string" && isAddress(payerAddress)
        ? (payerAddress as Address)
        : null;

    if (!account) {
      return null;
    }

    return getOriginalPostSocialPaymentRuleContext(
      typeof feedRaw === "string" && isAddress(feedRaw)
        ? (feedRaw as Address)
        : null,
      account,
      readSocialPaymentGroupAddressFromPost(targetPost)
    );
  }

  const anchor = resolveSocialPaymentPostRuleAnchor(targetPost);
  if (!anchor) {
    return null;
  }

  const { feedPost, rule } = anchor;
  const feedRaw = feedPost.feed?.address ?? targetPost.feed?.address;
  if (typeof feedRaw !== "string" || !isAddress(feedRaw)) {
    return null;
  }

  const rootPostId = socialPaymentPostRuleRootPostIdFromPublication(feedPost);
  if (rootPostId === null) {
    return null;
  }

  const ruleAddress =
    typeof rule.address === "string" && isAddress(rule.address)
      ? (rule.address as Address)
      : null;

  if (!ruleAddress) {
    return null;
  }

  const actualPayoutAuthor = resolveSocialPaymentPayoutAuthor(targetPost);
  if (!actualPayoutAuthor) {
    return null;
  }

  const isV2 = isSocialPaymentPostRuleV2Address(ruleAddress);
  const payoutAuthor = isV2
    ? actualPayoutAuthor
    : resolveSocialPaymentPayoutAuthorForPayer(targetPost, payerAddress);

  if (!payoutAuthor) {
    return null;
  }

  const account =
    typeof payerAddress === "string" && isAddress(payerAddress)
      ? (payerAddress as Address)
      : payoutAuthor;

  return {
    account,
    actionType,
    configSalt: ruleIdToConfigSalt(rule),
    feedAddress: feedRaw as Address,
    payoutAuthor,
    rootPostId,
    ruleAddress,
    ruleId: String(rule.id)
  };
};

export { isPostInteractionValidationPermitted } from "@/helpers/isPostInteractionValidationPermitted";
