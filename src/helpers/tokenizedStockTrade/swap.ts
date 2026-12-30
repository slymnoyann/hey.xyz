/**
 * Swap primitives for Coinbase Tokenized Stocks on Base.
 *
 * Quoting and calldata moved to the Relay API (`relayTradeApi.ts`), so what is
 * left here is what the client still owns: the quote's shape, the wallet's
 * balances, amount parsing and formatting, and the sign-and-wait pair every
 * trade ends with. Only ever reached through a dynamic `import()` from the
 * trade panel, which itself mounts on user interaction, so `viem` never
 * touches the critical path (docs/perf-js.md).
 */
import {
  type Address,
  formatUnits,
  type Hex,
  parseUnits,
  type WalletClient
} from "viem";
import { base } from "viem/chains";
import { withBaseBuilderCode } from "@/helpers/baseBuilderCode";
import {
  BASE_USDC_ADDRESS,
  BASE_USDC_DECIMALS,
  BASE_WETH_DECIMALS,
  ERC20_ABI,
  getBasePublicClient,
  STOCK_TRADE_SLIPPAGE_BPS
} from "@/helpers/tokenizedStockTrade/chain";
import { waitForReceipt } from "@/helpers/waitForReceipt";

export type StockTradeSide = "buy" | "sell";

/**
 * What the wallet settles the trade in. The share is always the other leg, so
 * this is what the user pays with when buying and receives when selling.
 */
export type StockTradeCashAsset = "eth" | "usdc";

export interface StockSwapQuote {
  amountIn: bigint;
  amountOut: bigint;
  amountOutMinimum: bigint;
}

export interface StockTradeBalances {
  ethWei: bigint;
  tokenBalance: bigint;
  tokenDecimals: number;
  usdcBalance: bigint;
}

/** The ERC-20 that stands in for the cash asset when paying or receiving it. */
export const resolveStockTradeCashDecimals = (
  cashAsset: StockTradeCashAsset
): number => (cashAsset === "eth" ? BASE_WETH_DECIMALS : BASE_USDC_DECIMALS);

/**
 * How far a fill's own legs sit from the share's published price.
 *
 * A tokenized stock is a wrapper, and the pool it trades in can price it away
 * from the share it tracks. Neither of the two cheaper answers can see that.
 * The API's own `priceImpact` is not one of them: it is measured against a
 * reference feed that does not carry these tokens, so it reads `100` for AAPLc
 * at every size from one dollar to ten thousand while reading `5.11` for CAKEc.
 * A same-route comparison — the trade asked again at a hundredth of its size —
 * is not one either: a pool fills both at the same price, so the drift comes
 * back as a hundredth of a percent however far the pool itself sits from the
 * share. That is what let a dollar turn into eighty-four cents under a row
 * reading "0.01%".
 *
 * Measured instead against the price this app already publishes, the one on the
 * card and the chart: both legs reduced to dollars, the share leg at its NAV.
 * Negative means the trade gave up more value than it got back, which is the
 * number that stays consistent with the sheet's own "you receive" row.
 *
 * Only a trade settled in USDC has dollars in it — an ETH leg would have to be
 * converted at an ETH rate this app has no feed for, so callers read null as "no
 * measurement" and drop the row rather than print a figure that is wrong by the
 * price of ETH. A token the catalog publishes no price for is the same null.
 */
export const resolveStockTradePriceImpactBps = ({
  amountIn,
  amountOut,
  cashAsset,
  navPriceUsd,
  payDecimals,
  receiveDecimals,
  side
}: {
  amountIn: bigint;
  amountOut: bigint;
  cashAsset: StockTradeCashAsset;
  navPriceUsd: number | null;
  payDecimals: number;
  receiveDecimals: number;
  side: StockTradeSide;
}): number | null => {
  if (cashAsset !== "usdc" || !(navPriceUsd !== null && navPriceUsd > 0)) {
    return null;
  }

  const paid = stockTradeAmountToNumber(amountIn, payDecimals);
  const received = stockTradeAmountToNumber(amountOut, receiveDecimals);

  if (!(paid > 0) || !(received > 0)) {
    return null;
  }

  const paidUsd = side === "buy" ? paid : paid * navPriceUsd;
  const receivedUsd = side === "buy" ? received * navPriceUsd : received;

  return Math.round(((receivedUsd - paidUsd) / paidUsd) * 10_000);
};

export const applyStockTradeSlippage = (amountOut: bigint): bigint =>
  (amountOut * BigInt(10_000 - STOCK_TRADE_SLIPPAGE_BPS)) / 10_000n;

export const readStockTradeBalances = async ({
  owner,
  token
}: {
  owner: Address;
  token: Address;
}): Promise<StockTradeBalances> => {
  const client = getBasePublicClient();
  const [ethWei, results] = await Promise.all([
    client.getBalance({ address: owner }),
    client.multicall({
      allowFailure: false,
      contracts: [
        {
          abi: ERC20_ABI,
          address: BASE_USDC_ADDRESS,
          args: [owner],
          functionName: "balanceOf" as const
        },
        {
          abi: ERC20_ABI,
          address: token,
          args: [owner],
          functionName: "balanceOf" as const
        },
        {
          abi: ERC20_ABI,
          address: token,
          functionName: "decimals" as const
        }
      ]
    })
  ]);

  const [usdcBalance, tokenBalance, tokenDecimals] = results;

  return {
    ethWei,
    tokenBalance,
    tokenDecimals: Number(tokenDecimals),
    usdcBalance
  };
};

export const parseStockTradeAmount = (
  value: string,
  decimals: number
): bigint | null => {
  try {
    const parsed = parseUnits(value as `${number}`, decimals);

    return parsed > 0n ? parsed : null;
  } catch {
    return null;
  }
};

