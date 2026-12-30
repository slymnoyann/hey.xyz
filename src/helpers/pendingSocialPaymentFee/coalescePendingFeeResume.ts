import type { PendingSocialPaymentFeeRecord } from "@/store/persisted/usePendingSocialPaymentFeeStore";

const inFlightResumes = new Map<string, Promise<unknown>>();

export const resolvePendingFeeResumeCoalesceKey = (
  record: Pick<
    PendingSocialPaymentFeeRecord,
    "createPostTxHash" | "heyReceiptPostId" | "postId"
  >
): string => {
  if (record.createPostTxHash) {
    return `tx:${record.createPostTxHash.toLowerCase()}`;
  }

  if (record.heyReceiptPostId) {
    return `receipt:${record.heyReceiptPostId.toLowerCase()}`;
  }

  return `post:${record.postId.toLowerCase()}`;
};

export const isPendingFeeResumeInFlight = (coalesceKey: string): boolean =>
  inFlightResumes.has(coalesceKey);

export const coalescePendingFeeResume = <T>(
  coalesceKey: string,
  run: () => Promise<T>
): Promise<T> => {
  const existing = inFlightResumes.get(coalesceKey) as Promise<T> | undefined;

  if (existing) {
    return existing;
  }

  const promise = run().finally(() => {
    if (inFlightResumes.get(coalesceKey) === promise) {
      inFlightResumes.delete(coalesceKey);
    }
  });

  inFlightResumes.set(coalesceKey, promise);
  return promise;
};
