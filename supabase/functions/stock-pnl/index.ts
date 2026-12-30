import { createClient } from "npm:@supabase/supabase-js@2.49.8";
import {
  clientIpFromRequest,
  consumeEdgeRateBudget,
  consumeEdgeRateLimit,
  hashRateLimitKeyPart
} from "../_shared/edgeRateLimit.ts";
import {
  BASE_USDC_ADDRESS,
  buildStockFills,
  DEFERRED_PAYMENT_WINDOW_BLOCKS,
  type DeferredPayment,
  findAaveCustodyHashes,
  findUnpricedStockLegs,
  parseReceiptErc20Transfers,
  priceDeferredLeg,
  rankDeferredPayments,
  type StockFill,
  type StockFillToken,
  type StockTransferRow,
  type StockTxPricing,
  sharesSettlementLog,
  summarizeStockFills
} from "../_shared/stockCostBasis.ts";

/**
 * Net PnL for a wallet's tokenized stocks.
 *
 * The wallet's stock Transfer history comes from Alchemy
 * (`alchemy_getAssetTransfers`): public Base RPCs cap `eth_getLogs` at
 * 100–1024 blocks, which cannot cover months of history. Each transfer's
 * transaction receipt prices it in USD (see `_shared/stockCostBasis.ts`), and
 * the priced fills are stored in `stock_cost_fills`, so a wallet is read once
 * and then only from the block after the last scan.
 *
 * Anyone may ask about any address: the inputs are public chain data and the
 * rows are rebuilt from the chain here, never taken from the caller.
 */

const ALCHEMY_BASE_URL = "https://base-mainnet.g.alchemy.com/v2/";
const COINBASE_CATALOG_URL =
  "https://api.coinbase.com/v1/tokenized-stocks?page_size=500";
const OWNER_PATTERN = /^0x[0-9a-f]{40}$/;
const RATE_LIMIT = 20;
const RATE_WINDOW_SECONDS = 60;
/**
 * Alchemy free tier: 30M compute units a month, 300 CU per second. Costs per
 * call from Alchemy's table; a batch is charged per call inside it.
 */
const CU_BLOCK_NUMBER = 10;
const CU_ASSET_TRANSFERS = 120;
const CU_TX_PRICING = 40; // receipt (20) + transaction (20)
const CU_ETH_CALL = 26;
/**
 * Bumped when the pricing rules change: a wallet read with older rules is
 * read again from the start. 2 added two-transaction settlements; 3 links
 * them only through a shared order event, so 2's nearness-only pairs are
 * dropped and rebuilt; 4 stops reading Aave collateral and loans as trades.
 */
const PIPELINE_VERSION = 4;
/** Candidate payments checked per deferred leg (one receipt read each). */
const MAX_PAYMENT_CANDIDATES = 3;
const CU_RECEIPT = 20;
/** Chainlink ETH/USD on Base, read at a payment's block for ETH-paid trades. */
const CHAINLINK_ETH_USD_FEED = "0x71041dddad3595F9CEd3DcCFBe3D1F4b0a16Bb70";
const LATEST_ROUND_DATA_SELECTOR = "0xfeaf968c";
/**
 * Shared by every caller, per UTC-day window: 800k a day stays under 25M a
 * month and leaves room for anything else on the same key. Past it, wallets
 * are answered from what is already stored until the window resets.
 */
const DAILY_CU_BUDGET = 800_000;
const CU_BUDGET_KEY = "stock-pnl:alchemy-cu";
/** Under the 300 CU/s cap, with margin for a second isolate. */
const CU_PER_SECOND = 280;
/** A wallet scanned this recently is answered from the table alone. */
const RESCAN_AFTER_MS = 10 * 60_000;
/** A history still being read resumes sooner. */
const RESUME_AFTER_MS = 30_000;
/**
 * Pages of 1000 transfers per direction per request; the rest resumes next
 * time. One page already holds far more than a run prices (70 transactions),
 * so a second page only spent CU on rows the run then dropped.
 */