/**
 * Whether `balance` covers `amount`.
 *
 * A missing balance read and an unparsed amount both mean "nothing to compare
 * yet", not "not enough": the panel prints its own copy for a failed read, and an
 * empty or malformed amount already keeps the trade button disabled on its own.
 * Counting them as an insufficiency told someone who had typed nothing that they
 * were short of funds while their real balance sat on screen next to it.
 */
export const coversStockTradeAmount = (
  balance: bigint | null,
  amount: bigint | null
): boolean => balance === null || amount === null || balance >= amount;

/**
 * The dollars one share changed hands for, off a trade's own legs.
 *
 * Both directions reduce to dollars per share, so one division covers them, but
 * only a trade the wallet actually settled in USDC has dollars in it: an ETH
 * trade's legs are ETH against shares, and labelling that ratio as USD would
 * print a number that is wrong by the price of ETH. Callers pass only USDC
 * trades and read null as "no price to show".
 */
export const resolveStockTradeExecutionPriceUsd = ({
  amountIn,
  amountOut,
  payDecimals,
  receiveDecimals,
  side
}: {
  amountIn: bigint;
  amountOut: bigint;
  payDecimals: number;
  receiveDecimals: number;
  side: StockTradeSide;
}): number | null => {
  if (amountIn <= 0n) {
    return null;
  }

  const paid = stockTradeAmountToNumber(amountIn, payDecimals);
  const received = stockTradeAmountToNumber(amountOut, receiveDecimals);

  if (!(paid > 0) || !(received > 0)) {
    return null;
  }

  const executionPriceUsd = side === "buy" ? paid / received : received / paid;

  return executionPriceUsd > 0 ? executionPriceUsd : null;
};

export const readErc20Allowance = async ({
  owner,
  spender,
  token
}: {
  owner: Address;
  spender: Address;
  token: Address;
}): Promise<bigint> =>
  getBasePublicClient().readContract({
    abi: [
      {
        inputs: [
          { name: "owner", type: "address" },
          { name: "spender", type: "address" }
        ],
        name: "allowance",
        outputs: [{ name: "", type: "uint256" }],
        stateMutability: "view",
        type: "function"
      }
    ] as const,
    address: token,
    args: [owner, spender],
    functionName: "allowance"
  });

export const waitForBaseStockTrade = (hash: Hex) =>
  waitForReceipt(getBasePublicClient(), { hash });

/**
 * Sends a self-funded Base transaction from the connected owner wallet. The
 * signless session key cannot sign here: it is bound to Lens Chain (id 232), so
 * Base writes always go through the EOA the user connected with.
 */
export const sendBaseStockTransaction = async (
  walletClient: WalletClient,
  { data, to, value = 0n }: { data: Hex; to: Address; value?: bigint }
): Promise<Hex> => {
  const account = walletClient.account;

  if (!account) {
    throw new Error("Wallet account required");
  }

  return walletClient.sendTransaction({
    account,
    chain: base,
    data: withBaseBuilderCode(base.id, data),
    to,
    value
  });
};

const ERC20_TRANSFER_EVENT = {
  inputs: [
    { indexed: true, name: "from", type: "address" },
    { indexed: true, name: "to", type: "address" },
    { indexed: false, name: "value", type: "uint256" }
  ],
  name: "Transfer",
  type: "event"
} as const;

/** Five minutes: Base has had a block every 0.2 seconds since November 2026. */
const RECENT_BLOCKS = 1500n;

/**
 * Recovers the Base transaction hash of a just-settled stock buy or sell when
 * WalletConnect dropped the `sendTransaction` response and settlement was
 * detected via balance polling instead. Scans only a short tail of recent
 * blocks so public Base RPCs answer quickly.
 */
export const findRecentStockTradeTxHash = async ({
  lookbackBlocks = RECENT_BLOCKS,
  owner,
  side,
  tokenAddress
}: {
  lookbackBlocks?: bigint;
  owner: Address;
  side: StockTradeSide;
  tokenAddress: Address;
}): Promise<Hex | null> => {
  try {
    const client = getBasePublicClient();
    const latestBlock = await client.getBlockNumber();
    const fromBlock =
      latestBlock > lookbackBlocks ? latestBlock - lookbackBlocks : 0n;
    const logs = await client.getLogs({
      address: tokenAddress,
      args: side === "buy" ? { to: owner } : { from: owner },
      event: ERC20_TRANSFER_EVENT,
      fromBlock,
      toBlock: latestBlock
    });

    for (let index = logs.length - 1; index >= 0; index -= 1) {
      const hash = logs[index]?.transactionHash;

      if (hash) {
        return hash;
      }
    }

    return null;
  } catch {
    return null;
  }
};

export const stockTradeAmountToNumber = (
  value: bigint,
  decimals: number
): number => Number(formatUnits(value, decimals));

/** Exact decimal string, safe for prefilling the amount input. */
export const formatStockTradeAmount = (
  value: bigint,
  decimals: number
): string => formatUnits(value, decimals);

/**
 * Formats a whole balance for the "Max" button.
 *
 * ETH is why this is not just `formatStockTradeAmount`: at 18 decimals a real
 * balance renders as eighteen unreadable digits ("0.002134567890123456"), and
 * the wei given up by trimming are worth far less than being able to read the
 * number. USDC and the shares are already at or below the cap and are returned
 * unchanged, so this only ever shortens the ETH case.
 */
export const formatStockTradeMaxAmount = (
  value: bigint,
  decimals: number,
  maxFractionDigits = 8
): string => {
  if (decimals <= maxFractionDigits) {
    return formatStockTradeAmount(value, decimals);
  }

  const scale = 10n ** BigInt(decimals - maxFractionDigits);

  return formatStockTradeAmount((value / scale) * scale, decimals);
};
