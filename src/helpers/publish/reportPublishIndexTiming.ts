export type PublishIndexTimingOutcome =
  | "failed"
  | "indexed"
  | "indexed_late"
  | "timeout"
  | "unknown";

interface PublishIndexTiming {
  elapsedMs: number;
  hadReceiptPostId: boolean;
  outcome: PublishIndexTimingOutcome;
}

const elapsedBucket = (elapsedMs: number): string => {
  if (elapsedMs < 1_000) {
    return "lt1s";
  }

  if (elapsedMs < 5_000) {
    return "1to5s";
  }

  if (elapsedMs < 15_000) {
    return "5to15s";
  }

  if (elapsedMs < 60_000) {
    return "15to60s";
  }

  return "gte60s";
};

/** Receipt-to-index timing. Console for local debugging, Umami for p50/p95 later. */
export const reportPublishIndexTiming = ({
  elapsedMs,
  hadReceiptPostId,
  outcome
}: PublishIndexTiming): void => {
  const timing = {
    elapsedBucket: elapsedBucket(elapsedMs),
    elapsedMs,
    hadReceiptPostId,
    outcome
  };

  console.info("[Hey publish index]", timing);

  if (typeof umami === "undefined") {
    return;
  }

  umami.track("publish_index", {
    elapsedBucket: timing.elapsedBucket,
    elapsedMs: String(elapsedMs),
    hadReceiptPostId: hadReceiptPostId ? "1" : "0",
    outcome
  });
};
