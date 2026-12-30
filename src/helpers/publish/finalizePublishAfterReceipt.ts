import type { TransactionReceipt } from "viem";
import {
  INDEXER_LAG_CATCHUP_INITIAL_DELAY_MS,
  INDEXER_LAG_CATCHUP_MAX_DELAY_MS,
  INDEXER_LAG_CATCHUP_TIMEOUT_MS,
  INDEXER_POLL_FEE_CATCHUP_INITIAL_DELAY_MS,
  INDEXER_POLL_FEE_CATCHUP_MAX_DELAY_MS,
  INDEXER_POLL_FEE_CATCHUP_TIMEOUT_MS
} from "@/helpers/indexerPollBackoff";
import { createPublishIndexedPostFetchers } from "@/helpers/publish/createPublishIndexedPostFetchers";
import {
  extractPublishMetadataFromReceipt,
  type PublishReceiptMetadata
} from "@/helpers/publish/extractPostIdFromPublishReceipt";
import {
  fetchLensIndexerLagMs,
  isLensIndexerLagging
} from "@/helpers/publish/lensIndexerLag";
import type { LensTransactionStatusFailedError } from "@/helpers/publish/waitForLensTransactionStatusFinished";
import {
  type PublishIndexedPostFetchers,
  pollPostIndexedForPublishInBackground
} from "@/helpers/waitForPostIndexedByTxHash";
import { waitForPublishTransactionReceipt } from "@/helpers/waitForPublishTransactionReceipt";
import type { IndexedPublicationForSocialPaymentFee } from "@/hooks/useSocialPaymentFeeAfterIndexedPost";
import type { PostFragment } from "@/indexer/generated";

type PublishIndexedSource = "indexer" | "receipt";

interface PublishDeliveryContext {
  markFeeWorkStarted: () => void;
  source: PublishIndexedSource;
}

interface PublishGiveUpArgs {
  feeWorkStarted: boolean;
  receiptFeedAddress: PublishReceiptMetadata["feedAddress"];
  receiptPostId: string | null;
  txHash: string;
}

interface PublishIndexingFailedArgs {
  feeWorkStarted: boolean;
  reason?: string;
  receiptFeedAddress: PublishReceiptMetadata["feedAddress"];
  receiptPostId: string | null;
  txHash: string;
}

interface RunPublishAfterReceiptArgs {
  txHash: string;
  receipt?: TransactionReceipt;
  fetchers: PublishIndexedPostFetchers;
  buildStubFromReceiptPostId?: (
    postId: string,
    receiptMetadata: PublishReceiptMetadata
  ) => PostFragment | null;
  onIndexed: (
    indexedPost: IndexedPublicationForSocialPaymentFee,
    context: PublishDeliveryContext
  ) => void | Promise<void>;
  onIndexerCatchUp?: (
    indexedPost: IndexedPublicationForSocialPaymentFee,
    context: PublishDeliveryContext
  ) => void | Promise<void>;
  logContext: string;
  onGiveUp?: (args: PublishGiveUpArgs) => void;
  onIndexingFailed?: (args: PublishIndexingFailedArgs) => void;
}

const indexingFailedArgs = (
  feeWorkStarted: boolean,
  error: LensTransactionStatusFailedError,
  receiptMetadata: PublishReceiptMetadata,
  txHash: string
): PublishIndexingFailedArgs => ({
  feeWorkStarted,
  reason: error.reason,
  receiptFeedAddress: receiptMetadata.feedAddress,
  receiptPostId: receiptMetadata.postId,
  txHash
});

