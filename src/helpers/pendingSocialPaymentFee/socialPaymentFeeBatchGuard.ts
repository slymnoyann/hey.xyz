import type { QueryClient } from "@tanstack/react-query";
import type {
  Address,
  Hash,
  Hex,
  PublicClient,
  TransactionReceipt
} from "viem";
import { pad } from "viem";
import { CONTRACTS } from "@/data/contracts";
import { invalidateSocialPaymentFeeCaches } from "@/helpers/invalidateSocialPaymentFeeCaches";
import type { SocialPaymentActionType } from "@/helpers/socialPaymentActionTypes";
import { tryPublicationIdToBigInt } from "@/helpers/socialPaymentFeeOnChainReads";
import { ACTION_HUB_POST_ACTION_EXECUTED_TOPIC0 } from "@/helpers/socialPaymentHubExecutedPostIds";
import {
  ACTION_HUB_POST_ACTION_CONFIGURED_TOPIC0,
  ACTION_HUB_POST_ACTION_RECONFIGURED_TOPIC0,
  readSocialPaymentHubPostActionState
} from "@/helpers/socialPaymentHubPostActionState";
import { sleep } from "@/helpers/walletConnectionDevice";
import type { PostQuery } from "@/indexer/generated";
import { getPendingSocialPaymentFeeForPost } from "@/store/persisted/usePendingSocialPaymentFeeStore";
import {
  isIndexedPostSocialPaymentFeeSettled,
  resolveFeedAddressFromIndexedPost
} from "./isIndexedPostSocialPaymentFeeSettled";
import {
  readSocialPaymentFeeUnpayableReason,
  type SocialPaymentFeeUnpayableReason
} from "./unpayableSocialPaymentFee";

const GUARD_LOG = "[Hey SocialPayment: fee batch guard]";

const FEE_SETTLED_POLL_ATTEMPTS = 4;
const FEE_SETTLED_POLL_INTERVAL_MS = 1200;
const FEE_RETRY_PRE_POLL_DELAY_MS = 1500;

const FRESH_GATE_FETCH_OPTIONS = {
  logSyncStaleTime: 0,
  staleTime: 0
} as const;

type IndexedPost = NonNullable<PostQuery["post"]>;

const feeBatchLocks = new Set<string>();
const inFlightFeeBatches = new Map<
  string,
  Promise<RunGuardedSocialPaymentFeeBatchResult>
>();

const normalizePostIdKey = (postId: string) => postId.toLowerCase();

const resolveSocialPaymentFeeBatchCoalesceKey = (postId: string): string => {
  const record = getPendingSocialPaymentFeeForPost(postId);
  const txHash = record?.createPostTxHash?.toLowerCase();

  if (txHash) {
    return `tx:${txHash}`;
  }

  return `post:${normalizePostIdKey(postId)}`;
};

export const isSocialPaymentFeeBatchInFlight = (coalesceKey: string): boolean =>
  inFlightFeeBatches.has(coalesceKey);

const socialPaymentModuleTopic = pad(CONTRACTS.socialPaymentAction, {
  size: 32
}).toLowerCase();

const feedAddressFromHubEventData = (data: Hex | undefined): string | null => {
  if (data === undefined || data.length < 66) {
    return null;
  }

  return `0x${data.slice(26, 66)}`.toLowerCase();
};

const postIdFromTopic = (topic: Hex | undefined): bigint | null => {
  if (topic === undefined) {
    return null;
  }

  try {
    return BigInt(topic);
  } catch {
    return null;
  }
};

const hubLogMatchesPost = (
  log: { address: Address; data: Hex; topics: readonly Hex[] },
  feedAddress: Address,
  publicationId: bigint
): boolean => {
  if (log.address.toLowerCase() !== CONTRACTS.actionHub.toLowerCase()) {
    return false;
  }

  if (log.topics[1]?.toLowerCase() !== socialPaymentModuleTopic) {
    return false;
  }

  const postId = postIdFromTopic(log.topics[3]);
  if (postId === null || postId !== publicationId) {
    return false;
  }

  const feed = feedAddressFromHubEventData(log.data);
  return feed === feedAddress.toLowerCase();
};

const acquireSocialPaymentFeeBatchLock = (
  postId: string
): (() => void) | null => {
  const key = resolveSocialPaymentFeeBatchCoalesceKey(postId);

  if (feeBatchLocks.has(key)) {
    return null;
  }

  feeBatchLocks.add(key);

  return () => {
    feeBatchLocks.delete(key);
  };
};