const MAX_TRANSFER_PAGES = 1;
/** 7 transactions = 14 calls = 280 CU: one batch per second. */
const RECEIPT_BATCH_SIZE = 7;
/** ~2,800 CU and ~10s; a longer history is priced over the next visits. */
const MAX_PRICED_TX_PER_RUN = 70;
const CATALOG_TTL_MS = 30 * 60_000;
const FETCH_TIMEOUT_MS = 15_000;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

let cuWindowStart = 0;
let cuInWindow = 0;

/** Holds a call back until it fits in this second's CU allowance. */
const paceCu = async (cost: number): Promise<void> => {
  let now = Date.now();

  if (now - cuWindowStart >= 1000) {
    cuWindowStart = now;
    cuInWindow = 0;
  }

  if (cuInWindow + cost > CU_PER_SECOND && cuInWindow > 0) {
    await sleep(1000 - (now - cuWindowStart) + 25);
    now = Date.now();
    cuWindowStart = now;
    cuInWindow = 0;
  }

  cuInWindow += cost;
};

const corsHeaders = {
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Origin": "*"
};

const jsonResponse = (status: number, payload: Record<string, unknown>) =>
  new Response(JSON.stringify(payload), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
    status
  });

const fetchJson = async (url: string, init?: RequestInit): Promise<unknown> => {
  const response = await fetch(url, {
    ...init,
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS)
  });

  if (!response.ok) {
    throw new Error(`${new URL(url).host} answered ${response.status}`);
  }

  return response.json();
};

let catalogCache: { at: number; tokens: Map<string, StockFillToken> } | null =
  null;

/** Every tokenized stock contract, lowercase, with its symbol and decimals. */
const readStockCatalog = async (): Promise<Map<string, StockFillToken>> => {
  if (catalogCache && Date.now() - catalogCache.at < CATALOG_TTL_MS) {
    return catalogCache.tokens;
  }

  const tokens = new Map<string, StockFillToken>();
  let pageToken = "";

  for (let page = 0; page < 5; page++) {
    const payload = (await fetchJson(
      pageToken
        ? `${COINBASE_CATALOG_URL}&page_token=${encodeURIComponent(pageToken)}`
        : COINBASE_CATALOG_URL
    )) as {
      next_page_token?: string | null;
      tokens?: {
        contract_address?: string;
        decimals?: number;
        symbol?: string;
      }[];
    };

    for (const token of payload.tokens ?? []) {
      const address = token.contract_address?.toLowerCase() ?? "";

      if (OWNER_PATTERN.test(address) && token.symbol) {
        tokens.set(address, {
          decimals: Number.isInteger(token.decimals)
            ? Number(token.decimals)
            : 8,
          symbol: token.symbol
        });
      }
    }

    pageToken = payload.next_page_token ?? "";

    if (!pageToken) {
      break;
    }
  }

  if (tokens.size === 0) {
    throw new Error("Tokenized stock catalog is empty");
  }

  catalogCache = { at: Date.now(), tokens };
  return tokens;
};

interface JsonRpcResult<T> {
  error?: { message?: string };
  id: number;
  result?: T;
}

/** POST to Alchemy within the CU pace, with one retry after a 429. */
const alchemyPost = async (
  apiKey: string,
  body: unknown,
  cost: number
): Promise<unknown> => {
  await paceCu(cost);

  try {
    return await fetchJson(`${ALCHEMY_BASE_URL}${apiKey}`, {
      body: JSON.stringify(body),
      headers: { "Content-Type": "application/json" },
      method: "POST"
    });
  } catch (error) {
    if (!String(error).includes("429")) {
      throw error;
    }

    await sleep(1100);
    await paceCu(cost);

    return fetchJson(`${ALCHEMY_BASE_URL}${apiKey}`, {
      body: JSON.stringify(body),
      headers: { "Content-Type": "application/json" },
      method: "POST"
    });
  }
};

const alchemyCall = async <T>(
  apiKey: string,
  method: string,
  params: unknown[],
  cost: number
): Promise<T> => {
  const payload = (await alchemyPost(
    apiKey,
    { id: 1, jsonrpc: "2.0", method, params },
    cost
  )) as JsonRpcResult<T>;

  if (payload.error || payload.result === undefined) {
    throw new Error(payload.error?.message ?? `${method} returned no result`);
  }

  return payload.result;
};

