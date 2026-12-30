import {
  createClient,
  type SupabaseClient
} from "npm:@supabase/supabase-js@2.49.8";
import {
  createPublicClient,
  fallback,
  type Hex,
  http,
  type Log
} from "npm:viem@2.21.54";
import { base } from "npm:viem@2.21.54/chains";
import {
  type AuthorPayoutEventRow,
  type AuthorPayoutParsedRow,
  fetchLogsChunked,
  INTERACTION_PREPAID_V2_TOPIC0,
  lensAuthorPayoutChain,
  PAYMENT_PROCESSED_TOPIC0,
  parsePaymentProcessedLog,
  parseV2PostPrepaidHpRow,
  SOCIAL_PAYMENT_ACTION_ADDRESS,
  SOCIAL_PAYMENT_POST_RULE_V2_ADDRESS,
  SOCIAL_PAYMENT_POST_RULE_V2_PREVIOUS_ADDRESS
} from "../_shared/authorPayoutChain.ts";
import {
  buildDailyHpActorRows,
  dailyHpActionDay
} from "../_shared/dailyHpActors.ts";
import {
  DAILY_HP_SCAN_BUDGET_MS,
  DAILY_HP_SCAN_MAX_CHUNKS,
  hasDailyHpScanBudget,
  isDailyHpChunkBeforeDayStart,
  isDailyHpEvidenceRow,
  nextDailyHpScanChunk
} from "../_shared/dailyHpScanPlan.ts";
import {
  clientIpFromRequest,
  consumeEdgeRateLimit,
  hashRateLimitKeyPart,
  rateLimitedJsonResponse
} from "../_shared/edgeRateLimit.ts";
import { LENS_CHAIN_ID } from "../_shared/heyLensConstants.ts";
import {
  DAILY_HP_STOCK_TRADE_ACTION_TYPE,
  evaluateHeyStockTrade,
  STOCK_TRADE_TX_HASH_PATTERN,
  type StockTradeRejection,
  utcDayOf
} from "../_shared/heyStockTrade.ts";
import {
  resolveAccountAddressFromAccessToken,
  resolveAccountOwnerAddress
} from "../_shared/referralLens.ts";

const LENS_ACCESS_TOKEN_HEADER = "X-Lens-Access-Token";

const STATUS_RATE_LIMIT = 30;
const STATUS_RATE_WINDOW_SECONDS = 60;
/**
 * One scan per page load. 60/hour leaves room for reloads and a few tabs while
 * still capping RPC spend; the 5-minute cron covers anyone above it.
 */
const SCAN_RATE_LIMIT = 60;
const SCAN_RATE_WINDOW_SECONDS = 3600;

/**
 * The 5-minute sync already closes the gap within minutes. This scan only covers
 * the window right after a payment, so two 1500-block windows are plenty and
 * keep the public RPC bill low.
 */
const SCAN_CHUNK_BUDGET = DAILY_HP_SCAN_MAX_CHUNKS;

const corsHeaders = {
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-lens-access-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Origin": "*"
};

interface DailyHpClaimBody {
  action?: string;
  refresh?: boolean;
  /** `stock_trade` only: the Base swap transaction the trade sheet sent. */
  txHash?: string;
}

/** A trade report is one per filled order; this is generous for a real user. */
const STOCK_TRADE_RATE_LIMIT = 20;
const STOCK_TRADE_RATE_WINDOW_SECONDS = 3600;
const STOCK_TRADE_RECEIPT_ATTEMPTS = 5;
const STOCK_TRADE_RECEIPT_RETRY_MS = 1500;
const ALCHEMY_BASE_URL = "https://base-mainnet.g.alchemy.com/v2/";
const FALLBACK_BASE_RPC_URLS = [
  "https://mainnet.base.org",
  "https://base-rpc.publicnode.com",
  "https://1rpc.io/base"
] as const;

type StockTradeStatus =
  | "recorded"
  | "already_recorded"
  | "lookup_failed"
  | "rate_limited"
  | StockTradeRejection;

