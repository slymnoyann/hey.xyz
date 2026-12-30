import {
  INDEXER_POLL_DEFAULT_TIMEOUT_MS,
  INDEXER_POLL_EXTENDED_TIMEOUT_MS,
  INDEXER_POLL_PUBLISH_INITIAL_DELAY_MS,
  INDEXER_POLL_PUBLISH_MAX_DELAY_MS,
  INDEXER_POLL_TRANSACTION_STATUS_INTERVAL_MS,
  indexerNetworkBackoffMs
} from "@/helpers/indexerPollBackoff";
import type { IndexedPostLookupResult } from "@/helpers/publish/fetchIndexedPostForPublishPoll";
import { reportPublishIndexTiming } from "@/helpers/publish/reportPublishIndexTiming";
import {
  type FetchLensTransactionStatus,
  LensTransactionStatusFailedError
} from "@/helpers/publish/waitForLensTransactionStatusFinished";
import { isNetworkFailureMessage } from "@/helpers/runtimeErrorMessage";
import type { IndexedPublicationForSocialPaymentFee } from "@/hooks/useSocialPaymentFeeAfterIndexedPost";
import type { PostFragment } from "@/indexer/generated";

export class PostIndexedWaitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PostIndexedWaitError";
  }
}

export { LensTransactionStatusFailedError };

interface PublishIndexedPostFetchAttempt {
  graphQLErrorMessages: string[];
  lookup: "postId" | "txHash";
  postFound: boolean;
  requestKey: string;
}

export interface PublishIndexedPostFetchers {
  fetchByPostId: (postId: string) => Promise<IndexedPostLookupResult>;
  fetchByTxHash: (txHash: string) => Promise<IndexedPostLookupResult>;
  fetchTransactionStatus?: FetchLensTransactionStatus;
}

interface WaitForPostIndexedForPublishOptions {
  fetchers: PublishIndexedPostFetchers;
  late?: boolean;
  logContext?: string;
  pollInitialDelayMs?: number;
  pollMaxDelayMs?: number;
  receiptPostId?: string | null;
  timeout?: number;
  timingOriginMs?: number;
  txHash: string;
}

interface PollAbort {
  done: boolean;
  sleepers: Set<() => void>;
}

const createPollAbort = (): PollAbort => ({
  done: false,
  sleepers: new Set()
});

const finishPoll = (abort: PollAbort): void => {
  abort.done = true;

  for (const cancel of [...abort.sleepers]) {
    cancel();
  }
};

const sleep = (abort: PollAbort, ms: number): Promise<void> =>
  new Promise((resolve) => {
    if (abort.done) {
      resolve();
      return;
    }

    let settled = false;
    const done = () => {
      if (settled) {
        return;
      }

      settled = true;
      abort.sleepers.delete(cancel);
      resolve();
    };
    const timer = setTimeout(done, ms);
    const cancel = () => {
      clearTimeout(timer);
      done();
    };

    abort.sleepers.add(cancel);
  });

const errorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }

  return String(error);
};

const RATE_LIMIT_FLOOR_MS = 2_000;
const RATE_LIMIT_CAP_MS = 30_000;

const headerValue = (
  headers: { get?: (name: string) => string | null } | undefined,
  name: string
): string | null => headers?.get?.(name) ?? null;

const readRetryAfterMs = (error: unknown): number => {
  if (!error || typeof error !== "object") {
    return 0;
  }

  const network = (
    error as {
      networkError?: {
        response?: { headers?: { get?: (name: string) => string | null } };
      };
    }
  ).networkError;
  const raw = headerValue(network?.response?.headers, "retry-after");

  if (!raw) {
    return 0;
  }

  const seconds = Number(raw);

  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.min(seconds * 1000, RATE_LIMIT_CAP_MS);
  }

  const at = Date.parse(raw);

  if (Number.isFinite(at)) {
    return Math.min(Math.max(0, at - Date.now()), RATE_LIMIT_CAP_MS);
  }

  return 0;
};

const isRateLimited = (
  error: unknown,
  messages: readonly string[]
): boolean => {
  const blob = [error === null ? "" : errorMessage(error), ...messages].join(
    " "
  );

  return /429|rate limit|too many requests/i.test(blob);
};

const isServerOrNetworkFailure = (
  error: unknown,
  messages: readonly string[]
): boolean => {
  if (isRateLimited(error, messages)) {
    return false;
  }

  const blob = [error === null ? "" : errorMessage(error), ...messages].join(
    " "
  );

  if (isNetworkFailureMessage(blob) && !/429/.test(blob)) {
    return true;
  }

  return /status code 5\d\d|bad gateway|service unavailable|gateway timeout/i.test(
    blob
  );
};

