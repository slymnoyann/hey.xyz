/**
 * Tokenized-stock fills and PnL, shared by the stock-pnl edge function and the
 * web client's tests. Pure: no RPC, no `npm:` imports, so Vitest and Deno load
 * the same file.
 *
 * A fill is one stock leg of one transaction, priced in USD from the same
 * transaction's receipt: the wallet's own USDC leg, or — for an ETH trade,
 * which routes ETH → USDC → stock — the intermediate USDC hop. Transfers with
 * no cash leg (a gift, an airdrop, a move between the owner's wallets) are not
 * fills; their shares are "untracked" and never count toward PnL. Shares put
 * up as collateral on Aave, and the USDC borrowed against them, are no trade.
 */

export const BASE_USDC_ADDRESS = "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913";
export const BASE_WETH_ADDRESS = "0x4200000000000000000000000000000000000006";
export const BASE_USDC_DECIMALS = 6;
export const ERC20_TRANSFER_TOPIC =
  "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

/**
 * Aave V4's vault for the Coinbase Stocks market on Base. Shares sent here are
 * put up as collateral and still belong to the wallet, and the USDC it pays
 * out is a loan: neither is a trade. Without this, 1,000 USDC borrowed against
 * ten shares was booked as ten shares sold at $100 each.
 */
export const AAVE_STOCKS_HUB_ADDRESS =
  "0xa4d5947eb727a052bae69c593ffc84247ec9864e";

/** A move between the wallet and Aave: shares stay owned, cash is debt. */
const isAaveCustodyMove = (transfer: { from: string; to: string }): boolean =>
  transfer.from.toLowerCase() === AAVE_STOCKS_HUB_ADDRESS ||
  transfer.to.toLowerCase() === AAVE_STOCKS_HUB_ADDRESS;

/**
 * Transactions whose every stock transfer is a move into or out of Aave. They
 * hold no trade, so a fill older rules stored for one has to go.
 */
export const findAaveCustodyHashes = (
  stockTransfers: readonly StockTransferRow[]
): string[] => {
  const onlyCustody = new Map<string, boolean>();

  for (const row of stockTransfers) {
    const hash = row.transactionHash.toLowerCase();
    onlyCustody.set(
      hash,
      (onlyCustody.get(hash) ?? true) && isAaveCustodyMove(row)
    );
  }

  return [...onlyCustody].filter(([, only]) => only).map(([hash]) => hash);
};

export type StockFillSide = "buy" | "sell";
export type StockFillCashAsset = "eth" | "usdc";

export interface StockTransferRow {
  /** Token contract, lowercase. */
  address: string;
  blockNumber: bigint;
  from: string;
  logIndex: number;
  to: string;
  transactionHash: string;
  value: bigint;
}

export interface ReceiptErc20Transfer {
  address: string;
  from: string;
  to: string;
  value: bigint;
}

export interface StockTxPricing {
  ethValueWei: bigint;
  transfers: ReceiptErc20Transfer[];
}

export interface StockFillToken {
  decimals: number;
  symbol: string;
}

export interface StockFill {
  blockNumber: bigint;
  cashAsset: StockFillCashAsset;
  /** Token contract, lowercase. */
  contractAddress: string;
  hash: string;
  logIndex: number;
  side: StockFillSide;
  symbol: string;
  tokenAmount: number;
  unitPriceUsd: number;
}

/** bigint base units to a JS number without going through a lossy float. */
export const unitsToNumber = (value: bigint, decimals: number): number => {
  const negative = value < 0n;
  const absolute = negative ? -value : value;
  const scale = 10n ** BigInt(decimals);
  const whole = absolute / scale;
  const fraction = absolute % scale;
  const text = `${whole}.${fraction.toString().padStart(decimals, "0")}`;
  const parsed = Number(text);

  return negative ? -parsed : parsed;
};

