import type { Address } from "viem";
import type { PendingSocialPaymentFeeFailureReason } from "@/helpers/pendingSocialPaymentFee/pendingFeeFailureReason";
import type { SocialPaymentActionType } from "@/helpers/socialPaymentActionTypes";
import { upsertPendingSocialPaymentFee } from "@/store/persisted/usePendingSocialPaymentFeeStore";

interface RegisterPublishFeePendingInput {
  action: SocialPaymentActionType;
  createPostTxHash: string;
  failureReason: PendingSocialPaymentFeeFailureReason;
  feeLabel: string;
  feedAddress?: Address;
  lensAccountAddress: Address;
  originalAuthor?: Address;
  postId: string;
  publicationContext: "createPost" | "repost";
}

export const registerPublishFeePending = (
  input: RegisterPublishFeePendingInput
): void => {
  upsertPendingSocialPaymentFee({
    action: input.action,
    createPostTxHash: input.createPostTxHash,
    failureReason: input.failureReason,
    feedAddress: input.feedAddress,
    feeLabel: input.feeLabel,
    heyReceiptPostId: input.postId,
    lensAccountAddress: input.lensAccountAddress,
    originalAuthor: input.originalAuthor,
    postId: input.postId,
    publicationContext: input.publicationContext,
    status: "awaiting_retry"
  });
};
