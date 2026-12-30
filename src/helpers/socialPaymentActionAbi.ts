const AUTHOR_EARNINGS_WEI_FOR_FEED_POST_ABI_ITEM = {
  inputs: [
    { name: "feed", type: "address" },
    { name: "postId", type: "uint256" }
  ],
  name: "authorEarningsWeiForFeedPost",
  outputs: [{ type: "uint256" }],
  stateMutability: "view",
  type: "function"
} as const;

/** Multicall-safe: only `authorEarningsWeiForFeedPost` so `result` is reliably `bigint`. */
export const SOCIAL_PAYMENT_AUTHOR_EARNINGS_READ_ABI = [
  AUTHOR_EARNINGS_WEI_FOR_FEED_POST_ABI_ITEM
] as const;

/** Minimal ABI for read-only Social Payment post-action views (feed-scoped author balance). */
export const SOCIAL_PAYMENT_ACTION_READ_ABI = [
  AUTHOR_EARNINGS_WEI_FOR_FEED_POST_ABI_ITEM,
  {
    inputs: [],
    name: "treasury",
    outputs: [{ type: "address" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [],
    name: "actionHub",
    outputs: [{ type: "address" }],
    stateMutability: "view",
    type: "function"
  }
] as const;