const runPublishAfterReceipt = ({
  txHash,
  receipt,
  fetchers,
  buildStubFromReceiptPostId,
  onIndexed,
  onIndexerCatchUp,
  logContext,
  onGiveUp,
  onIndexingFailed
}: RunPublishAfterReceiptArgs): void => {
  let publishWorkStarted = false;
  let feeWorkStarted = false;

  const receiptMetadata = receipt
    ? extractPublishMetadataFromReceipt(receipt)
    : { feedAddress: null, postId: null };

  const createDeliveryContext = (
    source: PublishIndexedSource
  ): PublishDeliveryContext => ({
    markFeeWorkStarted: () => {
      feeWorkStarted = true;
    },
    source
  });

  const deliverIndexedPost = async (
    post: IndexedPublicationForSocialPaymentFee,
    source: PublishIndexedSource
  ) => {
    const context = createDeliveryContext(source);

    if (!publishWorkStarted) {
      publishWorkStarted = true;
      await onIndexed(post, context);
      return;
    }

    if (source === "indexer") {
      await onIndexerCatchUp?.(post, context);
    }
  };

  const tryDeliverReceiptStub = async (
    publishReceipt: Pick<TransactionReceipt, "logs">
  ) => {
    if (!buildStubFromReceiptPostId) {
      return;
    }

    const metadata = extractPublishMetadataFromReceipt(publishReceipt);

    if (!metadata.postId) {
      return;
    }

    const stub = buildStubFromReceiptPostId(metadata.postId, metadata);

    if (!stub) {
      return;
    }

    await deliverIndexedPost(stub, "receipt");
  };

  const tryResolveGiveUpWithPostIdLookup = async (): Promise<boolean> => {
    if (!receiptMetadata.postId) {
      return false;
    }

    const lookup = await fetchers.fetchByPostId(receiptMetadata.postId);

    if (!lookup.post) {
      console.warn(`${logContext} post still missing on final postId lookup`, {
        graphQLErrorMessages: lookup.graphQLErrorMessages,
        postId: receiptMetadata.postId,
        txHash
      });
      return false;
    }

    console.info(
      `${logContext} post resolved on final postId lookup after poll gave up`,
      {
        postId: receiptMetadata.postId,
        txHash
      }
    );

    await deliverIndexedPost(lookup.post, "indexer");
    return true;
  };

  const tryResolveGiveUpWithTxHashLookup = async (): Promise<boolean> => {
    const lookup = await fetchers.fetchByTxHash(txHash);

    if (!lookup.post) {
      console.warn(`${logContext} post still missing on final txHash lookup`, {
        graphQLErrorMessages: lookup.graphQLErrorMessages,
        receiptPostId: receiptMetadata.postId,
        txHash
      });
      return false;
    }

    console.info(
      `${logContext} post resolved on final txHash lookup after poll gave up`,
      {
        receiptPostId: receiptMetadata.postId,
        resolvedPostId: String(lookup.post.id),
        txHash
      }
    );

    await deliverIndexedPost(lookup.post, "indexer");
    return true;
  };

  const timingOriginMs = Date.now();

  void (async () => {
    if (receipt) {
      await tryDeliverReceiptStub(receipt);
    }

    pollPostIndexedForPublishInBackground({
      fetchers,
      logContext,
      onGiveUp: () => {
        void (async () => {
          if (!publishWorkStarted && receipt) {
            await tryDeliverReceiptStub(receipt);
          }

          const resolvedLate = receiptMetadata.postId
            ? await tryResolveGiveUpWithPostIdLookup()
            : await tryResolveGiveUpWithTxHashLookup();

          if (resolvedLate) {
            return;
          }

          console.warn(
            `${logContext} Post still not indexed after extended wait`,
            {
              receiptFeedAddress: receiptMetadata.feedAddress,
              receiptPostId: receiptMetadata.postId,
              txHash
            }
          );

          onGiveUp?.({
            feeWorkStarted,
            receiptFeedAddress: receiptMetadata.feedAddress,
            receiptPostId: receiptMetadata.postId,
            txHash
          });

          if (!feeWorkStarted) {
            // A stalled indexer will not catch up within minutes: poll slowly
            // for longer rather than every two seconds into a timeout.
            const isLagging = isLensIndexerLagging(
              await fetchLensIndexerLagMs()
            );

            if (isLagging) {
              console.info(
                `${logContext} Lens indexer is lagging; slow catch-up poll`,
                { txHash }
              );
            }

            pollPostIndexedForPublishInBackground({
              fetchers,
              late: true,
              logContext: `${logContext} fee catch-up`,
              onGiveUp: () => {
                console.info(
                  `${logContext} fee catch-up poll ended without indexer hit`,
                  { txHash }
                );
              },
              onIndexed: async (post) => deliverIndexedPost(post, "indexer"),
              onIndexingFailed: (error) => {
                onIndexingFailed?.(
                  indexingFailedArgs(
                    feeWorkStarted,
                    error,
                    receiptMetadata,
                    txHash
                  )
                );
              },
              pollInitialDelayMs: isLagging
                ? INDEXER_LAG_CATCHUP_INITIAL_DELAY_MS
                : INDEXER_POLL_FEE_CATCHUP_INITIAL_DELAY_MS,
              pollMaxDelayMs: isLagging
                ? INDEXER_LAG_CATCHUP_MAX_DELAY_MS
                : INDEXER_POLL_FEE_CATCHUP_MAX_DELAY_MS,
              receiptPostId: receiptMetadata.postId,
              timeout: isLagging
                ? INDEXER_LAG_CATCHUP_TIMEOUT_MS
                : INDEXER_POLL_FEE_CATCHUP_TIMEOUT_MS,
              timingOriginMs,
              txHash
            });
          }
        })();
      },
      onIndexed: async (post) => deliverIndexedPost(post, "indexer"),
      onIndexingFailed: (error) => {
        onIndexingFailed?.(
          indexingFailedArgs(feeWorkStarted, error, receiptMetadata, txHash)
        );
      },
      receiptPostId: receiptMetadata.postId,
      timingOriginMs,
      txHash
    });
  })();
};