/** ERC-20 Transfer rows out of a receipt's raw logs. */
export const parseReceiptErc20Transfers = (
  logs: readonly {
    address: string;
    data: string;
    topics: readonly string[];
  }[]
): ReceiptErc20Transfer[] => {
  const rows: ReceiptErc20Transfer[] = [];

  for (const log of logs) {
    if (log.topics[0]?.toLowerCase() !== ERC20_TRANSFER_TOPIC) {
      continue;
    }

    const topicFrom = log.topics[1];
    const topicTo = log.topics[2];

    if (!topicFrom || !topicTo || log.data === "0x" || log.data.length < 66) {
      continue;
    }

    rows.push({
      address: log.address.toLowerCase(),
      from: `0x${topicFrom.slice(26)}`.toLowerCase(),
      to: `0x${topicTo.slice(26)}`.toLowerCase(),
      value: BigInt(log.data.slice(0, 66))
    });
  }

  return rows;
};

/**
 * Fills from the wallet's stock Transfer rows and each transaction's pricing.
 * Rows of contracts outside `tokens` are ignored, so the caller can hand over
 * every ERC-20 transfer of the wallet.
 */
export const buildStockFills = ({
  owner,
  pricingByHash,
  stockTransfers,
  tokens
}: {
  owner: string;
  pricingByHash: Map<string, StockTxPricing>;
  stockTransfers: StockTransferRow[];
  tokens: Map<string, StockFillToken>;
}): StockFill[] => {
  const ownerKey = owner.toLowerCase();
  const byTx = new Map<string, StockTransferRow[]>();

  for (const row of stockTransfers) {
    if (!tokens.has(row.address) || isAaveCustodyMove(row)) {
      continue;
    }

    const hash = row.transactionHash.toLowerCase();
    const list = byTx.get(hash) ?? [];
    list.push(row);
    byTx.set(hash, list);
  }

  const fills: StockFill[] = [];

  for (const [hash, rows] of byTx) {
    const netByContract = new Map<string, bigint>();
    const firstLog = rows.reduce((first, row) =>
      row.logIndex < first.logIndex ? row : first
    );

    for (const row of rows) {
      let net = netByContract.get(row.address) ?? 0n;
      if (row.to === ownerKey) {
        net += row.value;
      }
      if (row.from === ownerKey) {
        net -= row.value;
      }
      netByContract.set(row.address, net);
    }

    const pricing = pricingByHash.get(hash);
    let netUsdc = 0n;
    let maxInternalUsdc = 0n;
    let ownerWethOut = 0n;

    for (const transfer of pricing?.transfers ?? []) {
      // Borrowed or repaid USDC is not what the shares cost.
      if (isAaveCustodyMove(transfer)) {
        continue;
      }

      if (transfer.address === BASE_USDC_ADDRESS) {
        if (transfer.to === ownerKey) {
          netUsdc += transfer.value;
        }
        if (transfer.from === ownerKey) {
          netUsdc -= transfer.value;
        }
        if (
          transfer.from !== ownerKey &&
          transfer.to !== ownerKey &&
          transfer.value > maxInternalUsdc
        ) {
          maxInternalUsdc = transfer.value;
        }
        continue;
      }

      if (
        transfer.address === BASE_WETH_ADDRESS &&
        transfer.from === ownerKey
      ) {
        ownerWethOut += transfer.value;
      }
    }

    const paidWithEth = (pricing?.ethValueWei ?? 0n) > 0n || ownerWethOut > 0n;
    // A transaction moving several stocks against one cash leg cannot be split
    // honestly between them, so only single-stock transactions are priced.
    const movedContracts = [...netByContract].filter(([, net]) => net !== 0n);

    if (movedContracts.length !== 1) {
      continue;
    }

    const [contractAddress, netStock] = movedContracts[0] as [string, bigint];
    const token = tokens.get(contractAddress);

    if (!token) {
      continue;
    }

    const side: StockFillSide = netStock > 0n ? "buy" : "sell";
    const tokenAmount = unitsToNumber(
      netStock > 0n ? netStock : -netStock,
      token.decimals
    );
    const usdcMatchesSide =
      (side === "buy" && netUsdc < 0n) || (side === "sell" && netUsdc > 0n);
    let costUsd = 0;
    let cashAsset: StockFillCashAsset = "usdc";

    if (usdcMatchesSide) {
      costUsd = unitsToNumber(
        netUsdc > 0n ? netUsdc : -netUsdc,
        BASE_USDC_DECIMALS
      );
    } else if (paidWithEth && maxInternalUsdc > 0n) {
      costUsd = unitsToNumber(maxInternalUsdc, BASE_USDC_DECIMALS);
      cashAsset = "eth";
    }

    if (!(tokenAmount > 0) || !(costUsd > 0)) {
      continue;
    }

    fills.push({
      blockNumber: firstLog.blockNumber,
      cashAsset,
      contractAddress,
      hash,
      logIndex: firstLog.logIndex,
      side,
      symbol: token.symbol,
      tokenAmount,
      unitPriceUsd: costUsd / tokenAmount
    });
  }

  return fills.sort((left, right) =>
    left.blockNumber === right.blockNumber
      ? left.logIndex - right.logIndex
      : left.blockNumber < right.blockNumber
        ? -1
        : 1
  );
};

