import type { Address } from "viem";
import { Localstorage } from "@/data/storage";
import type { PendingSocialPaymentFeeFailureReason } from "@/helpers/pendingSocialPaymentFee/pendingFeeFailureReason";
import {
  computePendingFeeNextRetryAt,
  shouldBackoffPendingFeeFailure
} from "@/helpers/pendingSocialPaymentFee/pendingFeeRetryBackoff";
import type { SocialPaymentActionType } from "@/helpers/socialPaymentActionTypes";
import { FEE_RETRY_ROLLBACK_MS } from "@/helpers/socialPaymentFeePendingRollback";
import { createPersistedTrackedStore } from "@/store/createTrackedStore";

type PendingSocialPaymentFeeStatus = "processing" | "awaiting_retry";

export interface PendingSocialPaymentFeeRecord {
  action: SocialPaymentActionType;
  createPostTxHash: string;
  expiresAt: number;
  failureReason?: PendingSocialPaymentFeeFailureReason;
  feeLabel: string;
  feedAddress?: Address;
  /** Hey app receipt stamp when it differs from the Lens publication id. */
  heyReceiptPostId?: string;
  lastFeeBatchTxHash?: `0x${string}`;
  lensAccountAddress: Address;
  /** Auto-resume attempts already spent on a transient failure. */
  retryCount?: number;
  /** Unix ms before which auto-resume must wait (exponential backoff). */
  nextRetryAt?: number;
  originalAuthor?: Address;
  postId: string;
  publicationContext: "createPost" | "repost";
  startedAt: number;
  status: PendingSocialPaymentFeeStatus;
}

interface PendingSocialPaymentFeeState {
  pendingByPostId: Record<string, PendingSocialPaymentFeeRecord>;
  clearPendingFee: (postId: string) => void;
  clearPendingFeesForAccount: (lensAccountAddress: Address) => void;
  getPendingForAccount: (
    lensAccountAddress: Address
  ) => PendingSocialPaymentFeeRecord[];
  hasActivePendingFee: () => boolean;
  markAwaitingRetry: (
    postId: string,
    failureReason?: PendingSocialPaymentFeeFailureReason
  ) => void;
  setFailureReason: (
    postId: string,
    failureReason: PendingSocialPaymentFeeFailureReason
  ) => void;
  setLastFeeBatchTxHash: (postId: string, txHash: `0x${string}`) => void;
  migratePendingFeePostId: (fromPostId: string, toPostId: string) => void;
  upsertPendingFee: (
    record: Omit<PendingSocialPaymentFeeRecord, "expiresAt" | "startedAt"> & {
      expiresAt?: number;
      startedAt?: number;
    }
  ) => void;
}

const normalizePostIdKey = (postId: string) => postId.toLowerCase();

const normalizeAccountKey = (address: Address) => address.toLowerCase();

const isRecordActive = (record: PendingSocialPaymentFeeRecord): boolean =>
  Date.now() <= record.expiresAt;

const {
  store: pendingSocialPaymentFeeStore,
  useStore: usePendingSocialPaymentFeeStore
} = createPersistedTrackedStore<PendingSocialPaymentFeeState>(
  (set, get) => ({
    clearPendingFee: (postId) => {
      const key = normalizePostIdKey(postId);
      set(({ pendingByPostId }) => {
        if (!pendingByPostId[key]) {
          return { pendingByPostId };
        }

        const next = { ...pendingByPostId };
        delete next[key];
        return { pendingByPostId: next };
      });
    },
    clearPendingFeesForAccount: (lensAccountAddress) => {
      const accountKey = normalizeAccountKey(lensAccountAddress);
      set(({ pendingByPostId }) => {
        const next = { ...pendingByPostId };
        for (const [postId, record] of Object.entries(next)) {
          if (normalizeAccountKey(record.lensAccountAddress) === accountKey) {
            delete next[postId];
          }
        }
        return { pendingByPostId: next };
      });
    },
    getPendingForAccount: (lensAccountAddress) => {
      const accountKey = normalizeAccountKey(lensAccountAddress);
      return Object.values(get().pendingByPostId).filter(
        (record) =>
          normalizeAccountKey(record.lensAccountAddress) === accountKey
      );
    },
    hasActivePendingFee: () =>
      Object.values(get().pendingByPostId).some(isRecordActive),
    markAwaitingRetry: (postId, failureReason) => {
      const key = normalizePostIdKey(postId);
      const now = Date.now();
      set(({ pendingByPostId }) => {
        const existing = pendingByPostId[key];
        if (!existing) {
          return { pendingByPostId };
        }

        const reason = failureReason ?? existing.failureReason;
        const retryCount = shouldBackoffPendingFeeFailure(failureReason)
          ? (existing.retryCount ?? 0) + 1
          : existing.retryCount;

        return {
          pendingByPostId: {
            ...pendingByPostId,
            [key]: {
              ...existing,
              expiresAt: now + FEE_RETRY_ROLLBACK_MS,
              failureReason: reason,
              nextRetryAt: computePendingFeeNextRetryAt(
                failureReason,
                retryCount ?? 0,
                now
              ),
              retryCount,
              status: "awaiting_retry"
            }
          }
        };
      });
    },
    migratePendingFeePostId: (fromPostId, toPostId) => {
      const fromKey = normalizePostIdKey(fromPostId);
      const toKey = normalizePostIdKey(toPostId);

      if (fromKey === toKey) {
        return;
      }

      set(({ pendingByPostId }) => {
        const existing = pendingByPostId[fromKey];

        if (!existing) {
          return { pendingByPostId };
        }

        const next = { ...pendingByPostId };
        delete next[fromKey];
        next[toKey] = {
          ...existing,
          heyReceiptPostId: existing.heyReceiptPostId ?? existing.postId,
          postId: toPostId
        };

        return { pendingByPostId: next };
      });
    },
    pendingByPostId: {},
    setFailureReason: (postId, failureReason) => {
      const key = normalizePostIdKey(postId);
      set(({ pendingByPostId }) => {
        const existing = pendingByPostId[key];
        if (!existing) {
          return { pendingByPostId };
        }

        return {
          pendingByPostId: {
            ...pendingByPostId,
            [key]: {
              ...existing,
              failureReason
            }
          }
        };
      });
    },
    setLastFeeBatchTxHash: (postId, txHash) => {
      const key = normalizePostIdKey(postId);
      set(({ pendingByPostId }) => {
        const existing = pendingByPostId[key];
        if (!existing) {
          return { pendingByPostId };
        }

        return {
          pendingByPostId: {
            ...pendingByPostId,
            [key]: {
              ...existing,
              lastFeeBatchTxHash: txHash
            }
          }
        };
      });
    },
    upsertPendingFee: (record) => {
      const key = normalizePostIdKey(record.postId);
      const now = Date.now();

      set(({ pendingByPostId }) => {
        const existing = pendingByPostId[key];
        // A new publish starts a new retry budget; re-upserting the same publish
        // must keep the attempts already spent.
        const continuesExistingPublish =
          existing?.createPostTxHash.toLowerCase() ===
          record.createPostTxHash.toLowerCase();

        return {
          pendingByPostId: {
            ...pendingByPostId,
            [key]: {
              ...record,
              expiresAt: record.expiresAt ?? now + FEE_RETRY_ROLLBACK_MS,
              nextRetryAt: continuesExistingPublish
                ? existing?.nextRetryAt
                : undefined,
              postId: record.postId,
              retryCount: continuesExistingPublish
                ? existing?.retryCount
                : undefined,
              startedAt: record.startedAt ?? existing?.startedAt ?? now
            }
          }
        };
      });
    }
  }),
  { name: Localstorage.PendingSocialPaymentFeeStore }
);

