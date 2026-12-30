import {
  markPendingSocialPaymentFeeAwaitingRetry,
  pendingSocialPaymentFeeStore
} from "@/store/persisted/usePendingSocialPaymentFeeStore";

export const markPendingFeesUserAbandoned = (): void => {
  const { pendingByPostId } = pendingSocialPaymentFeeStore.getState();
  let newlyAbandoned = false;

  for (const record of Object.values(pendingByPostId)) {
    if (record.status !== "processing") {
      continue;
    }

    markPendingSocialPaymentFeeAwaitingRetry(record.postId, "user_abandoned");
    newlyAbandoned = true;
  }

  if (!newlyAbandoned) {
    return;
  }
};