export interface StockPnlPosition {
  /** Dollars paid for every tracked buy. */
  boughtUsd: number;
  /** Cost basis of the shares still open, at average cost. */
  costUsd: number;
  fillCount: number;
  /** Tracked shares still open. */
  qty: number;
  /** Profit taken on tracked sells, against average cost. */
  realizedUsd: number;
  /** Dollars received for every tracked sell. */
  soldUsd: number;
  symbol: string;
}

/**
 * Average-cost book per contract, in fill order. A sell larger than the
 * tracked quantity realizes PnL only on the tracked part: the rest was bought
 * somewhere this history cannot see, and inventing a cost for it would invent
 * a profit.
 */
export const summarizeStockFills = (
  fills: readonly Pick<
    StockFill,
    "contractAddress" | "side" | "symbol" | "tokenAmount" | "unitPriceUsd"
  >[]
): Record<string, StockPnlPosition> => {
  const positions: Record<string, StockPnlPosition> = {};

  for (const fill of fills) {
    if (
      !(fill.tokenAmount > 0) ||
      !(fill.unitPriceUsd > 0) ||
      !Number.isFinite(fill.tokenAmount) ||
      !Number.isFinite(fill.unitPriceUsd)
    ) {
      continue;
    }

    const key = fill.contractAddress.toLowerCase();
    const position = positions[key] ?? {
      boughtUsd: 0,
      costUsd: 0,
      fillCount: 0,
      qty: 0,
      realizedUsd: 0,
      soldUsd: 0,
      symbol: fill.symbol
    };
    const notional = fill.tokenAmount * fill.unitPriceUsd;

    position.fillCount += 1;

    if (fill.side === "buy") {
      position.qty += fill.tokenAmount;
      position.costUsd += notional;
      position.boughtUsd += notional;
    } else {
      position.soldUsd += notional;

      if (position.qty > 0) {
        const trackedQty = Math.min(fill.tokenAmount, position.qty);
        const averageCost = position.costUsd / position.qty;
        position.realizedUsd += trackedQty * (fill.unitPriceUsd - averageCost);
        position.qty -= trackedQty;
        position.costUsd -= trackedQty * averageCost;

        if (position.qty < 1e-12) {
          position.qty = 0;
          position.costUsd = 0;
        }
      }
    }

    positions[key] = position;
  }

  return positions;
};

/**
 * Next forward window of a resumable scan, or null when `from` is past `to`.
 */
export const nextForwardWindow = (
  from: bigint,
  to: bigint,
  size: bigint
): { from: bigint; to: bigint } | null => {
  if (from > to || size < 1n) {
    return null;
  }

  const end = from + size - 1n;

  return { from, to: end < to ? end : to };
};

/** Only these errors mean "ask for fewer blocks"; a rate limit must not. */
export const isLogRangeTooLargeError = (error: unknown): boolean => {
  const message = (
    error instanceof Error ? error.message : String(error ?? "")
  ).toLowerCase();

  return [
    "block range",
    "query returned more than",
    "response size exceeded",
    "log response size",
    "too many results",
    "exceeds the max",
    "range is too large",
    "10k",
    "10000"
  ].some((needle) => message.includes(needle));
};

/** Base produces five blocks a second, and one in two until November 2026. */
export const BASE_BLOCK_SECONDS = 0.2;

