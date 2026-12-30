import type { PublicClient } from "viem";
import {
  type CombinedAuthorEarningsKey,
  readCombinedAuthorEarningsBreakdownMap
} from "@/helpers/socialPaymentCombinedAuthorEarnings";
import type { AuthorSocialPaymentEarningsBreakdown } from "@/helpers/socialPaymentEarningsPostHelpers";
import { feedPostPairKey } from "@/helpers/socialPaymentFeeOnChainReads";

interface PendingAuthorEarningsRead {
  input: CombinedAuthorEarningsKey;
  reject: (error: unknown) => void;
  resolve: (value: AuthorSocialPaymentEarningsBreakdown) => void;
}

const BATCH_FLUSH_DELAY_MS = 0;

let pendingReads: PendingAuthorEarningsRead[] = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let flushInFlight: Promise<void> | null = null;

const groupInputsByAuthor = (
  reads: PendingAuthorEarningsRead[]
): Map<string, PendingAuthorEarningsRead[]> => {
  const grouped = new Map<string, PendingAuthorEarningsRead[]>();

  for (const read of reads) {
    const authorKey = read.input.payoutAuthor.toLowerCase();
    const currentGroup = grouped.get(authorKey) ?? [];
    currentGroup.push(read);
    grouped.set(authorKey, currentGroup);
  }

  return grouped;
};

const emptyBreakdown = (): AuthorSocialPaymentEarningsBreakdown => ({
  actionHubWei: 0n,
  postRuleWei: 0n,
  totalWei: 0n
});

const resolveReadFromMap = (
  read: PendingAuthorEarningsRead,
  earningsByPairKey: Map<string, AuthorSocialPaymentEarningsBreakdown>
): void => {
  const pairKey = feedPostPairKey(read.input.feedAddress, read.input.postId);
  read.resolve(earningsByPairKey.get(pairKey) ?? emptyBreakdown());
};

const flushPendingAuthorEarningsReads = async (
  client: PublicClient
): Promise<void> => {
  if (flushInFlight) {
    await flushInFlight;
    return;
  }

  const reads = pendingReads;
  pendingReads = [];
  flushTimer = null;

  if (reads.length === 0) {
    return;
  }

  flushInFlight = (async () => {
    const groupedReads = groupInputsByAuthor(reads);

    await Promise.all(
      [...groupedReads.entries()].map(async ([, authorReads]) => {
        const payoutAuthor = authorReads[0]?.input.payoutAuthor;

        if (!payoutAuthor) {
          return;
        }

        const keys = authorReads.map((read) => ({
          feedAddress: read.input.feedAddress,
          postId: read.input.postId,
          threadRootPostId: read.input.threadRootPostId
        }));

        try {
          const earningsByPairKey =
            await readCombinedAuthorEarningsBreakdownMap(
              client,
              payoutAuthor,
              keys
            );

          for (const read of authorReads) {
            resolveReadFromMap(read, earningsByPairKey);
          }
        } catch (error) {
          for (const read of authorReads) {
            read.reject(error);
          }
        }
      })
    );
  })();

  try {
    await flushInFlight;
  } finally {
    flushInFlight = null;

    if (pendingReads.length > 0) {
      scheduleAuthorEarningsBatchFlush(client);
    }
  }
};

const scheduleAuthorEarningsBatchFlush = (client: PublicClient): void => {
  if (flushTimer || flushInFlight) {
    return;
  }

  flushTimer = setTimeout(() => {
    void flushPendingAuthorEarningsReads(client);
  }, BATCH_FLUSH_DELAY_MS);
};

export const readAuthorSocialPaymentEarningsBreakdownBatched = (
  client: PublicClient,
  input: CombinedAuthorEarningsKey
): Promise<AuthorSocialPaymentEarningsBreakdown> =>
  new Promise((resolve, reject) => {
    pendingReads.push({ input, reject, resolve });
    scheduleAuthorEarningsBatchFlush(client);
  });