interface DailyHpClaimRpc {
  action_count?: number;
  awarded_hp?: number;
  base_hp?: number;
  bonus_hp?: number;
  card_completed?: boolean;
  card_earned_hp?: number;
  card_started_day?: string;
  claim_day?: string;
  claimable_hp?: number;
  claimed?: boolean;
  daily_max_hp?: number;
  earned_hp?: number;
  eligible?: boolean;
  excluded?: boolean;
  history?: string[];
  is_ultra?: boolean;
  just_claimed?: boolean;
  leaderboard_refreshed?: boolean;
  new_balance?: number;
  next_awarded_hp?: number;
  next_reset_at?: string;
  next_step?: number;
  per_task_hp?: number;
  progress?: number;
  reason?: string;
  reset_in_seconds?: number;
  state?: string;
  step?: number;
  tasks?: Array<{ action_type?: number; claimed?: boolean; done?: boolean }>;
  today_hp?: number;
  top_up?: boolean;
  total_hp?: number;
}

interface ScannedRow {
  blockNumber: bigint;
  logIndex: number;
  parsed: AuthorPayoutParsedRow;
  txHash: string;
}

const jsonResponse = (status: number, payload: Record<string, unknown>) =>
  new Response(JSON.stringify(payload), {
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json"
    },
    status
  });

const extractLensAccessToken = (request: Request): string | null => {
  const token = request.headers.get(LENS_ACCESS_TOKEN_HEADER)?.trim() ?? "";

  return token.length > 0 ? token : null;
};

/** 32-byte topic for an indexed address parameter. */
const addressTopic = (address: string): Hex =>
  `0x${address.toLowerCase().replace(/^0x/, "").padStart(64, "0")}` as Hex;

const asTopics = (topics: Array<Hex | null>): Hex[] =>
  topics as unknown as Hex[];

const collectChunkRows = async (
  client: ReturnType<typeof createPublicClient>,
  accountAddress: string,
  fromBlock: bigint,
  toBlock: bigint
): Promise<{ logs: Log[]; rows: ScannedRow[] }> => {
  const payerTopic = addressTopic(accountAddress);

  // Every query targets an indexed address except the V2 InteractionPrepaid
  // receipt, whose paying `account` sits in the data payload. We intentionally
  // skip `SharesDistributed` here because it records the post author receiving
  // a comment/repost/quote rather than the actor who performed the action.
  const [payerLogs, authorLogs, v2PostCurrentLogs, v2PostPreviousLogs] =
    await Promise.all([
      fetchLogsChunked(client, {
        address: SOCIAL_PAYMENT_ACTION_ADDRESS,
        fromBlock,
        toBlock,
        topics: asTopics([PAYMENT_PROCESSED_TOPIC0, null, payerTopic])
      }),
      fetchLogsChunked(client, {
        address: SOCIAL_PAYMENT_ACTION_ADDRESS,
        fromBlock,
        toBlock,
        topics: asTopics([PAYMENT_PROCESSED_TOPIC0, null, null, payerTopic])
      }),
      fetchLogsChunked(client, {
        address: SOCIAL_PAYMENT_POST_RULE_V2_ADDRESS,
        fromBlock,
        toBlock,
        topics: [INTERACTION_PREPAID_V2_TOPIC0]
      }),
      fetchLogsChunked(client, {
        address: SOCIAL_PAYMENT_POST_RULE_V2_PREVIOUS_ADDRESS,
        fromBlock,
        toBlock,
        topics: [INTERACTION_PREPAID_V2_TOPIC0]
      })
    ]);

  const rows: ScannedRow[] = [];
  const allLogs: Log[] = [];
  const seenKeys = new Set<string>();

  const pushLog = (log: Log, parsed: AuthorPayoutParsedRow | null) => {
    if (!parsed) {
      return;
    }

    const key = `${log.transactionHash}:${log.logIndex}:${parsed.payout_role}`;

    if (seenKeys.has(key)) {
      return;
    }

    seenKeys.add(key);
    rows.push({
      blockNumber: log.blockNumber ? BigInt(log.blockNumber) : 0n,
      logIndex: Number(log.logIndex ?? 0),
      parsed,
      txHash: String(log.transactionHash ?? "")
    });
  };

  const keepLog = (log: Log) => {
    const key = `${log.transactionHash}:${log.logIndex}`;

    if (
      allLogs.some(
        (entry) => `${entry.transactionHash}:${entry.logIndex}` === key
      )
    ) {
      return;
    }

    allLogs.push(log);
  };

  for (const log of payerLogs) {
    pushLog(log, parsePaymentProcessedLog(log));
  }

  for (const log of authorLogs) {
    pushLog(log, parsePaymentProcessedLog(log));
  }

  for (const log of [...v2PostCurrentLogs, ...v2PostPreviousLogs]) {
    pushLog(log, parseV2PostPrepaidHpRow(log));
  }

  for (const log of [
    ...payerLogs,
    ...authorLogs,
    ...v2PostCurrentLogs,
    ...v2PostPreviousLogs
  ]) {
    keepLog(log);
  }

  return {
    logs: allLogs,
    rows: rows.filter((row) => isDailyHpEvidenceRow(row.parsed, accountAddress))
  };
};

