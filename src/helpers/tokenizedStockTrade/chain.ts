/**
 * Base chain plumbing for tokenized-stock trades.
 *
 * Quotes and calldata now come from the Relay API through the `relay-trade`
 * Edge Function, so what is left here is the state the client still has to read
 * itself: balances, decimals and the chain the wallet signs on. No pool, factory
 * or router address is needed, because the recipe names its own targets.
 *
 * Nothing here may be reachable from the feed/LCP graph: this module pulls
 * `viem` and a Base RPC transport, so it is only ever reached through a dynamic
 * `import()` from the lazily mounted stock card (docs/perf-js.md).
 *
 * Liquidity notes verified against Base mainnet (chain id 8453): Coinbase
 * Tokenized Stocks are quoted in USDC, and every step Relay returns is a plain
 * transaction — an ERC-20 `approve` then the swap, or the swap alone for native
 * ETH — so the sheet signs calldata as given and Permit2 is never involved.
 */
import { createPublicClient, fallback, http } from "viem";
import { base } from "viem/chains";
import { BASE_RPC_URLS } from "@/data/rpcs";

export const BASE_CHAIN_ID = base.id;
export const BASE_USDC_ADDRESS =
  "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913" as const;
export const BASE_USDC_DECIMALS = 6;
export const BASE_USDC_SYMBOL = "USDC";

/**
 * Wrapped ETH. Only its decimals are needed: the API settles native ETH itself,
 * wrapping on the way in and unwrapping on the way out, and these eighteen are
 * what an ETH amount is denominated in.
 */
export const BASE_WETH_DECIMALS = 18;
export const BASE_ETH_SYMBOL = "ETH";
export const EVM_ADDRESS_PATTERN = /^0x[a-fA-F0-9]{40}$/;

/**
 * Thin pools move a lot on small trades, so 2% absorbs normal oracle-to-pool
 * drift without handing a sandwich bot a wide window. The proxy fixes Relay's
 * own tolerance at this same figure, and it is reused here to derive the floor
 * off a quoted output.
 */
export const STOCK_TRADE_SLIPPAGE_BPS = 200;

/**
 * Gas floor, not a gas estimate: an `approve` plus a swap on Base costs well
 * under 0.00002 ETH, so this only catches a wallet that cannot pay at all.
 */
export const STOCK_TRADE_GAS_RESERVE_WEI = 20_000_000_000_000n;

export const ERC20_ABI = [
  {
    inputs: [{ name: "account", type: "address" }],
    name: "balanceOf",
    outputs: [{ name: "balance", type: "uint256" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [],
    name: "decimals",
    outputs: [{ name: "decimals", type: "uint8" }],
    stateMutability: "view",
    type: "function"
  }
] as const;

/**
 * Ordered Base transports: each endpoint fails fast (`retryCount: 0`). Any
 * non-OK HTTP status is treated as "skip this provider" so `fallback` walks the
 * next URL. `rank` stays off so the `BASE_RPC_URLS` order stays predictable.
 */
export const createBaseFallbackTransport = (options?: {
  batch?: boolean | { batchSize: number; wait: number };
  timeout?: number;
}) =>
  fallback(
    BASE_RPC_URLS.map((url) =>
      http(url, {
        batch: options?.batch,
        fetchFn: async (input, init) => {
          const response = await fetch(input, init);

          // Throttled / forbidden / broken hosts must not burn retries —
          // fall through to the next URL in `BASE_RPC_URLS`.
          if (!response.ok) {
            throw new Error(
              `Base RPC provider returned ${response.status}, skipping ${url}`
            );
          }

          return response;
        },
        retryCount: 0,
        timeout: options?.timeout ?? 10_000
      })
    ),
    {
      rank: false,
      retryCount: Math.max(BASE_RPC_URLS.length - 1, 1)
    }
  );

/**
 * Public Base endpoints rate-limit aggressively, and a balance read that 429s
 * would grey out a tradable card, so reads walk an ordered list of endpoints
 * instead of trusting one.
 */
const buildBasePublicClient = () =>
  createPublicClient({
    chain: base,
    transport: createBaseFallbackTransport()
  });

let basePublicClient: ReturnType<typeof buildBasePublicClient> | null = null;

export const getBasePublicClient = () => {
  basePublicClient ??= buildBasePublicClient();

  return basePublicClient;
};