const readFreshIndexedPostSocialPaymentFeeSettled = async (input: {
  action: SocialPaymentActionType;
  indexedPost: IndexedPost;
  publicClient: PublicClient;
  queryClient: QueryClient;
}): Promise<boolean> => {
  await invalidateSocialPaymentFeeCaches(input.queryClient);

  return isIndexedPostSocialPaymentFeeSettled({
    action: input.action,
    fetchOptions: FRESH_GATE_FETCH_OPTIONS,
    indexedPost: input.indexedPost,
    publicClient: input.publicClient,
    queryClient: input.queryClient
  });
};

const pollFreshIndexedPostSocialPaymentFeeSettled = async (input: {
  action: SocialPaymentActionType;
  indexedPost: IndexedPost;
  publicClient: PublicClient;
  queryClient: QueryClient;
  preDelayMs?: number;
}): Promise<boolean> => {
  if (input.preDelayMs !== undefined && input.preDelayMs > 0) {
    await sleep(input.preDelayMs);
  }

  for (let attempt = 0; attempt < FEE_SETTLED_POLL_ATTEMPTS; attempt++) {
    if (attempt > 0) {
      await sleep(FEE_SETTLED_POLL_INTERVAL_MS);
    }

    if (await readFreshIndexedPostSocialPaymentFeeSettled(input)) {
      return true;
    }
  }

  return false;
};

const didFeeBatchReceiptExecuteForPost = async (input: {
  feedAddress: Address;
  postId: string;
  publicClient: PublicClient;
  txHash: Hash;
}): Promise<boolean> => {
  const publicationId = tryPublicationIdToBigInt(input.postId);
  if (publicationId === null) {
    return false;
  }

  let receipt: TransactionReceipt;

  try {
    receipt = await input.publicClient.getTransactionReceipt({
      hash: input.txHash
    });
  } catch {
    return false;
  }

  if (receipt.status !== "success") {
    return false;
  }

  return receipt.logs.some(
    (log) =>
      log.topics[0]?.toLowerCase() ===
        ACTION_HUB_POST_ACTION_EXECUTED_TOPIC0.toLowerCase() &&
      hubLogMatchesPost(log, input.feedAddress, publicationId)
  );
};

const didFeeBatchReceiptConfigureForPost = async (input: {
  feedAddress: Address;
  postId: string;
  publicClient: PublicClient;
  txHash: Hash;
}): Promise<boolean> => {
  const publicationId = tryPublicationIdToBigInt(input.postId);
  if (publicationId === null) {
    return false;
  }

  let receipt: TransactionReceipt;

  try {
    receipt = await input.publicClient.getTransactionReceipt({
      hash: input.txHash
    });
  } catch {
    return false;
  }

  if (receipt.status !== "success") {
    return false;
  }

  return receipt.logs.some((log) => {
    const topic0 = log.topics[0]?.toLowerCase();
    if (
      topic0 !== ACTION_HUB_POST_ACTION_CONFIGURED_TOPIC0.toLowerCase() &&
      topic0 !== ACTION_HUB_POST_ACTION_RECONFIGURED_TOPIC0.toLowerCase()
    ) {
      return false;
    }

    return hubLogMatchesPost(log, input.feedAddress, publicationId);
  });
};

type FeeAlreadyPaidReason =
  | "fresh_settled_poll"
  | "fresh_settled"
  | "hub_executed"
  | "last_batch_receipt";

type FeeAlreadyPaidCheckResult =
  | { paid: false }
  | { paid: true; reason: FeeAlreadyPaidReason };