interface AssetTransfer {
  blockNum: string;
  from: string;
  hash: string;
  rawContract?: { address?: string; value?: string };
  to: string | null;
  uniqueId?: string;
}

/**
 * The wallet's stock transfers in one direction, oldest first. Returns the
 * last block it fully covered, which is below `toBlock` only when the page
 * cap cut the walk short.
 */
const readStockTransfers = async (
  apiKey: string,
  direction: "fromAddress" | "toAddress",
  owner: string,
  contracts: string[] | null,
  fromBlock: bigint,
  toBlock: bigint,
  /** Approves the CU of each page after the first, which the caller prepaid. */
  spendExtraPage: () => Promise<boolean>
): Promise<{ coveredTo: bigint; rows: StockTransferRow[] }> => {
  const rows: StockTransferRow[] = [];
  let pageKey: string | undefined;

  for (let page = 0; page < MAX_TRANSFER_PAGES; page++) {
    if (page > 0 && !(await spendExtraPage())) {
      break;
    }

    const result = await alchemyCall<{
      pageKey?: string;
      transfers: AssetTransfer[];
    }>(
      apiKey,
      "alchemy_getAssetTransfers",
      [
        {
          category: ["erc20"],
          ...(contracts ? { contractAddresses: contracts } : {}),
          excludeZeroValue: true,
          fromBlock: `0x${fromBlock.toString(16)}`,
          maxCount: "0x3e8",
          order: "asc",
          toBlock: `0x${toBlock.toString(16)}`,
          withMetadata: false,
          [direction]: owner,
          ...(pageKey ? { pageKey } : {})
        }
      ],
      CU_ASSET_TRANSFERS
    );

    for (const transfer of result.transfers) {
      const address = transfer.rawContract?.address?.toLowerCase();
      const raw = transfer.rawContract?.value;

      if (!address || !raw || !transfer.to) {
        continue;
      }

      rows.push({
        address,
        blockNumber: BigInt(transfer.blockNum),
        from: transfer.from.toLowerCase(),
        logIndex: Number(transfer.uniqueId?.split(":").at(-1) ?? 0),
        to: transfer.to.toLowerCase(),
        transactionHash: transfer.hash.toLowerCase(),
        value: BigInt(raw)
      });
    }

    pageKey = result.pageKey;

    if (!pageKey) {
      return { coveredTo: toBlock, rows };
    }
  }

  // Cut short: everything before the last block seen is complete; that block
  // itself is read again next time (the upsert makes the repeat harmless).
  const lastBlock = rows.at(-1)?.blockNumber ?? fromBlock;

  return {
    coveredTo: lastBlock > fromBlock ? lastBlock - 1n : fromBlock - 1n,
    rows
  };
};

/** Receipt transfers and native value for each transaction, batched. */
const readTxPricing = async (
  apiKey: string,
  hashes: string[]
): Promise<Map<string, StockTxPricing>> => {
  const pricing = new Map<string, StockTxPricing>();

  for (let offset = 0; offset < hashes.length; offset += RECEIPT_BATCH_SIZE) {
    const slice = hashes.slice(offset, offset + RECEIPT_BATCH_SIZE);
    const body = slice.flatMap((hash, index) => [
      {
        id: index * 2,
        jsonrpc: "2.0",
        method: "eth_getTransactionReceipt",
        params: [hash]
      },
      {
        id: index * 2 + 1,
        jsonrpc: "2.0",
        method: "eth_getTransactionByHash",
        params: [hash]
      }
    ]);
    const answers = (await alchemyPost(
      apiKey,
      body,
      slice.length * CU_TX_PRICING
    )) as JsonRpcResult<{
      logs?: { address: string; data: string; topics: string[] }[];
      value?: string;
    } | null>[];
    const byId = new Map(answers.map((answer) => [answer.id, answer.result]));

    slice.forEach((hash, index) => {
      const receipt = byId.get(index * 2);
      const transaction = byId.get(index * 2 + 1);

      // A missing receipt leaves the transaction unpriced rather than
      // guessed; its fill is simply not recorded this time.
      if (!receipt?.logs) {
        return;
      }

      pricing.set(hash, {
        ethValueWei: transaction?.value ? BigInt(transaction.value) : 0n,
        transfers: parseReceiptErc20Transfers(receipt.logs)
      });
    });
  }

  return pricing;
};

