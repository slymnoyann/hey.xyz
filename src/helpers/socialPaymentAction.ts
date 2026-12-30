import {
  type Address,
  encodeAbiParameters,
  type Hex,
  keccak256,
  stringToBytes
} from "viem";
import {
  SOCIAL_PAYMENT_ACTION_READ_ABI,
  SOCIAL_PAYMENT_AUTHOR_EARNINGS_READ_ABI
} from "@/helpers/socialPaymentActionAbi";
import {
  getSocialPaymentPostRuleV2FeeWei,
  getSocialPaymentTotalFee,
  SOCIAL_PAYMENT_FEE_WEI,
  SOCIAL_PAYMENT_POST_RULE_V2_FEE_WEI,
  type SocialPaymentActionType as SocialPaymentActionKind,
  SocialPaymentActionType
} from "@/helpers/socialPaymentActionTypes";

export {
  getSocialPaymentPostRuleV2FeeWei,
  getSocialPaymentTotalFee,
  SOCIAL_PAYMENT_ACTION_READ_ABI,
  SOCIAL_PAYMENT_AUTHOR_EARNINGS_READ_ABI,
  SOCIAL_PAYMENT_FEE_WEI,
  SOCIAL_PAYMENT_POST_RULE_V2_FEE_WEI,
  SocialPaymentActionType
};

/**
 * Lens minimum request bodies for unknown Social Payment post action (`CONTRACTS.socialPaymentAction`):
 *
 * configurePostAction: `{ post: PostId!, params: { unknown: UnknownActionConfigInput } }`
 *   `unknown.params[]` uses `AnyKeyValueInput` shape `{ raw: { key: bytes32, data: hex } }` (see `buildSocialPaymentActionConfig`).
 *
 * executePostAction: `{ post: PostId!, action: { unknown: UnknownActionExecuteInput } }`
 *   `unknown.params[]` uses `RawKeyValueInput`: `{ key, data }` (see `buildExecutePostActionRequest`).
 *
 * enablePostAction exists in the schema as `{ post, action: { unknown: { address, params } } }` with the same unknown config
 * shape as configure; the publish fee pipeline does not call it because Lens often returns failing sims while Hub-only flow works.
 */

const KEY_ACTION_TYPE = keccak256(stringToBytes("ACTION_TYPE")) as Hex;
const KEY_ORIGINAL_AUTHOR = keccak256(stringToBytes("ORIGINAL_AUTHOR")) as Hex;

const encodeUint8 = (value: number): Hex =>
  encodeAbiParameters([{ type: "uint8" }], [value]);

const encodeAddr = (value: Address): Hex =>
  encodeAbiParameters([{ type: "address" }], [value]);

/** KeyValue params for `UnknownActionExecuteInput` — matches on-chain `KeyValue` decode. */
export const buildSocialPaymentRawParams = (
  actionType: SocialPaymentActionKind,
  originalAuthor?: Address
): Array<{ key: Hex; data: Hex }> => {
  const params: Array<{ key: Hex; data: Hex }> = [
    { data: encodeUint8(actionType), key: KEY_ACTION_TYPE }
  ];
  if (originalAuthor !== undefined) {
    params.push({
      data: encodeAddr(originalAuthor),
      key: KEY_ORIGINAL_AUTHOR
    });
  }
  return params;
};