const checkFeeAlreadyPaidOnChain = async (input: {
  action: SocialPaymentActionType;
  indexedPost: IndexedPost;
  lensAccountAddress?: Address;
  pollBeforeRead?: boolean;
  postId: string;
  preDelayMs?: number;
  publicClient: PublicClient;
  queryClient: QueryClient;
}): Promise<FeeAlreadyPaidCheckResult> => {
  const feedAddress = resolveFeedAddressFromIndexedPost(input.indexedPost);
  if (!feedAddress) {
    return { paid: false };
  }

  const publicationId = tryPublicationIdToBigInt(input.postId);

  if (publicationId !== null) {
    const hubState = await readSocialPaymentHubPostActionState(
      input.publicClient,
      feedAddress,
      publicationId
    );

    if (hubState.executed) {
      return { paid: true, reason: "hub_executed" };
    }
  }

  if (input.pollBeforeRead) {
    const settled = await pollFreshIndexedPostSocialPaymentFeeSettled({
      action: input.action,
      indexedPost: input.indexedPost,
      preDelayMs: input.preDelayMs ?? FEE_RETRY_PRE_POLL_DELAY_MS,
      publicClient: input.publicClient,
      queryClient: input.queryClient
    });

    if (settled) {
      return { paid: true, reason: "fresh_settled_poll" };
    }
  } else if (
    await readFreshIndexedPostSocialPaymentFeeSettled({
      action: input.action,
      indexedPost: input.indexedPost,
      publicClient: input.publicClient,
      queryClient: input.queryClient
    })
  ) {
    return { paid: true, reason: "fresh_settled" };
  }

  const pendingRecord = getPendingSocialPaymentFeeForPost(
    input.postId,
    input.lensAccountAddress
  );
  const lastBatchTxHash = pendingRecord?.lastFeeBatchTxHash;

  if (!lastBatchTxHash) {
    return { paid: false };
  }

  const executed = await didFeeBatchReceiptExecuteForPost({
    feedAddress,
    postId: input.postId,
    publicClient: input.publicClient,
    txHash: lastBatchTxHash as Hash
  });

  if (executed) {
    return { paid: true, reason: "last_batch_receipt" };
  }

  return { paid: false };
};

const resolveExecuteOnlyForFeeRetry = async (input: {
  action: SocialPaymentActionType;
  feedAddress: Address;
  indexedPost: IndexedPost;
  lensAccountAddress?: Address;
  postId: string;
  publicClient: PublicClient;
  queryClient: QueryClient;
}): Promise<boolean> => {
  const alreadyPaid = await checkFeeAlreadyPaidOnChain({
    action: input.action,
    indexedPost: input.indexedPost,
    lensAccountAddress: input.lensAccountAddress,
    pollBeforeRead: false,
    postId: input.postId,
    publicClient: input.publicClient,
    queryClient: input.queryClient
  });

  if (alreadyPaid.paid) {
    return false;
  }

  const publicationId = tryPublicationIdToBigInt(input.postId);
  if (publicationId === null) {
    return false;
  }

  const hubState = await readSocialPaymentHubPostActionState(
    input.publicClient,
    input.feedAddress,
    publicationId
  );

  if (hubState.executed) {
    return false;
  }

  if (hubState.configured) {
    console.info(`${GUARD_LOG} executeOnly — hub configure found on-chain`, {
      feedAddress: input.feedAddress,
      postId: input.postId
    });
    return true;
  }

  const pendingRecord = getPendingSocialPaymentFeeForPost(
    input.postId,
    input.lensAccountAddress
  );

  if (pendingRecord?.createPostTxHash) {
    const configuredInPublish = await didFeeBatchReceiptConfigureForPost({
      feedAddress: input.feedAddress,
      postId: input.postId,
      publicClient: input.publicClient,
      txHash: pendingRecord.createPostTxHash as Hash
    });

    if (configuredInPublish) {
      const executedInPublish = await didFeeBatchReceiptExecuteForPost({
        feedAddress: input.feedAddress,
        postId: input.postId,
        publicClient: input.publicClient,
        txHash: pendingRecord.createPostTxHash as Hash
      });

      if (!executedInPublish) {
        console.info(
          `${GUARD_LOG} executeOnly — configure found in publish tx`,
          {
            createPostTxHash: pendingRecord.createPostTxHash,
            postId: input.postId
          }
        );
        return true;
      }
    }
  }

  const lastBatchTxHash = pendingRecord?.lastFeeBatchTxHash;

  if (!lastBatchTxHash) {
    return false;
  }

  const configured = await didFeeBatchReceiptConfigureForPost({
    feedAddress: input.feedAddress,
    postId: input.postId,
    publicClient: input.publicClient,
    txHash: lastBatchTxHash as Hash
  });

  if (!configured) {
    return false;
  }

  const executed = await didFeeBatchReceiptExecuteForPost({
    feedAddress: input.feedAddress,
    postId: input.postId,
    publicClient: input.publicClient,
    txHash: lastBatchTxHash as Hash
  });

  if (!executed) {
    console.info(
      `${GUARD_LOG} executeOnly — configure found in last fee batch tx`,
      {
        lastBatchTxHash,
        postId: input.postId
      }
    );
  }

  return !executed;
};

