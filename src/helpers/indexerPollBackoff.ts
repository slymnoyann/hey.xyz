/** Fast indexer polling after on-chain receipt (post publish / repost flows). */
export const INDEXER_POLL_INITIAL_DELAY_MS = 200;
export const INDEXER_POLL_MAX_DELAY_MS = 2500;
/** Tighter publish poll after on-chain receipt. */
export const INDEXER_POLL_PUBLISH_INITIAL_DELAY_MS = 400;
export const INDEXER_POLL_PUBLISH_MAX_DELAY_MS = 1500;
/** Fee catch-up poll after publish give-up. */
export const INDEXER_POLL_FEE_CATCHUP_INITIAL_DELAY_MS = 500;
export const INDEXER_POLL_FEE_CATCHUP_MAX_DELAY_MS = 2000;
/** Initial wait after on-chain receipt; Lens indexer often lags behind RPC. */
export const INDEXER_POLL_DEFAULT_TIMEOUT_MS = 10_000;
/** Extended background poll when the initial wait times out but the tx succeeded. */
export const INDEXER_POLL_EXTENDED_TIMEOUT_MS = 15_000;
/** Quiet "still showing up" line. Most posts are indexed before this. */
export const PUBLISH_DELAY_NOTICE_MS = 8_000;
/** 5xx and transport failures. 1s, 2s, 4s, 8s, then stay at 8s. */
export const INDEXER_NETWORK_BACKOFF_BASE_MS = 1_000;
export const INDEXER_NETWORK_BACKOFF_CAP_MS = 15_000;

export const indexerNetworkBackoffMs = (attempt: number): number => {
  const step = Math.min(Math.max(0, attempt), 3);
  const base = INDEXER_NETWORK_BACKOFF_BASE_MS * 2 ** step;
  const jittered = base + Math.floor(Math.random() * base * 0.25);

  return Math.min(INDEXER_NETWORK_BACKOFF_CAP_MS, jittered);
};
/**
 * Keep watching for indexer after publish give-up so fee can run when the post
 * appears. Past this the post is recorded as not indexed (`indexer_timeout`).
 * 180s: the Lens indexer can lag well past a minute under load.
 */
export const INDEXER_POLL_FEE_CATCHUP_TIMEOUT_MS = 180_000;
/**
 * Catch-up while the Lens indexer is known to be stalled (lensIndexerLag):
 * the post cannot show up in minutes, so poll slowly for longer instead of
 * every two seconds into a timeout.
 */
export const INDEXER_LAG_CATCHUP_TIMEOUT_MS = 30 * 60_000;
export const INDEXER_LAG_CATCHUP_INITIAL_DELAY_MS = 15_000;
export const INDEXER_LAG_CATCHUP_MAX_DELAY_MS = 30_000;
/** Short poll before fee resume when the post was not indexed yet. */
export const INDEXER_POLL_FEE_RESUME_TIMEOUT_MS = 45_000;
/** Lens GraphQL transactionStatus wait for settings / edit / manager flows. */
export const INDEXER_POLL_TRANSACTION_STATUS_TIMEOUT_MS = 60_000;
/** How long someone waits for Lens once the network itself has said yes. */
export const INDEXER_SETTLE_PATIENCE_MS = 4_000;
/**
 * How often publish polls transactionStatus. This only detects indexer
 * failure. It does not block the post lookup.
 */
export const INDEXER_POLL_TRANSACTION_STATUS_INTERVAL_MS = 2_000;