const resolveBlockTimestamps = async (
  client: ReturnType<typeof createPublicClient>,
  blockNumbers: readonly bigint[],
  cache: Map<string, string>
): Promise<void> => {
  for (const blockNumber of new Set(blockNumbers.map(String))) {
    if (cache.has(blockNumber)) {
      continue;
    }

    const block = await client.getBlock({ blockNumber: BigInt(blockNumber) });
    cache.set(
      blockNumber,
      new Date(Number(block.timestamp) * 1000).toISOString()
    );
  }
};

/**
 * Looks for today's HP evidence on chain and stores it through the same
 * `author_payout_events` path the cron uses, so the existing HP trigger applies.
 *
 * Returns the number of rows written. Any failure is swallowed by the caller:
 * the DB answer is still valid, just possibly a few minutes stale.
 */
const scanDailyHpEvidence = async ({
  accountAddress,
  deadlineMs,
  supabase,
  rpcUrl
}: {
  accountAddress: string;
  deadlineMs: number;
  supabase: ReturnType<typeof createClient>;
  rpcUrl: string;
}): Promise<number> => {
  const dayStartSeconds = Math.floor(
    new Date(
      `${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`
    ).getTime() / 1000
  );
  const client = createPublicClient({
    chain: lensAuthorPayoutChain,
    transport: http(rpcUrl)
  });

  let toBlock = await client.getBlockNumber();

  for (let index = 0; index < SCAN_CHUNK_BUDGET; index += 1) {
    if (!hasDailyHpScanBudget(deadlineMs, Date.now())) {
      break;
    }

    const chunk = nextDailyHpScanChunk(toBlock);
    const firstBlock = await client.getBlock({ blockNumber: chunk.fromBlock });
    const collected = await collectChunkRows(
      client,
      accountAddress,
      chunk.fromBlock,
      chunk.toBlock
    );

    const timestampCache = new Map<string, string>();
    await resolveBlockTimestamps(
      client,
      collected.logs
        .map((log) => (log.blockNumber ? BigInt(log.blockNumber) : 0n))
        .filter((blockNumber) => blockNumber > 0n),
      timestampCache
    );

    const isToday = (timestamp: string | undefined): boolean =>
      Boolean(timestamp) &&
      Math.floor(new Date(timestamp as string).getTime() / 1000) >=
        dayStartSeconds;

    const todayRows = collected.rows.filter((row) =>
      isToday(timestampCache.get(row.blockNumber.toString()))
    );

    if (todayRows.length > 0) {
      const parsedRows: AuthorPayoutEventRow[] = todayRows.map((row) => ({
        ...row.parsed,
        block_number: Number(row.blockNumber),
        block_timestamp:
          timestampCache.get(row.blockNumber.toString()) ??
          new Date().toISOString(),
        chain_id: LENS_CHAIN_ID,
        log_index: row.logIndex,
        tx_hash: row.txHash
      }));

      const { error } = await supabase
        .from("author_payout_events")
        .upsert(parsedRows, {
          ignoreDuplicates: true,
          onConflict: "chain_id,tx_hash,log_index,payout_role"
        });

      if (error) {
        throw new Error(`Daily HP evidence upsert failed: ${error.message}`);
      }
    }

    // Actor rows are the eligibility source: they record who paid, including
    // the V2 comment/repost/quote receipts the payout table cannot attribute.
    const actorRows = buildDailyHpActorRows(collected.logs, (blockNumber) =>
      timestampCache.get(blockNumber.toString())
    )
      .filter(
        (row) =>
          row.account_address === accountAddress && isToday(row.block_timestamp)
      )
      .map((row) => ({
        account_address: row.account_address,
        action_day: dailyHpActionDay(row.block_timestamp),
        action_type: row.action_type,
        block_timestamp: row.block_timestamp,
        log_index: row.log_index,
        tx_hash: row.tx_hash
      }));

    if (actorRows.length > 0) {
      const { error } = await supabase
        .from("daily_hp_actions")
        .upsert(actorRows, {
          ignoreDuplicates: true,
          onConflict: "tx_hash,log_index"
        });

      if (error) {
        throw new Error(`Daily HP actor upsert failed: ${error.message}`);
      }

      return actorRows.length + todayRows.length;
    }

    if (todayRows.length > 0) {
      return todayRows.length;
    }

    if (
      isDailyHpChunkBeforeDayStart(
        Number(firstBlock.timestamp),
        dayStartSeconds
      )
    ) {
      break;
    }

    toBlock = chunk.fromBlock - 1n;
  }

  return 0;
};