/**
 * The block mined around `targetUnix`, estimated from the head. A target from
 * the time of slower blocks lands earlier than it should, never later, so a scan
 * that starts there misses nothing.
 */
export const estimateBaseBlockAt = (
  latestBlock: bigint,
  latestUnix: number,
  targetUnix: number
): bigint => {
  const blocksBack = BigInt(
    Math.max(0, Math.ceil((latestUnix - targetUnix) / BASE_BLOCK_SECONDS))
  );

  return latestBlock > blocksBack ? latestBlock - blocksBack : 0n;
};

/**
 * Some venues settle in two transactions: the wallet pays a settlement
 * contract, and a keeper later calls that contract to deliver the stock (or,
 * for a sell, the wallet sends the stock and the cash comes back later). The
 * delivery carries no cash leg of its own, so `buildStockFills` cannot price
 * it. These helpers find such legs and pair each with the wallet's payment to
 * (or from) the same counterparty in a nearby block.
 */
export interface UnpricedStockLeg {
  blockNumber: bigint;
  contractAddress: string;
  /** The address the stock came from (buy) or went to (sell). */
  counterparty: string;
  hash: string;
  logIndex: number;
  side: StockFillSide;
  symbol: string;
  tokenAmount: number;
}

export interface DeferredPayment {
  /** Amount in the asset's own unit (ETH or USDC), not in base units. */
  amount: number;
  asset: StockFillCashAsset;
  blockNumber: bigint;
  hash: string;
}

/**
 * A keeper settles well inside an hour, which is 18,000 blocks at five a second.
 * Four times that leaves room for Base to get faster still, as it did in November
 * 2026, when a window counted in slower blocks had shrunk to six minutes. Nothing
 * is paired by mistake for it: a payment only counts with the same order event in
 * both transactions (`sharesSettlementLog`), the nearest ones being looked at
 * first.
 */
export const DEFERRED_PAYMENT_WINDOW_BLOCKS = 72_000n;

/** Single-stock transactions with a stock movement but no priced fill. */
export const findUnpricedStockLegs = ({
  fills,
  owner,
  stockTransfers,
  tokens
}: {
  fills: readonly Pick<StockFill, "hash">[];
  owner: string;
  stockTransfers: StockTransferRow[];
  tokens: Map<string, StockFillToken>;
}): UnpricedStockLeg[] => {
  const ownerKey = owner.toLowerCase();
  const priced = new Set(fills.map((fill) => fill.hash.toLowerCase()));
  const byTx = new Map<string, StockTransferRow[]>();

  for (const row of stockTransfers) {
    const hash = row.transactionHash.toLowerCase();

    if (
      !tokens.has(row.address) ||
      priced.has(hash) ||
      isAaveCustodyMove(row)
    ) {
      continue;
    }

    const list = byTx.get(hash) ?? [];
    list.push(row);
    byTx.set(hash, list);
  }

  const legs: UnpricedStockLeg[] = [];

  for (const [hash, rows] of byTx) {
    const net = new Map<string, bigint>();

    for (const row of rows) {
      let value = net.get(row.address) ?? 0n;
      if (row.to === ownerKey) {
        value += row.value;
      }
      if (row.from === ownerKey) {
        value -= row.value;
      }
      net.set(row.address, value);
    }

    const moved = [...net].filter(([, value]) => value !== 0n);

    if (moved.length !== 1) {
      continue;
    }

    const [contractAddress, value] = moved[0] as [string, bigint];
    const token = tokens.get(contractAddress);
    const side: StockFillSide = value > 0n ? "buy" : "sell";
    const leg = rows.find((row) =>
      side === "buy" ? row.to === ownerKey : row.from === ownerKey
    );

    if (!token || !leg) {
      continue;
    }

    legs.push({
      blockNumber: leg.blockNumber,
      contractAddress,
      counterparty: side === "buy" ? leg.from : leg.to,
      hash,
      logIndex: leg.logIndex,
      side,
      symbol: token.symbol,
      tokenAmount: unitsToNumber(value > 0n ? value : -value, token.decimals)
    });
  }

  return legs.sort((left, right) =>
    left.blockNumber === right.blockNumber
      ? left.logIndex - right.logIndex
      : left.blockNumber < right.blockNumber
        ? -1
        : 1
  );
};

