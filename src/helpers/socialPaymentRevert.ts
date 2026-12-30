import type { Hex } from "viem";
import { decodeErrorResult, parseAbi, toFunctionSelector } from "viem";
import {
  decodeRevertReasonLabel,
  findRevertDataHex
} from "@/helpers/evmRevertExplanation";

/**
 * Errors a Social Payment fee batch can surface, in one ABI so a revert can be
 * named instead of being reported as an opaque selector.
 */
const SOCIAL_PAYMENT_REVERT_ABI = parseAbi([
  "error DoesNotExist()",
  "error NotAllowed()",
  "error AlreadyExists()",
  "error AlreadyExecuted()",
  "error AlreadyPaid()",
  "error AlreadyPrepaid()",
  "error InvalidParameter()",
  "error InvalidMsgSender()",
  "error UnexpectedContractImpl()",
  "error RedundantStateChange()",
  "error Disabled()",
  "error EnforcedPause()",
  "error ExpectedPause()",
  "error ReentrancyGuardReentrantCall()",
  "error OwnableUnauthorizedAccount(address account)",
  "error InvalidActionType(uint8 actionType)",
  "error ZeroAddress()",
  "error MissingParam(bytes32 key)",
  "error WrongValue(uint256 sent, uint256 expected)",
  "error NativeTransferFailed(address recipient, uint256 amount)",
  "error RescueExceedsBalance(uint256 balanceWei, uint256 requestedWei)",
  "error DirectNativeTransfersDisabled()",
  "error FeedNotWhitelisted(address feed)"
]);

/**
 * Labels that must not stop a send: the send path already recovers from them
 * (duplicate configure falls back to execute-only), and the simulation can
 * disagree with the live state.
 */
const NON_BLOCKING_REVERT_LABELS = new Set([
  "ConfigureCallReverted",
  "InvalidParameter",
  "RequiredRuleReverted"
]);

/**
 * Deterministic reverts no retry can fix: the publication tree, the fee amount,
 * or the caller identity is wrong on-chain.
 */
const PERMANENT_REVERT_LABELS = new Set([
  "DoesNotExist",
  "ZeroAddress",
  "FeedNotWhitelisted",
  "InvalidActionType",
  "MissingParam",
  "Disabled",
  "EnforcedPause",
  "NotAllowed",
  "InvalidMsgSender",
  "DirectNativeTransfersDisabled",
  "WrongValue",
  "NativeTransferFailed"
]);

/**
 * Labels meaning the fee is not owed any more, so the pending record can be
 * dropped instead of retried forever.
 */
const UNPAYABLE_REVERT_LABELS = new Set([
  "DoesNotExist",
  "ZeroAddress",
  "FeedNotWhitelisted"
]);

const REVERT_NOTES: Record<string, string> = {
  DirectNativeTransfersDisabled:
    "DirectNativeTransfersDisabled(): the module rejects plain GHO transfers.",
  Disabled: "Disabled(): the Action Hub has this post action disabled.",
  DoesNotExist:
    "DoesNotExist(): the feed does not know this post id. SocialPaymentAction pays the thread root, so a deleted root makes the fee unpayable — nothing is owed.",
  EnforcedPause: "EnforcedPause(): the module is paused.",
  FeedNotWhitelisted:
    "FeedNotWhitelisted(): the module whitelists feeds and this one is not on the list.",
  InvalidActionType:
    "InvalidActionType(): ACTION_TYPE is outside POST/COMMENT/REPOST/QUOTE.",
  InvalidMsgSender:
    "InvalidMsgSender(): the Social Payment module only accepts calls routed through the Lens Action Hub.",
  MissingParam:
    "MissingParam(): the ACTION_TYPE key was absent from the batch params.",
  NativeTransferFailed:
    "NativeTransferFailed(): the module could not forward GHO to the author or treasury.",
  NotAllowed:
    "NotAllowed(): the Lens account rejected msg.sender. The signer must be the account owner or an authorised account manager.",
  RedundantStateChange:
    "RedundantStateChange(): the Action Hub already has this action in the requested state.",
  WrongValue:
    "WrongValue(): msg.value does not match the module fee table. Check socialPaymentActionTypes against the deployed module (comment 0.02, post 0.03, repost 0.01, quote 0.03 GHO)."
};

/** Revert payloads that mean "this fee was already settled" rather than "retry". */
const ALREADY_SETTLED_REVERT_LABELS: ReadonlySet<string> = new Set([
  "AlreadyExecuted",
  "AlreadyPaid",
  "AlreadyPrepaid",
  "AlreadyExists"
]);

const ALREADY_SETTLED_REVERT_SELECTORS: ReadonlySet<string> = new Set(
  [
    "AlreadyExecuted()",
    "AlreadyPaid()",
    "AlreadyPrepaid()",
    "AlreadyExists()"
  ].map((signature) => toFunctionSelector(signature).toLowerCase())
);

export interface DecodedSocialPaymentRevert {
  /** Arguments of the custom error, when ABI-decoded. */
  args?: readonly unknown[];
  /** False when the send path already knows how to recover from this revert. */
  blocksSend: boolean;
  label: string;
  note?: string;
  selector: Hex;
}

const selectorFromData = (data: Hex): Hex =>
  data.slice(0, 10).toLowerCase() as Hex;

/**
 * Names a revert from the Social Payment call graph. Falls back to the shared
 * Lens revert notes so unknown selectors still carry context.
 */
export const decodeSocialPaymentRevert = (
  error: unknown
): DecodedSocialPaymentRevert | null => {
  const revertData = findRevertDataHex(error);

  if (!revertData) {
    return null;
  }

  const selector = selectorFromData(revertData as Hex);

  try {
    const decoded = decodeErrorResult({
      abi: SOCIAL_PAYMENT_REVERT_ABI,
      data: revertData as Hex
    });
    const label = decoded.errorName;
    const note = REVERT_NOTES[label];

    return {
      args: decoded.args,
      blocksSend:
        !NON_BLOCKING_REVERT_LABELS.has(label) &&
        PERMANENT_REVERT_LABELS.has(label),
      label,
      note,
      selector
    };
  } catch {
    const legacyLabel = decodeRevertReasonLabel(error);

    return {
      blocksSend: false,
      label: legacyLabel ?? "unknown",
      selector
    };
  }
};

/** True when the decoded revert can never succeed on a retry. */
export const isPermanentSocialPaymentRevert = (label: string): boolean =>
  PERMANENT_REVERT_LABELS.has(label);

/** True when the decoded revert means the fee is no longer owed. */
export const isUnpayableSocialPaymentRevert = (label: string): boolean =>
  UNPAYABLE_REVERT_LABELS.has(label);

/** True when a revert selector or decoded label reports an already settled fee. */
export const isAlreadySettledRevert = (error: unknown): boolean => {
  const revertData = findRevertDataHex(error);

  if (
    revertData &&
    ALREADY_SETTLED_REVERT_SELECTORS.has(revertData.slice(0, 10).toLowerCase())
  ) {
    return true;
  }

  const decoded = decodeSocialPaymentRevert(error);

  return decoded !== null && ALREADY_SETTLED_REVERT_LABELS.has(decoded.label);
};