const baseRpcUrls = (): string[] => {
  const urls: string[] = [];
  const explicit = Deno.env.get("BASE_RPC_URL")?.trim();

  if (explicit) {
    urls.push(explicit);
  }

  const alchemyKey = Deno.env.get("ALCHEMY_API_KEY")?.trim();

  if (alchemyKey) {
    urls.push(`${ALCHEMY_BASE_URL}${alchemyKey}`);
  }

  for (const url of FALLBACK_BASE_RPC_URLS) {
    if (!urls.includes(url)) {
      urls.push(url);
    }
  }

  return urls;
};

const createBaseReadClient = () =>
  createPublicClient({
    chain: base,
    transport: fallback(
      baseRpcUrls().map((url) => http(url, { retryCount: 0, timeout: 6_000 })),
      { rank: false, retryCount: 2 }
    )
  });

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Verifies that `txHash` is today's tokenized-stock trade made through Hey by
 * this account's owner wallet, and records it as the stock-trade daily task.
 *
 * Nothing the client says is trusted beyond the hash: the sender, success,
 * day, calldata and share transfer are all read from Base, and the calldata
 * must match a swap Hey's own trade proxy issued to that wallet.
 */
const recordStockTradeTask = async ({
  accountAddress,
  supabase,
  txHash
}: {
  accountAddress: string;
  supabase: SupabaseClient;
  txHash: Hex;
}): Promise<StockTradeStatus> => {
  const { data: existing } = await supabase
    .from("daily_hp_actions")
    .select("account_address")
    .eq("tx_hash", txHash.toLowerCase())
    .eq("action_type", DAILY_HP_STOCK_TRADE_ACTION_TYPE)
    .limit(1);

  if (Array.isArray(existing) && existing.length > 0) {
    return "already_recorded";
  }

  const ownerWallet = await resolveAccountOwnerAddress(
    accountAddress as `0x${string}`
  );

  if (!ownerWallet) {
    return "lookup_failed";
  }

  const client = createBaseReadClient();

  // The sheet reports right after its own receipt wait, but the function's RPC
  // can lag a block behind, so a missing receipt is retried briefly.
  let receipt: Awaited<ReturnType<typeof client.getTransactionReceipt>> | null =
    null;

  for (let attempt = 1; attempt <= STOCK_TRADE_RECEIPT_ATTEMPTS; attempt++) {
    receipt = await client
      .getTransactionReceipt({ hash: txHash })
      .catch(() => null);

    if (receipt || attempt === STOCK_TRADE_RECEIPT_ATTEMPTS) {
      break;
    }

    await sleep(STOCK_TRADE_RECEIPT_RETRY_MS);
  }

  if (!receipt) {
    return "lookup_failed";
  }

  const [transaction, block] = await Promise.all([
    client.getTransaction({ hash: txHash }).catch(() => null),
    client.getBlock({ blockNumber: receipt.blockNumber }).catch(() => null)
  ]);

  if (!(transaction && block)) {
    return "lookup_failed";
  }

  const owner = ownerWallet.toLowerCase();
  const verdict = evaluateHeyStockTrade({
    evidence: {
      blockTimestamp: Number(block.timestamp),
      from: transaction.from,
      logs: receipt.logs.map((log) => ({
        address: log.address,
        logIndex: Number(log.logIndex ?? 0),
        topics: log.topics as string[]
      })),
      status: receipt.status
    },
    nowMs: Date.now(),
    ownerWallet: owner
  });

  if (!verdict.ok) {
    return verdict.reason;
  }

  const blockTimestamp = new Date(Number(block.timestamp) * 1000).toISOString();
  const { error } = await supabase.from("daily_hp_actions").upsert(
    {
      account_address: accountAddress,
      action_day: utcDayOf(Number(block.timestamp) * 1000),
      action_type: DAILY_HP_STOCK_TRADE_ACTION_TYPE,
      block_timestamp: blockTimestamp,
      log_index: verdict.logIndex,
      tx_hash: txHash.toLowerCase()
    },
    { ignoreDuplicates: true, onConflict: "tx_hash,log_index" }
  );

  if (error) {
    console.error("Stock trade task upsert failed:", error.message);
    return "lookup_failed";
  }

  return "recorded";
};