/**
 * The payment that settles `leg`: for a buy, the latest one the wallet sent
 * the counterparty at or before the delivery; for a sell, the earliest one it
 * received after handing the stock over. Payments in `used` are skipped so
 * one payment never prices two deliveries.
 */
export const rankDeferredPayments = (
  leg: Pick<UnpricedStockLeg, "blockNumber" | "side">,
  payments: readonly DeferredPayment[],
  used: ReadonlySet<string>
): DeferredPayment[] => {
  const candidates = payments.filter((payment) => {
    if (used.has(payment.hash.toLowerCase()) || !(payment.amount > 0)) {
      return false;
    }

    return leg.side === "buy"
      ? payment.blockNumber <= leg.blockNumber &&
          payment.blockNumber >=
            leg.blockNumber - DEFERRED_PAYMENT_WINDOW_BLOCKS
      : payment.blockNumber >= leg.blockNumber &&
          payment.blockNumber <=
            leg.blockNumber + DEFERRED_PAYMENT_WINDOW_BLOCKS;
  });

  return candidates.sort((left, right) =>
    left.blockNumber === right.blockNumber
      ? 0
      : left.blockNumber < right.blockNumber === (leg.side === "sell")
        ? -1
        : 1
  );
};

interface RawLog {
  address: string;
  data: string;
  topics: readonly string[];
}

const ERC20_APPROVAL_TOPIC =
  "0x8c5be1e5ebec7d5bd14f71427d1e84f3dd0314c0f7b2291e5b200ac8c7c3b925";

/**
 * Proof that a payment and a delivery belong to the same order: the
 * counterparty contract emitted the very same non-token event (same topics,
 * same data — an order id) in both transactions. Nearness alone is not
 * proof: a shared router pays out other trades' proceeds minutes later, and
 * pairing on that priced a $95 sale at $197.
 */
export const sharesSettlementLog = (
  counterparty: string,
  deliveryLogs: readonly RawLog[],
  paymentLogs: readonly RawLog[]
): boolean => {
  const key = (log: RawLog) =>
    `${log.topics.map((topic) => topic.toLowerCase()).join(",")}|${log.data.toLowerCase()}`;
  const fromCounterparty = (logs: readonly RawLog[]) =>
    logs.filter((log) => {
      const topic0 = log.topics[0]?.toLowerCase();

      return (
        log.address.toLowerCase() === counterparty &&
        topic0 !== undefined &&
        topic0 !== ERC20_TRANSFER_TOPIC &&
        topic0 !== ERC20_APPROVAL_TOPIC
      );
    });
  const deliveryKeys = new Set(fromCounterparty(deliveryLogs).map(key));

  return fromCounterparty(paymentLogs).some((log) =>
    deliveryKeys.has(key(log))
  );
};

export const matchDeferredPayment = (
  leg: Pick<UnpricedStockLeg, "blockNumber" | "side">,
  payments: readonly DeferredPayment[],
  used: ReadonlySet<string>
): DeferredPayment | null =>
  rankDeferredPayments(leg, payments, used)[0] ?? null;

/** A fill for a deferred leg, or null when the payment cannot be priced. */
export const priceDeferredLeg = (
  leg: UnpricedStockLeg,
  payment: DeferredPayment,
  ethUsd: number | null
): StockFill | null => {
  const usd =
    payment.asset === "usdc"
      ? payment.amount
      : ethUsd !== null && ethUsd > 0
        ? payment.amount * ethUsd
        : 0;

  if (!(usd > 0) || !(leg.tokenAmount > 0)) {
    return null;
  }

  return {
    blockNumber: leg.blockNumber,
    cashAsset: payment.asset,
    contractAddress: leg.contractAddress,
    hash: leg.hash,
    logIndex: leg.logIndex,
    side: leg.side,
    symbol: leg.symbol,
    tokenAmount: leg.tokenAmount,
    unitPriceUsd: usd / leg.tokenAmount
  };
};
