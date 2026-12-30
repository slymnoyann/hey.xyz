import { getEventSelector, type Hex, toHex } from "npm:viem@2.21.54";

export const PREMIUM_CONTRACT_ADDRESS =
  "0xca5bF1Bc5179936cAe9c60913496B54b77d1B17b" as const;

export const PREMIUM_SCAN_FROM_BLOCK = 5_841_012n;

export const PREMIUM_DEPLOY_FROM_BLOCK = PREMIUM_SCAN_FROM_BLOCK;

/** Public Lens RPC times out on 100k-block getLogs (~40s). Keep windows small. */
export const PREMIUM_LOG_CHUNK_SIZE = 20_000n;

export const PREMIUM_LOG_CHUNK_MIN = 1_000n;

export const PREMIUM_RPC_TIMEOUT_MS = 20_000;

export const LENS_CHAIN_ID = 232;

export const DEFAULT_LENS_RPC_URL = "https://rpc.lens.xyz";

export const LENS_MULTICALL3_ADDRESS =
  "0x6b6dEa4D80e3077D076733A04c48F63c3BA49320" as const;

export const LENS_GRAPHQL_URL = "https://api.lens.xyz/graphql";

export const PREMIUM_TIER_NONE = 0;
export const PREMIUM_TIER_BASIC = 1;
export const PREMIUM_TIER_PRO = 2;
export const PREMIUM_TIER_ENTERPRISE = 3;

export const PREMIUM_SUBSCRIPTION_READ_ABI = [
  {
    inputs: [{ name: "user", type: "address" }],
    name: "tierOf",
    outputs: [{ name: "", type: "uint8" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [{ name: "user", type: "address" }],
    name: "expiryOf",
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function"
  }
] as const;

export const PREMIUM_SUBSCRIPTION_EVENTS_ABI = [
  {
    anonymous: false,
    inputs: [
      { indexed: true, name: "subscriber", type: "address" },
      { indexed: true, name: "tier", type: "uint8" },
      { indexed: false, name: "expiresAt", type: "uint256" },
      { indexed: false, name: "pricePaid", type: "uint256" }
    ],
    name: "Subscribed",
    type: "event"
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, name: "subscriber", type: "address" },
      { indexed: true, name: "oldTier", type: "uint8" },
      { indexed: true, name: "newTier", type: "uint8" },
      { indexed: false, name: "expiresAt", type: "uint256" },
      { indexed: false, name: "upgradeCost", type: "uint256" }
    ],
    name: "TierUpgraded",
    type: "event"
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, name: "from", type: "address" },
      { indexed: true, name: "to", type: "address" },
      { indexed: true, name: "tier", type: "uint8" },
      { indexed: false, name: "expiresAt", type: "uint256" },
      { indexed: false, name: "pricePaid", type: "uint256" }
    ],
    name: "GiftSent",
    type: "event"
  }
] as const;

export const PREMIUM_SUBSCRIBED_TOPIC = getEventSelector(
  "event Subscribed(address indexed subscriber, uint8 indexed tier, uint256 expiresAt, uint256 pricePaid)"
);

export const PREMIUM_TIER_UPGRADED_TOPIC = getEventSelector(
  "event TierUpgraded(address indexed subscriber, uint8 indexed oldTier, uint8 indexed newTier, uint256 expiresAt, uint256 upgradeCost)"
);

export const PREMIUM_GIFT_SENT_TOPIC = getEventSelector(
  "event GiftSent(address indexed from, address indexed to, uint8 indexed tier, uint256 expiresAt, uint256 pricePaid)"
);

export const PREMIUM_EVENT_TOPICS = [
  PREMIUM_SUBSCRIBED_TOPIC,
  PREMIUM_TIER_UPGRADED_TOPIC,
  PREMIUM_GIFT_SENT_TOPIC
] as const;

export const normalizeAddress = (address: string): string =>
  address.toLowerCase();

const isLikelyRpcRangeError = (error: unknown): boolean => {
  const message =
    error instanceof Error
      ? `${error.message} ${String(error.cause ?? "")}`
      : String(error);

  return /range|too many|limit|query returned more|response size|timeout|exceed/i.test(
    message
  );
};

export interface FetchPremiumLogsOptions {
  deadlineAt?: number;
  now?: () => number;
}

export interface FetchPremiumLogsResult {
  complete: boolean;
  logs: Array<{ topics?: readonly Hex[] | Hex[] }>;
  rpcError?: string;
  scannedToBlock: bigint | null;
}

export const fetchPremiumSubscriptionLogs = async (
  client: {
    request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  },
  fromBlock: bigint,
  toBlock: bigint,
  options: FetchPremiumLogsOptions = {}
): Promise<FetchPremiumLogsResult> => {
  if (fromBlock > toBlock) {
    return { complete: true, logs: [], scannedToBlock: toBlock };
  }

  const now = options.now ?? Date.now;
  const collected: Array<{ topics?: readonly Hex[] | Hex[] }> = [];
  let start = fromBlock;
  let chunk = PREMIUM_LOG_CHUNK_SIZE;
  let scannedToBlock: bigint | null = null;

  while (start <= toBlock) {
    if (options.deadlineAt !== undefined && now() >= options.deadlineAt) {
      return { complete: false, logs: collected, scannedToBlock };
    }

    if (
      options.deadlineAt !== undefined &&
      options.deadlineAt - now() < PREMIUM_RPC_TIMEOUT_MS
    ) {
      return { complete: false, logs: collected, scannedToBlock };
    }

    const end = start + chunk - 1n > toBlock ? toBlock : start + chunk - 1n;

    try {
      const raw = await client.request({
        method: "eth_getLogs",
        params: [
          {
            address: PREMIUM_CONTRACT_ADDRESS,
            fromBlock: toHex(start),
            toBlock: toHex(end),
            topics: [PREMIUM_EVENT_TOPICS]
          }
        ]
      });

      collected.push(...(raw as Array<{ topics?: readonly Hex[] | Hex[] }>));
      scannedToBlock = end;
      start = end + 1n;
    } catch (error) {
      if (chunk > PREMIUM_LOG_CHUNK_MIN && isLikelyRpcRangeError(error)) {
        const nextChunk = chunk / 5n;
        chunk =
          nextChunk < PREMIUM_LOG_CHUNK_MIN ? PREMIUM_LOG_CHUNK_MIN : nextChunk;
        continue;
      }

      return {
        complete: false,
        logs: collected,
        rpcError: error instanceof Error ? error.message : String(error),
        scannedToBlock
      };
    }
  }

  return { complete: true, logs: collected, scannedToBlock: toBlock };
};

export const isPremiumSubscriptionActive = (expiryUnix: bigint): boolean => {
  if (expiryUnix === 0n) {
    return false;
  }

  return expiryUnix > BigInt(Math.floor(Date.now() / 1000));
};
