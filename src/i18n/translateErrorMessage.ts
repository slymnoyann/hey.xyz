import {
  ERRORS,
  ONCHAIN_GM_ERRORS,
  PREMIUM_ERRORS,
  WALLET_ERRORS
} from "@/data/errors";
import type { TranslationKey } from "@/i18n/createTranslator";
import { getStoredTranslator } from "@/i18n/getStoredTranslator";

const MESSAGE_TO_KEY: Record<string, TranslationKey> = {
  [ERRORS.SignWallet]: "common.errors.signWallet",
  [ERRORS.SomethingWentWrong]: "common.errors.somethingWentWrong",
  [PREMIUM_ERRORS.CANNOT_GIFT_SELF]: "premium.gift.cannotGiftSelf",
  [PREMIUM_ERRORS.NO_ACTIVE_SUBSCRIPTION]: "premium.noActiveSubscription",
  [WALLET_ERRORS.INSUFFICIENT_LENS_ACCOUNT_BALANCE]:
    "premium.insufficientLensAccountBalance",
  [WALLET_ERRORS.NO_ACTIVE_CONNECTION]:
    "common.walletErrors.noActiveConnection",
  [WALLET_ERRORS.SIGNLESS_SESSION_UNHEALTHY]:
    "common.errors.signlessSessionUnhealthy",
  [ONCHAIN_GM_ERRORS.NOT_SUPPORTED]: "common.errors.gmNotSupportedOnNetwork",
  "Add a valid video thumbnail before posting.":
    "home.composer.validation.videoThumbnail",
  "Add reaction failed": "post.actions.reactionAddFailed",
  "Chain transaction serializer unavailable":
    "common.errors.chainSerializerUnavailable",
  "Clipboard API not available": "common.clipboardUnavailable",
  "Configure post action failed": "post.feePipeline.configureFailed",
  "Could not generate thumbnails": "home.composer.thumbnail.generateFailed",
  "Delete post failed": "shared.alert.deletePost.failed",
  "Failed to upload file": "shared.post.uploadFailed",
  "Invalid session signer address": "common.errors.invalidSessionSigner",
  "Please wait for attachments to finish uploading.":
    "home.composer.validation.waitAttachmentsUpload",
  "Post not indexed yet": "post.publish.postNotIndexedYet",
  "Silent posting session key is missing. Complete setup to continue.":
    "common.errors.signlessSessionMissing",
  "Silent posting session key is not registered as an account manager.":
    "common.errors.signlessSessionNotRegistered",
  "Social payment failed": "post.feePipeline.socialPaymentFailed",
  "Social payment prepay failed": "post.feePipeline.socialPaymentFailed",
  "Some attachments failed to upload":
    "shared.post.attachmentsUploadPartialFailed",
  "Transaction reverted on-chain": "common.errors.transactionFailed",
  "Undo reaction failed": "post.actions.reactionUndoFailed",
  "Unsupported chain": "common.errors.unsupportedChain",
  "Upload timed out": "shared.post.uploadTimedOut",
  "uploadFileToIPFS failed": "common.errors.uploadToIpfsFailed",
  "Video file is empty": "home.composer.validation.videoFileEmpty",
  "Wallet account required": "common.errors.walletAccountRequired",
  "Wallet not connected": "common.errors.walletNotConnected"
};

/**
 * Node/viem gas failures arrive as free text. They mean the connected wallet —
 * not the Lens account — cannot cover network gas, so they must not reuse the
 * "top up your Lens account" copy.
 */
const MESSAGE_PATTERN_TO_KEY: Array<[RegExp, TranslationKey]> = [
  [
    /insufficient funds for gas(\s*\+\s*value)?/i,
    "post.feePipeline.gasBalanceRequired"
  ],
  [/gas required exceeds allowance/i, "post.feePipeline.gasBalanceRequired"],
  // A receipt wait that timed out is not a failed transaction: it was
  // broadcast and may still land.
  [/timed out while waiting for transaction/i, "shared.post.stillProcessing"],
  // Backend/database failures (e.g. Postgres read-only failover, PgError,
  // 502/503 upstream outages) should never leak raw SQL or server jargon.
  [
    /server error\s*-|\bpgerror\b|\bdb error\b|read-only transaction|cannot execute (update|insert|delete)\b|syntax error in tsquery|deadlock detected|too many clients|\bsqlstate\b|\bpostgres(ql)?\b|internal server error|service unavailable|bad gateway/i,
    "common.errors.temporaryServerError"
  ]
];

/**
 * Library and node errors (viem, RPC, GraphQL, minified runtime text) are not
 * copy a reader can act on. They are logged and replaced with the generic
 * message; plain sentences that happen to be unmapped still pass through.
 */
const TECHNICAL_MESSAGE_PATTERNS: RegExp[] = [
  /0x[0-9a-f]{8,}/i,
  /\b(execution reverted|revert(ed)?|nonce|calldata|abi|rpc|graphql|apollo|viem|eip-?\d+|json|status code|econn\w*|etimedout)\b/i,
  /\b(undefined|null) is not\b|is not a function|cannot read propert/i,
  /\n|Details:|Version:|Request Arguments:/
];
const TECHNICAL_MESSAGE_MAX_LENGTH = 180;

export const isTechnicalErrorMessage = (message: string): boolean =>
  message.length > TECHNICAL_MESSAGE_MAX_LENGTH ||
  TECHNICAL_MESSAGE_PATTERNS.some((pattern) => pattern.test(message));

export const translateErrorMessage = (message: string): string => {
  const key = MESSAGE_TO_KEY[message];

  if (key) {
    return getStoredTranslator()(key);
  }

  const patternMatch = MESSAGE_PATTERN_TO_KEY.find(([pattern]) =>
    pattern.test(message)
  );

  if (patternMatch) {
    return getStoredTranslator()(patternMatch[1]);
  }

  if (isTechnicalErrorMessage(message)) {
    console.warn("[Hey] technical error replaced in UI", { message });
    return getStoredTranslator()("common.errors.somethingWentWrong");
  }

  return message;
};
