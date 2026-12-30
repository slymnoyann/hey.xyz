export const FEE_RETRY_ROLLBACK_MS = 7 * 24 * 60 * 60 * 1000;

const pendingRollbacks = new Map<string, ReturnType<typeof setTimeout>>();

export const schedulePendingFeeRollback = (
  postId: string,
  rollback: () => void | Promise<void>
): void => {
  clearPendingFeeRollback(postId);

  const timer = setTimeout(() => {
    pendingRollbacks.delete(postId);
    void rollback();
  }, FEE_RETRY_ROLLBACK_MS);

  pendingRollbacks.set(postId, timer);
};

export const clearPendingFeeRollback = (postId: string): void => {
  const timer = pendingRollbacks.get(postId);
  if (!timer) {
    return;
  }

  clearTimeout(timer);
  pendingRollbacks.delete(postId);
};