class BudgetExhausted extends Error {}

/** Supabase's edge runtime: work that may outlive the response. */
declare const EdgeRuntime: { waitUntil: (promise: Promise<unknown>) => void };

interface FillRow {
  contract_address: string;
  side: "buy" | "sell";
  symbol: string;
  token_amount: string | number;
  unit_price_usd: string | number;
}

interface PaymentTransfer {
  asset?: string | null;
  blockNum: string;
  category?: string;
  hash: string;
  rawContract?: {
    address?: string | null;
    decimal?: string | null;
    value?: string | null;
  };
}

/**
 * The wallet's ETH and USDC payments to (buy) or from (sell) one
 * counterparty across a block range: the cash side of two-transaction
 * settlements.
 */
const readDeferredPayments = async (
  apiKey: string,
  owner: string,
  counterparty: string,
  side: "buy" | "sell",
  fromBlock: bigint,
  toBlock: bigint
): Promise<DeferredPayment[]> => {
  const result = await alchemyCall<{ transfers: PaymentTransfer[] }>(
    apiKey,
    "alchemy_getAssetTransfers",
    [
      {
        category: ["external", "erc20"],
        excludeZeroValue: true,
        fromBlock: `0x${(fromBlock > 0n ? fromBlock : 0n).toString(16)}`,
        maxCount: "0x3e8",
        order: "asc",
        toBlock: `0x${toBlock.toString(16)}`,
        withMetadata: false,
        ...(side === "buy"
          ? { fromAddress: owner, toAddress: counterparty }
          : { fromAddress: counterparty, toAddress: owner })
      }
    ],
    CU_ASSET_TRANSFERS
  );
  const payments: DeferredPayment[] = [];

  for (const transfer of result.transfers) {
    const raw = transfer.rawContract?.value;

    if (!raw) {
      continue;
    }

    const contract = transfer.rawContract?.address?.toLowerCase() ?? null;
    const isEth = transfer.category === "external" && !contract;
    const isUsdc = contract === BASE_USDC_ADDRESS;

    if (!isEth && !isUsdc) {
      continue;
    }

    payments.push({
      amount: Number(BigInt(raw)) / (isEth ? 1e18 : 1e6),
      asset: isEth ? "eth" : "usdc",
      blockNumber: BigInt(transfer.blockNum),
      hash: transfer.hash.toLowerCase()
    });
  }

  return payments;
};

/** A transaction's raw logs, or none when the receipt cannot be read. */
const readReceiptLogs = async (
  apiKey: string,
  hash: string
): Promise<{ address: string; data: string; topics: string[] }[]> => {
  try {
    const receipt = await alchemyCall<{
      logs?: { address: string; data: string; topics: string[] }[];
    } | null>(apiKey, "eth_getTransactionReceipt", [hash], CU_RECEIPT);

    return receipt?.logs ?? [];
  } catch {
    return [];
  }
};

/** Chainlink ETH/USD as of `block`, or null when the read fails. */
const readEthUsdAt = async (
  apiKey: string,
  block: bigint
): Promise<number | null> => {
  try {
    const data = await alchemyCall<string>(
      apiKey,
      "eth_call",
      [
        { data: LATEST_ROUND_DATA_SELECTOR, to: CHAINLINK_ETH_USD_FEED },
        `0x${block.toString(16)}`
      ],
      CU_ETH_CALL
    );
    const answer = Number(BigInt(`0x${data.slice(66, 130)}`)) / 1e8;

    return answer > 0 ? answer : null;
  } catch {
    return null;
  }
};