interface RunGuardedSocialPaymentFeeBatchInput {
  action: SocialPaymentActionType;
  indexedPost: IndexedPost;
  lensAccountAddress?: Address;
  logContext: string;
  pollBeforeSend?: boolean;
  postId: string;
  preDelayMs?: number;
  publicClient: PublicClient;
  queryClient: QueryClient;
  sendBatch: (options: { executeOnly: boolean }) => Promise<Hash>;
}

type RunGuardedSocialPaymentFeeBatchResult =
  | { status: "sent"; txHash: Hash }
  | { status: "already_paid"; reason: FeeAlreadyPaidReason }
  | { status: "unpayable"; reason: SocialPaymentFeeUnpayableReason }
  | { status: "locked" };

export const runGuardedSocialPaymentFeeBatch = async (
  input: RunGuardedSocialPaymentFeeBatchInput
): Promise<RunGuardedSocialPaymentFeeBatchResult> => {
  const coalesceKey = resolveSocialPaymentFeeBatchCoalesceKey(input.postId);
  const existing = inFlightFeeBatches.get(coalesceKey);

  if (existing) {
    console.info(`${GUARD_LOG} coalesced with in-flight fee batch`, {
      coalesceKey,
      context: input.logContext,
      postId: input.postId
    });
    return existing;
  }

  const promise = runGuardedSocialPaymentFeeBatchOnce(input, coalesceKey);
  inFlightFeeBatches.set(coalesceKey, promise);

  return promise.finally(() => {
    if (inFlightFeeBatches.get(coalesceKey) === promise) {
      inFlightFeeBatches.delete(coalesceKey);
    }
  });
};

const runGuardedSocialPaymentFeeBatchOnce = async (
  input: RunGuardedSocialPaymentFeeBatchInput,
  coalesceKey: string
): Promise<RunGuardedSocialPaymentFeeBatchResult> => {
  const releaseLock = acquireSocialPaymentFeeBatchLock(input.postId);

  if (!releaseLock) {
    const waiter = inFlightFeeBatches.get(coalesceKey);

    if (waiter) {
      console.info(
        `${GUARD_LOG} awaiting in-flight fee batch after lock miss`,
        {
          coalesceKey,
          context: input.logContext,
          postId: input.postId
        }
      );
      return waiter;
    }

    console.info(`${GUARD_LOG} batch skipped — lock held`, {
      coalesceKey,
      context: input.logContext,
      postId: input.postId
    });
    return { status: "locked" };
  }

  try {
    const alreadyPaid = await checkFeeAlreadyPaidOnChain({
      action: input.action,
      indexedPost: input.indexedPost,
      lensAccountAddress: input.lensAccountAddress,
      pollBeforeRead: input.pollBeforeSend ?? false,
      postId: input.postId,
      preDelayMs: input.preDelayMs,
      publicClient: input.publicClient,
      queryClient: input.queryClient
    });

    if (alreadyPaid.paid) {
      console.info(`${GUARD_LOG} fee already paid, skipping batch`, {
        context: input.logContext,
        postId: input.postId,
        reason: alreadyPaid.reason
      });
      return { reason: alreadyPaid.reason, status: "already_paid" };
    }

    const feedAddress = resolveFeedAddressFromIndexedPost(input.indexedPost);

    if (feedAddress !== undefined) {
      const publicationId = tryPublicationIdToBigInt(input.postId);

      if (publicationId !== null) {
        const unpayableReason = await readSocialPaymentFeeUnpayableReason({
          feedAddress,
          publicationId,
          publicClient: input.publicClient
        });

        if (unpayableReason !== null) {
          console.info(
            `${GUARD_LOG} fee cannot settle on-chain, skipping batch`,
            {
              context: input.logContext,
              feedAddress,
              postId: input.postId,
              reason: unpayableReason
            }
          );
          return { reason: unpayableReason, status: "unpayable" };
        }
      }
    }

    const executeOnly =
      feedAddress !== undefined
        ? await resolveExecuteOnlyForFeeRetry({
            action: input.action,
            feedAddress,
            indexedPost: input.indexedPost,
            lensAccountAddress: input.lensAccountAddress,
            postId: input.postId,
            publicClient: input.publicClient,
            queryClient: input.queryClient
          })
        : false;

    console.info(`${GUARD_LOG} sending fee batch`, {
      context: input.logContext,
      executeOnly,
      feedAddress,
      postId: input.postId
    });

    const txHash = await input.sendBatch({ executeOnly });

    return { status: "sent", txHash };
  } finally {
    releaseLock();
  }
};
