/**
 * Ordered Base mainnet endpoints for browser reads the API does not proxy
 * (tokenized-stock pools, quotes, balances, cost-basis scans) and for server
 * Chainlink history walks. A 403/429/5xx on one host must move to the next —
 * never stick on a forbidden or throttled provider.
 *
 * Public endpoints lead: `mainnet.base.org` rate-limits hard (429) under the
 * browser's concurrent multicalls, so it stays last as a final fallback.
 * Override server-side with `HEY_BASE_RPC_URL` (comma-separated) where supported.
 *
 * URLs only: this module is reachable from the wagmi chain config, so it must
 * never import `viem`.
 */
export const BASE_RPC_URLS = [
  "https://base.drpc.org",
  "https://gateway.tenderly.co/public/base",
  "https://base.public.blockpi.network/v1/rpc/public",
  "https://base.api.onfinality.io/public",
  "https://base-mainnet.public.blastapi.io",
  "https://api.zan.top/base-mainnet",
  "https://mainnet.base.org"
] as const;

export const PRIMARY_LENS_RPC_URL = "https://rpc.lens.xyz";

/** Primary Lens RPC URL (direct HTTP calls without viem fallback). */
export const RPCS = [PRIMARY_LENS_RPC_URL];