interface RunPublishAfterBroadcastArgs {
  txHash: string;
  fetchers: PublishIndexedPostFetchers;
  buildStubFromReceiptPostId?: (
    postId: string,
    receiptMetadata: PublishReceiptMetadata
  ) => PostFragment | null;
  onBroadcast: () => void;
  onReceipt?: (metadata: PublishReceiptMetadata) => void;
  onIndexed: (
    indexedPost: IndexedPublicationForSocialPaymentFee,
    context: PublishDeliveryContext
  ) => void | Promise<void>;
  onIndexerCatchUp?: (
    indexedPost: IndexedPublicationForSocialPaymentFee,
    context: PublishDeliveryContext
  ) => void | Promise<void>;
  /** Only for a transaction that reverted on-chain. */
  onReceiptFailed: (error: unknown) => void;
  /**
   * The receipt wait gave up (timeout or RPC trouble) but the transaction was
   * broadcast and may still land; indexer polling by tx hash carries on.
   */
  onReceiptSlow?: () => void;
  logContext: string;
  onGiveUp?: (args: PublishGiveUpArgs) => void;
  onIndexingFailed?: (args: PublishIndexingFailedArgs) => void;
}

/** Shows loading on broadcast; keeps loading through receipt; indexes in the background. */
export const runPublishAfterBroadcast = ({
  txHash,
  fetchers,
  buildStubFromReceiptPostId,
  onBroadcast,
  onReceipt,
  onIndexed,
  onIndexerCatchUp,
  onReceiptFailed,
  onReceiptSlow,
  logContext,
  onGiveUp,
  onIndexingFailed
}: RunPublishAfterBroadcastArgs): void => {
  onBroadcast();

  void waitForPublishTransactionReceipt(txHash)
    .then((receipt) => {
      onReceipt?.(extractPublishMetadataFromReceipt(receipt));

      runPublishAfterReceipt({
        buildStubFromReceiptPostId,
        fetchers,
        logContext,
        onGiveUp,
        onIndexed,
        onIndexerCatchUp,
        onIndexingFailed,
        receipt,
        txHash
      });
    })
    .catch((error: unknown) => {
      if (isRevertedReceiptError(error)) {
        onReceiptFailed(error);
        return;
      }

      // Reporting "failed" here made people post again, and the first post
      // then landed too. Keep following the tx through the indexer instead;
      // its own give-up / indexing-failed paths report a real outcome.
      console.warn(`${logContext} receipt wait gave up; polling the indexer`, {
        error: error instanceof Error ? error.message : String(error),
        txHash
      });
      onReceiptSlow?.();
      runPublishAfterReceipt({
        buildStubFromReceiptPostId,
        fetchers,
        logContext,
        onGiveUp,
        onIndexed,
        onIndexerCatchUp,
        onIndexingFailed,
        txHash
      });
    });
};

const isRevertedReceiptError = (error: unknown): boolean =>
  error instanceof Error && /reverted/i.test(error.message);

export { createPublishIndexedPostFetchers };
