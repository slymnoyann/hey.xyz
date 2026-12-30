import {
  type Address,
  encodeAbiParameters,
  type Hex,
  isAddress,
  keccak256,
  stringToBytes
} from "npm:viem@2.21.54";
import { SOCIAL_PAYMENT_POST_RULE } from "./heyLensConstants.ts";

const SOCIAL_PAYMENT_POST_RULE_PREPAID_TTL_SECONDS = 600;

const PARAM__REPLIES_RESTRICTED =
  "0x4ce0155a596c1a9d5bcefb32cdbf357c849ac621a9b91d222b367cf53fe79a6f" as Hex;
const PARAM__REPOSTS_RESTRICTED =
  "0x4888fd5474d5999daba89bdcba85aa57b7a2ed60bdcccee0a949f2da51050bbd" as Hex;
const PARAM__QUOTES_RESTRICTED =
  "0x323cbd3bdd5537df3af23e8d4c6c6bb31c9fa33346759abf247f998a32cda0a2" as Hex;
const PARAM__POSTS_RESTRICTED = keccak256(
  stringToBytes("lens.param.postsRestricted")
) as Hex;
const PARAM__PREPAID_TTL_SECONDS = keccak256(
  stringToBytes("lens.param.prepaidTtlSeconds")
) as Hex;
const PARAM__GROUP = keccak256(stringToBytes("lens.param.group")) as Hex;

const encodeBool = (value: boolean): Hex =>
  encodeAbiParameters([{ type: "bool" }], [value]);

const encodeUint256 = (value: bigint): Hex =>
  encodeAbiParameters([{ type: "uint256" }], [value]);

const encodeAddress = (value: Address): Hex =>
  encodeAbiParameters([{ type: "address" }], [value]);

const buildRuleParam = (key: Hex, data: Hex) => ({
  raw: { data, key }
});

export const buildSocialPaymentPostRuleParams = (options?: {
  group?: Address;
}) => {
  const params = [
    buildRuleParam(
      PARAM__PREPAID_TTL_SECONDS,
      encodeUint256(BigInt(SOCIAL_PAYMENT_POST_RULE_PREPAID_TTL_SECONDS))
    ),
    buildRuleParam(PARAM__POSTS_RESTRICTED, encodeBool(true)),
    buildRuleParam(PARAM__REPLIES_RESTRICTED, encodeBool(true)),
    buildRuleParam(PARAM__REPOSTS_RESTRICTED, encodeBool(true)),
    buildRuleParam(PARAM__QUOTES_RESTRICTED, encodeBool(true))
  ];

  if (options?.group && isAddress(options.group)) {
    params.push(buildRuleParam(PARAM__GROUP, encodeAddress(options.group)));
  }

  return params;
};

export const buildSocialPaymentPostRuleAttachConfig = (options?: {
  group?: Address;
}) => ({
  address: SOCIAL_PAYMENT_POST_RULE,
  executeOn: ["CREATING_POST"] as const,
  params: buildSocialPaymentPostRuleParams(options)
});