const isTransientLookup = (
  error: unknown,
  graphQLErrorMessages: readonly string[]
): boolean => {
  if (error !== null && isNetworkFailureMessage(errorMessage(error))) {
    return true;
  }

  return graphQLErrorMessages.some((message) =>
    isNetworkFailureMessage(message)
  );
};

/**
 * After the chain receipt:
 * - postId is the only post query when the receipt has one
 * - txHash lookup runs only when the receipt has no postId
 * - transactionStatus is a slow side poll that only surfaces indexer failure
 * Network errors retry until the deadline. They are not a give-up.
 */
export const waitForPostIndexedForPublish = async ({
  fetchers,
  logContext,
  pollInitialDelayMs = INDEXER_POLL_PUBLISH_INITIAL_DELAY_MS,
  pollMaxDelayMs = INDEXER_POLL_PUBLISH_MAX_DELAY_MS,
  late = false,
  receiptPostId,
  timeout = INDEXER_POLL_EXTENDED_TIMEOUT_MS,
  timingOriginMs,
  txHash
}: WaitForPostIndexedForPublishOptions): Promise<IndexedPublicationForSocialPaymentFee> => {
  const startTime = Date.now();
  const deadlineMs = startTime + timeout;
  const abort = createPollAbort();
  let lastAttempt: PublishIndexedPostFetchAttempt | null = null;
  let settledPost: IndexedPublicationForSocialPaymentFee | null = null;
  let statusError: LensTransactionStatusFailedError | null = null;
  const primaryLookup = receiptPostId ? "postId" : "txHash";

  const report = (
    outcome: "failed" | "indexed" | "indexed_late" | "timeout"
  ) => {
    reportPublishIndexTiming({
      elapsedMs: Date.now() - (timingOriginMs ?? startTime),
      hadReceiptPostId: Boolean(receiptPostId),
      outcome
    });
  };

  const lookupOnce =
    async (): Promise<IndexedPublicationForSocialPaymentFee | null> => {
      if (receiptPostId) {
        const result = await fetchers.fetchByPostId(receiptPostId);
        lastAttempt = {
          graphQLErrorMessages: result.graphQLErrorMessages,
          lookup: "postId",
          postFound: result.post !== null,
          requestKey: receiptPostId
        };
        return result.post;
      }

      const result = await fetchers.fetchByTxHash(txHash);
      lastAttempt = {
        graphQLErrorMessages: result.graphQLErrorMessages,
        lookup: "txHash",
        postFound: result.post !== null,
        requestKey: txHash
      };
      return result.post;
    };

  const watchTransactionStatus = async (): Promise<void> => {
    const fetchTransactionStatus = fetchers.fetchTransactionStatus;

    if (!fetchTransactionStatus) {
      return;
    }

    let statusFailureAttempt = 0;

    while (!abort.done && Date.now() < deadlineMs) {
      let statusFailedOpen = false;

      try {
        const result = await fetchTransactionStatus(txHash);

        if (abort.done) {
          return;
        }

        if (result.outcome === "failed") {
          statusError = new LensTransactionStatusFailedError(
            result.failureReason ?? "Transaction failed during indexing",
            result.failureReason
          );
          finishPoll(abort);
          return;
        }
      } catch (error) {
        statusFailedOpen = isServerOrNetworkFailure(error, []);
        if (logContext) {
          console.warn(
            `${logContext} transactionStatus lookup failed; retrying`,
            { message: errorMessage(error), txHash }
          );
        }
      }

      const remainingMs = deadlineMs - Date.now();

      if (remainingMs <= 0 || abort.done) {
        return;
      }

      const pauseMs = statusFailedOpen
        ? indexerNetworkBackoffMs(statusFailureAttempt)
        : INDEXER_POLL_TRANSACTION_STATUS_INTERVAL_MS;

      if (statusFailedOpen) {
        statusFailureAttempt += 1;
      } else {
        statusFailureAttempt = 0;
      }

      await sleep(abort, Math.min(pauseMs, remainingMs));
    }
  };

  const watchPost = async (): Promise<void> => {
    let delay = pollInitialDelayMs;
    let networkAttempt = 0;

    while (!abort.done && Date.now() < deadlineMs) {
      let failureWaitMs = 0;

      try {
        const post = await lookupOnce();

        if (post) {
          settledPost = post;
          finishPoll(abort);
          return;
        }

        const messages = lastAttempt?.graphQLErrorMessages ?? [];

        if (isRateLimited(null, messages)) {
          failureWaitMs = Math.max(RATE_LIMIT_FLOOR_MS, readRetryAfterMs(null));
        } else if (isServerOrNetworkFailure(null, messages)) {
          failureWaitMs = indexerNetworkBackoffMs(networkAttempt);
          networkAttempt += 1;
        } else {
          networkAttempt = 0;
        }

        if (lastAttempt && isTransientLookup(null, messages) && logContext) {
          console.warn(`${logContext} indexer post lookup failed; retrying`, {
            graphQLErrorMessages: messages,
            lookup: primaryLookup,
            txHash
          });
        }
      } catch (error) {
        if (isRateLimited(error, [])) {
          failureWaitMs = Math.max(
            RATE_LIMIT_FLOOR_MS,
            readRetryAfterMs(error)
          );
        } else if (isServerOrNetworkFailure(error, [])) {
          failureWaitMs = indexerNetworkBackoffMs(networkAttempt);
          networkAttempt += 1;
        }

        if (logContext) {
          console.warn(`${logContext} indexer post lookup failed; retrying`, {
            lookup: primaryLookup,
            message: errorMessage(error),
            txHash
          });
        }
      }

      const remainingMs = deadlineMs - Date.now();

      if (remainingMs <= 0 || abort.done) {
        return;
      }

      const waitMs = failureWaitMs > 0 ? failureWaitMs : delay;
      await sleep(abort, Math.min(waitMs, remainingMs));

      if (failureWaitMs === 0) {
        delay = Math.min(delay * 2, pollMaxDelayMs);
      }
    }
  };

  await Promise.all([watchTransactionStatus(), watchPost()]);

  if (!settledPost && !statusError) {
    try {
      settledPost = await lookupOnce();
    } catch (error) {
      if (logContext) {
        console.warn(`${logContext} final indexer post lookup failed`, {
          lookup: primaryLookup,
          message: errorMessage(error),
          txHash
        });
      }
    }
  }

  if (settledPost) {
    if (logContext) {
      console.info(`${logContext} post resolved from indexer`, {
        elapsedMs: Date.now() - startTime,
        lookup: primaryLookup,
        postId: String(settledPost.id),
        txHash
      });
    }

    report(late ? "indexed_late" : "indexed");
    return settledPost;
  }

  if (statusError) {
    report("failed");
    throw statusError;
  }

  if (logContext) {
    console.warn(`${logContext} publish indexer poll exhausted`, {
      elapsedMs: Date.now() - startTime,
      lastAttempt,
      receiptPostId: receiptPostId ?? null,
      timeout,
      txHash
    });
  }

  report("timeout");
  throw new PostIndexedWaitError("Post not indexed yet");
};