export const upsertPendingSocialPaymentFee = (
  record: Omit<PendingSocialPaymentFeeRecord, "expiresAt" | "startedAt"> & {
    expiresAt?: number;
    startedAt?: number;
  }
) => pendingSocialPaymentFeeStore.getState().upsertPendingFee(record);

export const markPendingSocialPaymentFeeAwaitingRetry = (
  postId: string,
  failureReason?: PendingSocialPaymentFeeFailureReason
) =>
  pendingSocialPaymentFeeStore
    .getState()
    .markAwaitingRetry(postId, failureReason);

export const getPendingSocialPaymentFeeForPost = (
  postId: string,
  lensAccountAddress?: Address
): PendingSocialPaymentFeeRecord | null => {
  const key = normalizePostIdKey(postId);
  const { pendingByPostId } = pendingSocialPaymentFeeStore.getState();
  const record = pendingByPostId[key];

  if (record) {
    if (
      lensAccountAddress &&
      normalizeAccountKey(record.lensAccountAddress) !==
        normalizeAccountKey(lensAccountAddress)
    ) {
      return null;
    }

    return record;
  }

  const aliasMatch = Object.values(pendingByPostId).find((candidate) => {
    if (
      lensAccountAddress &&
      normalizeAccountKey(candidate.lensAccountAddress) !==
        normalizeAccountKey(lensAccountAddress)
    ) {
      return false;
    }

    const aliasPostId = candidate.heyReceiptPostId;

    if (!aliasPostId) {
      return false;
    }

    return normalizePostIdKey(aliasPostId) === key;
  });

  return aliasMatch ?? null;
};

export const migratePendingSocialPaymentFeePostId = (
  fromPostId: string,
  toPostId: string
) =>
  pendingSocialPaymentFeeStore
    .getState()
    .migratePendingFeePostId(fromPostId, toPostId);

export const setPendingSocialPaymentFeeFailureReason = (
  postId: string,
  failureReason: PendingSocialPaymentFeeFailureReason
) =>
  pendingSocialPaymentFeeStore
    .getState()
    .setFailureReason(postId, failureReason);

export const setPendingSocialPaymentFeeLastBatchTxHash = (
  postId: string,
  txHash: `0x${string}`
) =>
  pendingSocialPaymentFeeStore.getState().setLastFeeBatchTxHash(postId, txHash);

const clearPendingSocialPaymentFee = (postId: string) =>
  pendingSocialPaymentFeeStore.getState().clearPendingFee(postId);

export const clearPendingSocialPaymentFeeWithAlias = (postId: string) => {
  const record = getPendingSocialPaymentFeeForPost(postId);
  clearPendingSocialPaymentFee(postId);

  if (record?.heyReceiptPostId) {
    clearPendingSocialPaymentFee(record.heyReceiptPostId);
  }
};

export const getPendingSocialPaymentFeesForAccount = (
  lensAccountAddress: Address
) =>
  pendingSocialPaymentFeeStore
    .getState()
    .getPendingForAccount(lensAccountAddress);

export const hasActivePendingSocialPaymentFee = () =>
  pendingSocialPaymentFeeStore.getState().hasActivePendingFee();

export { pendingSocialPaymentFeeStore, usePendingSocialPaymentFeeStore };

export default pendingSocialPaymentFeeStore;