const toClientPayload = (
  rpc: DailyHpClaimRpc,
  extras: {
    leaderboardRefreshed: boolean;
    stockTradeStatus: StockTradeStatus | null;
    syncRan: boolean;
    syncStatus: string;
  }
) => ({
  actionCount: Number(rpc.action_count ?? 0),
  awardedHp: Number(rpc.awarded_hp ?? 1),
  baseHp: Number(rpc.base_hp ?? 1),
  bonusHp: Number(rpc.bonus_hp ?? 0),
  cardCompleted: Boolean(rpc.card_completed),
  cardEarnedHp: Number(rpc.card_earned_hp ?? 0),
  cardStartedDay: rpc.card_started_day ?? null,
  claimableHp: Number(rpc.claimable_hp ?? 0),
  claimDay: rpc.claim_day ?? null,
  claimed: Boolean(rpc.claimed),
  dailyMaxHp: Number(
    rpc.daily_max_hp ?? 5 * Number(rpc.per_task_hp ?? (rpc.is_ultra ? 2 : 1))
  ),
  earnedHp: Number(rpc.earned_hp ?? rpc.awarded_hp ?? 1),
  eligible: Boolean(rpc.eligible),
  excluded: Boolean(rpc.excluded),
  history: Array.isArray(rpc.history) ? rpc.history : [],
  isUltra: Boolean(rpc.is_ultra),
  justClaimed: Boolean(rpc.just_claimed),
  leaderboardRefreshed:
    rpc.leaderboard_refreshed ?? extras.leaderboardRefreshed,
  newBalance: typeof rpc.new_balance === "number" ? rpc.new_balance : null,
  nextAwardedHp: Number(rpc.next_awarded_hp ?? rpc.awarded_hp ?? 1),
  nextResetAt: rpc.next_reset_at ?? null,
  nextStep: Number(rpc.next_step ?? 1),
  perTaskHp: Number(rpc.per_task_hp ?? (rpc.is_ultra ? 2 : 1)),
  progress: Number(rpc.progress ?? 0),
  reason: rpc.reason ?? null,
  resetInSeconds: Number(rpc.reset_in_seconds ?? 0),
  state: rpc.state ?? "not_eligible",
  step: Number(rpc.step ?? 0),
  stockTradeStatus: extras.stockTradeStatus,
  syncRan: extras.syncRan,
  syncStatus: extras.syncStatus,
  tasks: Array.isArray(rpc.tasks)
    ? rpc.tasks.map((task) => ({
        actionType: Number(task.action_type ?? 0),
        claimed: Boolean(task.claimed),
        done: Boolean(task.done)
      }))
    : [],
  todayHp: Number(rpc.today_hp ?? 0),
  topUp: Boolean(rpc.top_up),
  totalHp: Number(rpc.total_hp ?? 0)
});

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response(null, {
      headers: corsHeaders,
      status: 204
    });
  }

  if (request.method !== "POST") {
    return jsonResponse(405, { message: "Method not allowed" });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = JSON.parse(
    Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"
  )["mysecret"];
  const rpcUrl = Deno.env.get("LENS_RPC_URL") ?? undefined;

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(500, { message: "Supabase service is not configured" });
  }

  const accessToken = extractLensAccessToken(request);

  if (!accessToken) {
    return jsonResponse(401, { message: "Missing Lens access token" });
  }

  let body: DailyHpClaimBody;

  try {
    body = (await request.json()) as DailyHpClaimBody;
  } catch {
    return jsonResponse(400, { message: "Invalid JSON body" });
  }

  const action = body.action;

  if (action !== "status" && action !== "claim" && action !== "stock_trade") {
    return jsonResponse(400, { message: "Invalid action" });
  }

  const stockTradeHash =
    action === "stock_trade" &&
    typeof body.txHash === "string" &&
    STOCK_TRADE_TX_HASH_PATTERN.test(body.txHash.trim())
      ? (body.txHash.trim().toLowerCase() as Hex)
      : null;

  if (action === "stock_trade" && !stockTradeHash) {
    return jsonResponse(400, { message: "Invalid transaction hash" });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey);
  const accountAddress =
    await resolveAccountAddressFromAccessToken(accessToken);

  if (!accountAddress) {
    return jsonResponse(401, { message: "Invalid Lens access token" });
  }

  const normalizedAddress = accountAddress.toLowerCase();
  const rateKey = `daily_hp_claim:${await hashRateLimitKeyPart(
    `${normalizedAddress}:${clientIpFromRequest(request)}`
  )}`;

  if (
    !(await consumeEdgeRateLimit(
      supabase,
      rateKey,
      STATUS_RATE_LIMIT,
      STATUS_RATE_WINDOW_SECONDS
    ))
  ) {
    return rateLimitedJsonResponse(corsHeaders, STATUS_RATE_WINDOW_SECONDS);
  }

  let stockTradeStatus: StockTradeStatus | null = null;

  if (stockTradeHash) {
    const tradeKey = `daily_hp_stock_trade:${await hashRateLimitKeyPart(normalizedAddress)}`;
    const tradeAllowed = await consumeEdgeRateLimit(
      supabase,
      tradeKey,
      STOCK_TRADE_RATE_LIMIT,
      STOCK_TRADE_RATE_WINDOW_SECONDS
    );

    if (tradeAllowed) {
      try {
        stockTradeStatus = await recordStockTradeTask({
          accountAddress: normalizedAddress,
          supabase,
          txHash: stockTradeHash
        });
      } catch (error) {
        stockTradeStatus = "lookup_failed";
        console.error(
          "Stock trade task check failed:",
          error instanceof Error ? error.message : String(error)
        );
      }
    } else {
      stockTradeStatus = "rate_limited";
    }
  }

  // A scan runs on mount and before a claim; both are user-driven and rare.
  const shouldScan = body.refresh === true || action === "claim";
  let syncRan = false;
  let syncStatus: "ok" | "rate_limited" | "scan_failed" | "skipped" = "skipped";

  if (shouldScan) {
    const scanKey = `daily_hp_scan:${await hashRateLimitKeyPart(normalizedAddress)}`;
    const scanAllowed = await consumeEdgeRateLimit(
      supabase,
      scanKey,
      SCAN_RATE_LIMIT,
      SCAN_RATE_WINDOW_SECONDS
    );

    if (scanAllowed) {
      try {
        const written = await scanDailyHpEvidence({
          accountAddress: normalizedAddress,
          deadlineMs: Date.now() + DAILY_HP_SCAN_BUDGET_MS,
          rpcUrl: rpcUrl ?? lensAuthorPayoutChain.rpcUrls.default.http[0],
          supabase
        });

        syncRan = written > 0;
        syncStatus = "ok";
      } catch (error) {
        // Fail open: the DB answer is still usable, just possibly minutes stale.
        syncStatus = "scan_failed";
        console.error(
          "Daily HP evidence scan failed:",
          error instanceof Error ? error.message : String(error)
        );
      }
    } else {
      syncStatus = "rate_limited";
    }
  }

  const rpcName =
    action === "claim" ? "claim_daily_hp" : "daily_hp_claim_status";
  const { data, error } = await supabase.rpc(rpcName, {
    p_account_address: normalizedAddress
  });

  if (error) {
    console.error("Daily HP claim RPC failed:", error.message);

    return jsonResponse(500, { message: "Daily HP claim failed" });
  }

  return jsonResponse(
    200,
    toClientPayload((data ?? {}) as DailyHpClaimRpc, {
      leaderboardRefreshed: false,
      stockTradeStatus,
      syncRan,
      syncStatus
    })
  );
});