/** @deprecated Prefer `waitForPostIndexedForPublish`. */
export const waitForPostIndexedByTxHash = async (
  txHash: string,
  fetchPostByTxHash: (hash: string) => Promise<PostFragment | null | undefined>,
  timeout = INDEXER_POLL_DEFAULT_TIMEOUT_MS
): Promise<PostFragment> =>
  waitForPostIndexedForPublish({
    fetchers: {
      fetchByPostId: async () => ({ graphQLErrorMessages: [], post: null }),
      fetchByTxHash: async (hash) => ({
        graphQLErrorMessages: [],
        post: ((await fetchPostByTxHash(hash)) ??
          null) as IndexedPublicationForSocialPaymentFee | null
      })
    },
    timeout,
    txHash
  }) as Promise<PostFragment>;

interface PollPostIndexedForPublishOptions {
  fetchers: PublishIndexedPostFetchers;
  late?: boolean;
  logContext?: string;
  onGiveUp?: () => void;
  onIndexed: (
    post: IndexedPublicationForSocialPaymentFee
  ) => void | Promise<void>;
  onIndexingFailed?: (error: LensTransactionStatusFailedError) => void;
  pollInitialDelayMs?: number;
  pollMaxDelayMs?: number;
  receiptPostId?: string | null;
  timeout?: number;
  timingOriginMs?: number;
  txHash: string;
}

export const pollPostIndexedForPublishInBackground = ({
  fetchers,
  logContext,
  onGiveUp,
  onIndexed,
  onIndexingFailed,
  pollInitialDelayMs,
  late,
  pollMaxDelayMs,
  receiptPostId,
  timeout,
  timingOriginMs,
  txHash
}: PollPostIndexedForPublishOptions): void => {
  void (async () => {
    try {
      const post = await waitForPostIndexedForPublish({
        fetchers,
        late,
        logContext,
        pollInitialDelayMs,
        pollMaxDelayMs,
        receiptPostId,
        timeout,
        timingOriginMs,
        txHash
      });
      await onIndexed(post);
    } catch (error) {
      if (error instanceof LensTransactionStatusFailedError) {
        onIndexingFailed?.(error);
        return;
      }

      onGiveUp?.();
    }
  })();
};
