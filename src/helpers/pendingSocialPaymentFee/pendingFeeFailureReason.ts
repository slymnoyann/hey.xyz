export type PendingSocialPaymentFeeFailureReason =
  | "insufficient_balance"
  | "signless_unhealthy"
  | "wallet_disconnected"
  | "batch_failed"
  | "user_abandoned"
  | "fee_retry_timeout"
  | "indexer_timeout"
  | "indexer_unknown";