const toFillRecord = (
  owner: string,
  fill: StockFill,
  paymentHash: string | null = null
) => ({
  block_number: fill.blockNumber.toString(),
  cash_asset: fill.cashAsset,
  contract_address: fill.contractAddress,
  log_index: fill.logIndex,
  owner_address: owner,
  payment_tx_hash: paymentHash,
  side: fill.side,
  symbol: fill.symbol,
  token_amount: fill.tokenAmount,
  tx_hash: fill.hash,
  unit_price_usd: fill.unitPriceUsd
});

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (request.method !== "POST") {
    return jsonResponse(405, { error: "Method not allowed" });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = JSON.parse(
    Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"
  )["mysecret"];

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(500, { error: "Server misconfigured" });
  }

  const body = (await request.json().catch(() => null)) as {
    owner?: unknown;
  } | null;
  const owner =
    typeof body?.owner === "string" ? body.owner.trim().toLowerCase() : "";

  if (!OWNER_PATTERN.test(owner)) {
    return jsonResponse(400, { error: "Invalid owner" });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false }
  });
  const ipKey = await hashRateLimitKeyPart(clientIpFromRequest(request));

  if (
    !(await consumeEdgeRateLimit(
      supabase,
      `stock-pnl:${ipKey}`,
      RATE_LIMIT,
      RATE_WINDOW_SECONDS
    ))
  ) {
    return jsonResponse(429, { error: "Too many requests" });
  }

  const apiKey = Deno.env.get("ALCHEMY_API_KEY")?.trim() ?? "";
  const { data: state } = await supabase
    .from("stock_cost_scan_state")
    .select("scanned_to_block, is_complete, pipeline_version, updated_at")
    .eq("owner_address", owner)
    .maybeSingle();
  // History read with older pricing rules is read again from the start.
  const isStale =
    state !== null && Number(state.pipeline_version ?? 1) < PIPELINE_VERSION;
  const scannedTo = state && !isStale ? BigInt(state.scanned_to_block) : -1n;
  const lastScanAt = state && !isStale ? Date.parse(state.updated_at) : 0;
  let complete = !isStale && state?.is_complete === true;
  let scanError: string | null = apiKey ? null : "scan-unavailable";
  let scannedToBlock = scannedTo;

  // Pairs made under older linking rules are rebuilt by the reread; same-
  // transaction fills upsert again, and the scan drops the ones that were
  // Aave moves.
  if (isStale) {
    await supabase
      .from("stock_cost_fills")
      .delete()
      .eq("owner_address", owner)
      .not("payment_tx_hash", "is", null);
  }

  const spendCu = async (cost: number): Promise<boolean> =>
    (await consumeEdgeRateBudget(
      supabase,
      CU_BUDGET_KEY,
      DAILY_CU_BUDGET,
      86_400,
      cost
    )) === true;

  const rescanAfter = complete ? RESCAN_AFTER_MS : RESUME_AFTER_MS;

  const runScan = async (): Promise<void> => {
    try {
      // The head read and the first page in each direction, paid up front.
      if (!(await spendCu(CU_BLOCK_NUMBER + 2 * CU_ASSET_TRANSFERS))) {
        throw new BudgetExhausted();
      }

      const catalog = await readStockCatalog();
      const contracts = [...catalog.keys()];
      const head = BigInt(
        await alchemyCall<string>(
          apiKey,
          "eth_blockNumber",
          [],
          CU_BLOCK_NUMBER
        )
      );
      const fromBlock = scannedTo + 1n;

      if (fromBlock <= head) {
        const readBoth = (filter: string[] | null) =>
          Promise.all([
            readStockTransfers(
              apiKey,
              "fromAddress",
              owner,
              filter,
              fromBlock,
              head,
              () => spendCu(CU_ASSET_TRANSFERS)
            ),
            readStockTransfers(
              apiKey,
              "toAddress",
              owner,
              filter,
              fromBlock,
              head,
              () => spendCu(CU_ASSET_TRANSFERS)
            )
          ]);
        // The contract filter keeps a busy wallet's USDC traffic out of the
        // pages. Should Alchemy refuse a list this long, read every ERC-20
        // transfer instead: `buildStockFills` drops the non-stock rows.
        const [outgoing, incoming] = await readBoth(contracts).catch(
          async (error) => {
            console.warn("stock-pnl contract filter refused:", error);

            if (!(await spendCu(2 * CU_ASSET_TRANSFERS))) {
              throw new BudgetExhausted();
            }

            return readBoth(null);
          }
        );
        let coveredTo =
          outgoing.coveredTo < incoming.coveredTo
            ? outgoing.coveredTo
            : incoming.coveredTo;
        let transfers = [...outgoing.rows, ...incoming.rows]
          .filter(
            (row) => catalog.has(row.address) && row.blockNumber <= coveredTo
          )
          .sort((left, right) =>
            left.blockNumber === right.blockNumber
              ? left.logIndex - right.logIndex
              : left.blockNumber < right.blockNumber
                ? -1
                : 1
          );
        let hashes = [...new Set(transfers.map((row) => row.transactionHash))];

        // Price at most a run's worth of transactions, oldest first; the
        // cursor stops just before the first one left for the next visit.
        if (hashes.length > MAX_PRICED_TX_PER_RUN) {
          const firstLeft = hashes[MAX_PRICED_TX_PER_RUN] as string;
          const stopBlock =
            transfers.find((row) => row.transactionHash === firstLeft)
              ?.blockNumber ?? fromBlock;
          coveredTo = stopBlock - 1n;
          transfers = transfers.filter((row) => row.blockNumber <= coveredTo);
          hashes = [...new Set(transfers.map((row) => row.transactionHash))];
        }

        if (
          hashes.length > 0 &&
          !(await spendCu(hashes.length * CU_TX_PRICING))
        ) {
          throw new BudgetExhausted();
        }

        const fills = buildStockFills({
          owner,
          pricingByHash: await readTxPricing(apiKey, hashes),
          stockTransfers: transfers,
          tokens: catalog
        });

        // Collateral moves were booked as sales by older rules. The reread
        // makes no fill for them, so an upsert alone would leave those behind.
        const custodyHashes = findAaveCustodyHashes(transfers);

        if (custodyHashes.length > 0) {
          const { error } = await supabase
            .from("stock_cost_fills")
            .delete()
            .eq("owner_address", owner)
            .in("tx_hash", custodyHashes);

          if (error) {
            throw new Error(`Dropping loan fills failed: ${error.message}`);
          }
        }

        const records = fills.map((fill) => toFillRecord(owner, fill));
        const legs = findUnpricedStockLegs({
          fills,
          owner,
          stockTransfers: transfers,
          tokens: catalog
        });

        if (legs.length > 0) {
          // One payment read per counterparty and direction covers every leg
          // settled through it in this run.
          const groups = new Map<string, typeof legs>();
          for (const leg of legs) {
            const key = `${leg.side}:${leg.counterparty}`;
            groups.set(key, [...(groups.get(key) ?? []), leg]);
          }

          const { data: usedRows } = await supabase
            .from("stock_cost_fills")
            .select("payment_tx_hash")
            .eq("owner_address", owner)
            .not("payment_tx_hash", "is", null);
          const used = new Set(
            (usedRows ?? []).map((row) => String(row.payment_tx_hash))
          );
          const ethUsdByBlock = new Map<bigint, number | null>();

          for (const group of groups.values()) {
            const first = group[0];
            const last = group.at(-1);

            if (!first || !last || !(await spendCu(CU_ASSET_TRANSFERS))) {
              continue;
            }

            const payments = await readDeferredPayments(
              apiKey,
              owner,
              first.counterparty,
              first.side,
              first.blockNumber - DEFERRED_PAYMENT_WINDOW_BLOCKS,
              last.blockNumber + DEFERRED_PAYMENT_WINDOW_BLOCKS
            );

            for (const leg of group) {
              const candidates = rankDeferredPayments(
                leg,
                payments,
                used
              ).slice(0, MAX_PAYMENT_CANDIDATES);

              if (
                candidates.length === 0 ||
                !(await spendCu(CU_RECEIPT * (candidates.length + 1)))
              ) {
                continue;
              }

              const deliveryLogs = await readReceiptLogs(apiKey, leg.hash);
              let payment: DeferredPayment | null = null;

              for (const candidate of candidates) {
                const paymentLogs = await readReceiptLogs(
                  apiKey,
                  candidate.hash
                );

                if (
                  sharesSettlementLog(
                    leg.counterparty,
                    deliveryLogs,
                    paymentLogs
                  )
                ) {
                  payment = candidate;
                  break;
                }
              }

              if (!payment) {
                continue;
              }

              let ethUsd: number | null = null;

              if (payment.asset === "eth") {
                if (!ethUsdByBlock.has(payment.blockNumber)) {
                  ethUsdByBlock.set(
                    payment.blockNumber,
                    (await spendCu(CU_ETH_CALL))
                      ? await readEthUsdAt(apiKey, payment.blockNumber)
                      : null
                  );
                }
                ethUsd = ethUsdByBlock.get(payment.blockNumber) ?? null;
              }

              const fill = priceDeferredLeg(leg, payment, ethUsd);

              if (fill) {
                used.add(payment.hash);
                records.push(toFillRecord(owner, fill, payment.hash));
              }
            }
          }
        }

        if (records.length > 0) {
          const { error } = await supabase
            .from("stock_cost_fills")
            .upsert(records, {
              onConflict: "owner_address,tx_hash,contract_address"
            });

          if (error) {
            throw new Error(`Storing fills failed: ${error.message}`);
          }
        }

        complete = coveredTo >= head;

        if (coveredTo >= fromBlock) {
          const { data: advanced } = await supabase.rpc(
            "advance_stock_cost_scan",
            {
              p_is_complete: complete,
              p_owner: owner,
              p_pipeline_version: PIPELINE_VERSION,
              p_scanned_to_block: coveredTo.toString()
            }
          );
          scannedToBlock = BigInt(advanced ?? coveredTo.toString());
        }
      } else {
        complete = true;
        // Nothing new: only the timestamp moves, so the next visit waits.
        await supabase.rpc("advance_stock_cost_scan", {
          p_is_complete: true,
          p_owner: owner,
          p_pipeline_version: PIPELINE_VERSION,
          p_scanned_to_block: scannedTo.toString()
        });
      }
    } catch (error) {
      if (error instanceof BudgetExhausted) {
        scanError = "budget";
      } else {
        console.error("stock-pnl scan failed:", error);
        scanError = "scan-failed";
      }
    }
  };

  let refreshing = false;

  if (apiKey && Date.now() - lastScanAt > rescanAfter) {
    if (complete && typeof EdgeRuntime !== "undefined") {
      // A wallet whose history is already stored only needs the blocks since
      // its last read. The stored rows answer now, and those few blocks are
      // read after the response, so a page load never waits on Alchemy. The
      // timestamp moves first, so a second tab does not start the same read.
      await supabase.rpc("advance_stock_cost_scan", {
        p_is_complete: true,
        p_owner: owner,
        p_pipeline_version: PIPELINE_VERSION,
        p_scanned_to_block: scannedTo.toString()
      });
      EdgeRuntime.waitUntil(runScan());
      refreshing = true;
    } else {
      // A first read (or one still resuming) is what the caller is waiting
      // for, so it runs before the answer.
      await runScan();
    }
  }

  const { data: rows, error: readError } = await supabase
    .from("stock_cost_fills")
    .select("contract_address, side, symbol, token_amount, unit_price_usd")
    .eq("owner_address", owner)
    .order("block_number", { ascending: true })
    .order("log_index", { ascending: true })
    .limit(10_000);

  if (readError) {
    console.error("stock-pnl read failed:", readError);
    return jsonResponse(502, { error: "History unavailable" });
  }

  const positions = summarizeStockFills(
    ((rows ?? []) as FillRow[]).map((row) => ({
      contractAddress: row.contract_address,
      side: row.side,
      symbol: row.symbol,
      tokenAmount: Number(row.token_amount),
      unitPriceUsd: Number(row.unit_price_usd)
    }))
  );

  return jsonResponse(200, {
    complete,
    positions,
    refreshing,
    scanError,
    scannedToBlock: scannedToBlock >= 0n ? scannedToBlock.toString() : null
  });
});
