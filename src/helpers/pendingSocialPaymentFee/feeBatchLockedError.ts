import { useCallback } from "react";

const FEE_BATCH_LOCKED_ERROR = "SocialPaymentFeeBatchLocked";

export const isFeeBatchLockedError = (error: unknown): boolean =>
  error instanceof Error && error.message === FEE_BATCH_LOCKED_ERROR;

export const createFeeBatchLockedError = (): Error =>
  new Error(FEE_BATCH_LOCKED_ERROR);

export const useStableSocialPaymentBatchOnError = () =>
  useCallback(() => {}, []);
