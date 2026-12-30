import { createClient } from "npm:@supabase/supabase-js@2.49.8";
import {
  createPublicClient,
  getEventSelector,
  http,
  type Log
} from "npm:viem@2.21.54";
import {
  type AuthorPayoutEventRow,
  BLOCK_CHUNK_SIZE,
  fetchLogsChunked,
  INTERACTION_PREPAID_EVENT,
  INTERACTION_PREPAID_V2_TOPIC0,
  lensAuthorPayoutChain,
  MAX_INDEXED_BLOCKS_PER_RUN,
  PAYMENT_PROCESSED_TOPIC0,
  parseInteractionPrepaidLog,
  parsePaymentProcessedLog,
  parseSharesDistributedPayoutRows,
  parseV2PostPrepaidHpRow,
  SHARES_DISTRIBUTED_TOPIC0,
  SOCIAL_PAYMENT_ACTION_ADDRESS,
  SOCIAL_PAYMENT_MODULE_FIRST_BLOCK,
  SOCIAL_PAYMENT_POST_HP_FIRST_BLOCK,
  SOCIAL_PAYMENT_POST_RULE_ADDRESS,
  SOCIAL_PAYMENT_POST_RULE_V2_ADDRESS,
  SOCIAL_PAYMENT_POST_RULE_V2_FIRST_BLOCK,
  SOCIAL_PAYMENT_POST_RULE_V2_PREVIOUS_ADDRESS,
  SOCIAL_PAYMENT_POST_RULE_V2_PREVIOUS_FIRST_BLOCK
} from "../_shared/authorPayoutChain.ts";
import {
  buildDailyHpActorRows,
  dailyHpActionDay
} from "../_shared/dailyHpActors.ts";
import { LENS_CHAIN_ID } from "../_shared/heyLensConstants.ts";
import { resolvePendingReferrerAddresses } from "../_shared/resolvePendingReferrerAddresses.ts";

const INTERACTION_PREPAID_TOPIC = getEventSelector(INTERACTION_PREPAID_EVENT);

const SYNC_SOURCE_IDS = [
  "action_hub",
  "post_rule",
  "post_rule_v2_post"
] as const;

type SyncSourceId = (typeof SYNC_SOURCE_IDS)[number];

/**
 * Sources that gate the hourly interaction-HP rebuild and referral settlement.
 * The root-post HP backfill is deliberately excluded so its first catch-up runs
 * cannot stall referral bonuses for the separate `post_rule` cursor.
 */
const REBUILD_GATE_SOURCE_IDS: readonly SyncSourceId[] = [
  "action_hub",
  "post_rule"
];

/**
 * Root posts only need one `InteractionPrepaid` topic, so the backfill can take
 * a much wider range per run than the two-topic `post_rule` source: the full
 * V2 history catches up in a couple of hourly runs instead of dozens.
 */
const POST_HP_MAX_BLOCKS_PER_RUN = 45_000n;

/**
 * A run that dies without releasing the lease must not block the 5-minute job
 * forever; 4 minutes is longer than a healthy run and shorter than two ticks.
 */
const AUTHOR_PAYOUT_SYNC_LOCK_STALE_MS = 240_000;

const corsHeaders = {
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-cron-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Origin": "*"
};

const jsonResponse = (status: number, payload: Record<string, unknown>) =>
  new Response(JSON.stringify(payload), {
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json"
    },
    status
  });

/**
 * The 5-minute job asks for an incremental run: it only collects events. The
 * hourly job keeps the full pass (interaction-HP rebuild + referral settlement)
 * so the expensive table rebuild does not run 288 times a day.
 */
const readSkipRebuildFlag = async (request: Request): Promise<boolean> => {
  try {
    const raw = await request.text();

    if (!raw.trim()) {
      return false;
    }

    const parsed = JSON.parse(raw) as { skipRebuild?: unknown };

    return parsed?.skipRebuild === true;
  } catch {
    return false;
  }
};

const isAuthorized = (request: Request, serviceRoleKey: string): boolean => {
  const authorization = request.headers.get("Authorization")?.trim() ?? "";
  const cronSecret = request.headers.get("x-cron-secret")?.trim() ?? "";
  const configuredCronSecret = Deno.env
    .get("AUTHOR_PAYOUT_SYNC_CRON_SECRET")
    ?.trim();

  if (authorization === `Bearer ${serviceRoleKey}`) {
    return true;
  }

  if (
    configuredCronSecret &&
    cronSecret.length > 0 &&
    cronSecret === configuredCronSecret
  ) {
    return true;
  }

  return false;
};

const resolveBlockTimestamps = async (
  client: ReturnType<typeof createPublicClient>,
  blockNumbers: readonly bigint[],
  cache: Map<string, string>
): Promise<void> => {
  const pending = [
    ...new Set(
      blockNumbers
        .map((blockNumber) => blockNumber.toString())
        .filter((key) => !cache.has(key))
    )
  ];

  const batchSize = 8;

  for (let offset = 0; offset < pending.length; offset += batchSize) {
    const batch = pending.slice(offset, offset + batchSize);

    await Promise.all(
      batch.map(async (key) => {
        const block = await client.getBlock({ blockNumber: BigInt(key) });
        cache.set(key, new Date(Number(block.timestamp) * 1000).toISOString());
      })
    );
  }
};

const parseMaxBlocksPerRun = (): bigint => {
  const configured = Deno.env.get("AUTHOR_PAYOUT_MAX_BLOCKS_PER_RUN")?.trim();

  if (!configured) {
    return MAX_INDEXED_BLOCKS_PER_RUN;
  }

  try {
    const value = BigInt(configured);

    if (value > 0n) {
      return value;
    }
  } catch {
    return MAX_INDEXED_BLOCKS_PER_RUN;
  }

  return MAX_INDEXED_BLOCKS_PER_RUN;
};

const touchSyncState = async (
  supabase: ReturnType<typeof createClient>,
  sourceId: SyncSourceId,
  lastIndexedBlock: number
) => {
  const { error } = await supabase
    .from("author_payout_sync_state")
    .update({
      last_indexed_block: lastIndexedBlock,
      last_synced_at: new Date().toISOString()
    })
    .eq("id", sourceId);

  if (error) {
    throw new Error(
      `Failed to update sync state for ${sourceId}: ${error.message}`
    );
  }
};

const syncSource = async (
  client: ReturnType<typeof createPublicClient>,
  supabase: ReturnType<typeof createClient>,
  sourceId: SyncSourceId,
  fromBlock: bigint,
  toBlock: bigint
): Promise<{ actors: number; inserted: number; parsed: number }> => {
  const blockTimestampCache = new Map<string, string>();
  // Raw logs are kept so the paying account of every action can be recorded,
  // including V2 comment/repost/quote receipts whose account is not indexed.
  const actorLogs: Log[] = [];
  const pendingRows: Array<{
    blockNumber: bigint;
    logIndex: number;
    parsed: Omit<
      AuthorPayoutEventRow,
      "block_number" | "block_timestamp" | "log_index" | "tx_hash"
    >;
    txHash: string;
  }> = [];

  if (sourceId === "action_hub") {
    const logs = await fetchLogsChunked(client, {
      address: SOCIAL_PAYMENT_ACTION_ADDRESS,
      fromBlock,
      toBlock,
      topics: [PAYMENT_PROCESSED_TOPIC0]
    });

    for (const log of logs) {
      actorLogs.push(log);

      const parsed = parsePaymentProcessedLog(log);
      if (!parsed) {
        continue;
      }

      pendingRows.push({
        blockNumber: log.blockNumber ? BigInt(log.blockNumber) : 0n,
        logIndex: Number(log.logIndex ?? 0),
        parsed,
        txHash: String(log.transactionHash ?? "")
      });
    }
  } else if (sourceId === "post_rule_v2_post") {
    const v2FromBlock =
      fromBlock < SOCIAL_PAYMENT_POST_RULE_V2_FIRST_BLOCK
        ? SOCIAL_PAYMENT_POST_RULE_V2_FIRST_BLOCK
        : fromBlock;
    const v2PreviousFromBlock =
      fromBlock < SOCIAL_PAYMENT_POST_RULE_V2_PREVIOUS_FIRST_BLOCK
        ? SOCIAL_PAYMENT_POST_RULE_V2_PREVIOUS_FIRST_BLOCK
        : fromBlock;
    const [v2CurrentLogs, v2PreviousLogs] = await Promise.all([
      v2FromBlock <= toBlock
        ? fetchLogsChunked(client, {
            address: SOCIAL_PAYMENT_POST_RULE_V2_ADDRESS,
            fromBlock: v2FromBlock,
            toBlock,
            topics: [INTERACTION_PREPAID_V2_TOPIC0]
          })
        : Promise.resolve([]),
      v2PreviousFromBlock <= toBlock
        ? fetchLogsChunked(client, {
            address: SOCIAL_PAYMENT_POST_RULE_V2_PREVIOUS_ADDRESS,
            fromBlock: v2PreviousFromBlock,
            toBlock,
            topics: [INTERACTION_PREPAID_V2_TOPIC0]
          })
        : Promise.resolve([])
    ]);

    for (const log of [...v2CurrentLogs, ...v2PreviousLogs]) {
      actorLogs.push(log);

      const parsed = parseV2PostPrepaidHpRow(log);
      if (!parsed) {
        continue;
      }

      pendingRows.push({
        blockNumber: log.blockNumber ? BigInt(log.blockNumber) : 0n,
        logIndex: Number(log.logIndex ?? 0),
        parsed,
        txHash: String(log.transactionHash ?? "")
      });
    }
  } else {
    const v2FromBlock =
      fromBlock < SOCIAL_PAYMENT_POST_RULE_V2_FIRST_BLOCK
        ? SOCIAL_PAYMENT_POST_RULE_V2_FIRST_BLOCK
        : fromBlock;
    const v2PreviousFromBlock =
      fromBlock < SOCIAL_PAYMENT_POST_RULE_V2_PREVIOUS_FIRST_BLOCK
        ? SOCIAL_PAYMENT_POST_RULE_V2_PREVIOUS_FIRST_BLOCK
        : fromBlock;
    const [v1Logs, v2CurrentLogs, v2PreviousLogs] = await Promise.all([
      fetchLogsChunked(client, {
        address: SOCIAL_PAYMENT_POST_RULE_ADDRESS,
        fromBlock,
        toBlock,
        topics: [INTERACTION_PREPAID_TOPIC]
      }),
      v2FromBlock <= toBlock
        ? fetchLogsChunked(client, {
            address: SOCIAL_PAYMENT_POST_RULE_V2_ADDRESS,
            fromBlock: v2FromBlock,
            toBlock,
            topics: [SHARES_DISTRIBUTED_TOPIC0]
          })
        : Promise.resolve([]),
      v2PreviousFromBlock <= toBlock
        ? fetchLogsChunked(client, {
            address: SOCIAL_PAYMENT_POST_RULE_V2_PREVIOUS_ADDRESS,
            fromBlock: v2PreviousFromBlock,
            toBlock,
            topics: [SHARES_DISTRIBUTED_TOPIC0]
          })
        : Promise.resolve([])
    ]);
    const v2Logs = [...v2CurrentLogs, ...v2PreviousLogs];

    for (const log of v1Logs) {
      actorLogs.push(log);

      const parsed = parseInteractionPrepaidLog(log);
      if (!parsed) {
        continue;
      }

      pendingRows.push({
        blockNumber: log.blockNumber ? BigInt(log.blockNumber) : 0n,
        logIndex: Number(log.logIndex ?? 0),
        parsed,
        txHash: String(log.transactionHash ?? "")
      });
    }

    for (const log of v2Logs) {
      actorLogs.push(log);

      const parsedRows = parseSharesDistributedPayoutRows(log);

      for (const parsed of parsedRows) {
        pendingRows.push({
          blockNumber: log.blockNumber ? BigInt(log.blockNumber) : 0n,
          logIndex: Number(log.logIndex ?? 0),
          parsed,
          txHash: String(log.transactionHash ?? "")
        });
      }
    }
  }

  if (pendingRows.length === 0 && actorLogs.length === 0) {
    return { actors: 0, inserted: 0, parsed: 0 };
  }

  await resolveBlockTimestamps(
    client,
    [
      ...pendingRows.map((row) => row.blockNumber),
      ...actorLogs
        .map((log) => (log.blockNumber ? BigInt(log.blockNumber) : 0n))
        .filter((blockNumber) => blockNumber > 0n)
    ],
    blockTimestampCache
  );

  const chunkSize = 250;
  const chunkSizeActors = 250;

  // Actor rows make daily HP eligibility independent of payout attribution.
  const actorRows = buildDailyHpActorRows(actorLogs, (blockNumber) =>
    blockTimestampCache.get(blockNumber.toString())
  ).map((row) => ({
    account_address: row.account_address,
    action_day: dailyHpActionDay(row.block_timestamp),
    action_type: row.action_type,
    block_timestamp: row.block_timestamp,
    log_index: row.log_index,
    tx_hash: row.tx_hash
  }));

  for (let offset = 0; offset < actorRows.length; offset += chunkSizeActors) {
    const chunk = actorRows.slice(offset, offset + chunkSizeActors);
    const { error } = await supabase.from("daily_hp_actions").upsert(chunk, {
      ignoreDuplicates: true,
      onConflict: "tx_hash,log_index"
    });

    if (error) {
      throw new Error(`${sourceId} actor upsert failed: ${error.message}`);
    }
  }

  if (pendingRows.length === 0) {
    return { actors: actorRows.length, inserted: 0, parsed: 0 };
  }

  const parsedRows: AuthorPayoutEventRow[] = pendingRows.map((row) => ({
    ...row.parsed,
    block_number: Number(row.blockNumber),
    block_timestamp:
      blockTimestampCache.get(row.blockNumber.toString()) ??
      new Date(0).toISOString(),
    chain_id: LENS_CHAIN_ID,
    log_index: row.logIndex,
    tx_hash: row.txHash
  }));

  let inserted = 0;

  for (let offset = 0; offset < parsedRows.length; offset += chunkSize) {
    const chunk = parsedRows.slice(offset, offset + chunkSize);
    const { error } = await supabase
      .from("author_payout_events")
      .upsert(chunk, {
        ignoreDuplicates: true,
        onConflict: "chain_id,tx_hash,log_index,payout_role"
      });

    if (error) {
      throw new Error(`${sourceId} event upsert failed: ${error.message}`);
    }

    inserted += chunk.length;
  }

  return { actors: actorRows.length, inserted, parsed: parsedRows.length };
};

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
  const lensRpcUrl =
    Deno.env.get("LENS_RPC_URL") ??
    lensAuthorPayoutChain.rpcUrls.default.http[0];
  const configuredFromBlock = Deno.env.get("AUTHOR_PAYOUT_SYNC_FROM_BLOCK");

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(500, { message: "Supabase service is not configured" });
  }

  if (!isAuthorized(request, serviceRoleKey)) {
    return jsonResponse(401, { message: "Unauthorized" });
  }

  const skipRebuild = await readSkipRebuildFlag(request);

  try {
    return await runAuthorPayoutSync({
      configuredFromBlock,
      lensRpcUrl,
      serviceRoleKey,
      skipRebuild,
      supabaseUrl
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Author payout sync failed:", message);
    return jsonResponse(500, {
      error: message,
      message: "Author payout sync failed"
    });
  }
});

const runAuthorPayoutSync = async ({
  configuredFromBlock,
  lensRpcUrl,
  serviceRoleKey,
  skipRebuild,
  supabaseUrl
}: {
  configuredFromBlock?: string;
  lensRpcUrl: string;
  serviceRoleKey: string;
  skipRebuild: boolean;
  supabaseUrl: string;
}) => {
  const supabase = createClient(supabaseUrl, serviceRoleKey);

  // The 5-minute and hourly jobs share one lease so a slow catch-up cannot be
  // doubled by the shorter interval.
  const { data: lockClaimed, error: lockError } = await supabase.rpc(
    "claim_author_payout_sync_lock",
    { p_stale_ms: AUTHOR_PAYOUT_SYNC_LOCK_STALE_MS }
  );

  if (lockError) {
    return jsonResponse(500, {
      error: lockError.message,
      message: "Failed to take the author payout sync lock"
    });
  }

  if (lockClaimed !== true) {
    return jsonResponse(200, {
      message: "Author payout sync already running",
      skipped: true
    });
  }

  try {
    return await syncAuthorPayouts({
      configuredFromBlock,
      lensRpcUrl,
      skipRebuild,
      supabase
    });
  } finally {
    const { error: releaseError } = await supabase.rpc(
      "release_author_payout_sync_lock"
    );

    if (releaseError) {
      console.error(
        "Failed to release the author payout sync lock:",
        releaseError.message
      );
    }
  }
};

const syncAuthorPayouts = async ({
  configuredFromBlock,
  lensRpcUrl,
  skipRebuild,
  supabase
}: {
  configuredFromBlock?: string;
  lensRpcUrl: string;
  skipRebuild: boolean;
  supabase: ReturnType<typeof createClient>;
}) => {
  const client = createPublicClient({
    chain: lensAuthorPayoutChain,
    transport: http(lensRpcUrl)
  });

  const currentBlock = await client.getBlockNumber();
  const configuredMaxBlocksPerRun = parseMaxBlocksPerRun();
  const configuredFallbackFromBlock = configuredFromBlock
    ? BigInt(configuredFromBlock)
    : null;

  const resolveSourceStartBlock = (sourceId: SyncSourceId): bigint => {
    if (configuredFallbackFromBlock !== null) {
      return configuredFallbackFromBlock;
    }

    return sourceId === "post_rule_v2_post"
      ? SOCIAL_PAYMENT_POST_HP_FIRST_BLOCK
      : SOCIAL_PAYMENT_MODULE_FIRST_BLOCK;
  };

  const resolveSourceMaxBlocks = (sourceId: SyncSourceId): bigint =>
    sourceId === "post_rule_v2_post" &&
    configuredMaxBlocksPerRun < POST_HP_MAX_BLOCKS_PER_RUN
      ? POST_HP_MAX_BLOCKS_PER_RUN
      : configuredMaxBlocksPerRun;

  const { data: syncRows, error: syncStateError } = await supabase
    .from("author_payout_sync_state")
    .select("id, last_indexed_block");

  if (syncStateError) {
    return jsonResponse(500, {
      error: syncStateError.message,
      message: "Failed to read sync state"
    });
  }

  const syncStateById = new Map(
    (syncRows ?? []).map((row) => [row.id, BigInt(row.last_indexed_block ?? 0)])
  );

  const results: Record<string, unknown> = {
    currentChainBlock: Number(currentBlock),
    maxBlocksPerRun: Number(configuredMaxBlocksPerRun),
    sources: {} as Record<string, unknown>
  };

  let allSourcesCaughtUp = true;

  for (const sourceId of SYNC_SOURCE_IDS) {
    const storedLast = syncStateById.get(sourceId) ?? 0n;
    const sourceFallbackFromBlock = resolveSourceStartBlock(sourceId);
    const sourceMaxBlocksPerRun = resolveSourceMaxBlocks(sourceId);
    const fromBlock =
      storedLast > 0n ? storedLast + 1n : sourceFallbackFromBlock;
    const maxToBlock = fromBlock + sourceMaxBlocksPerRun - 1n;
    const toBlock = currentBlock > maxToBlock ? maxToBlock : currentBlock;

    if (fromBlock > toBlock) {
      await touchSyncState(supabase, sourceId, Number(storedLast));

      results.sources[sourceId] = {
        caughtUp: true,
        fromBlock: Number(fromBlock),
        indexedToBlock: Number(storedLast),
        inserted: 0,
        parsed: 0
      };
      continue;
    }

    const { actors, inserted, parsed } = await syncSource(
      client,
      supabase,
      sourceId,
      fromBlock,
      toBlock
    );

    await touchSyncState(supabase, sourceId, Number(toBlock));

    const caughtUp = toBlock === currentBlock;

    if (REBUILD_GATE_SOURCE_IDS.includes(sourceId)) {
      allSourcesCaughtUp = allSourcesCaughtUp && caughtUp;
    }

    results.sources[sourceId] = {
      actors,
      caughtUp,
      fromBlock: Number(fromBlock),
      indexedToBlock: Number(toBlock),
      inserted,
      parsed
    };
  }

  let interactionHpRebuild: unknown = {
    reason: skipRebuild ? "incremental_run" : "sync_not_caught_up",
    skipped: true
  };

  if (allSourcesCaughtUp && !skipRebuild) {
    const { data, error: interactionHpRebuildError } = await supabase.rpc(
      "rebuild_leaderboard_interaction_hp"
    );

    if (interactionHpRebuildError) {
      return jsonResponse(500, {
        error: interactionHpRebuildError.message,
        message: "Failed to rebuild leaderboard interaction HP"
      });
    }

    interactionHpRebuild = data;
  }

  const { count: totalsCount, error: totalsError } = await supabase
    .from("author_payout_totals")
    .select("payout_author_address", { count: "exact", head: true });

  if (totalsError) {
    return jsonResponse(500, {
      error: totalsError.message,
      message: "Failed to count author totals"
    });
  }

  let referralResolve: unknown = null;
  let referralRewards: unknown = null;

  if (allSourcesCaughtUp && !skipRebuild) {
    referralResolve = await resolvePendingReferrerAddresses(supabase);
    const { data, error: referralRewardsError } = await supabase.rpc(
      "process_referral_rewards"
    );

    if (referralRewardsError) {
      return jsonResponse(500, {
        error: referralRewardsError.message,
        message: "Failed to process referral rewards"
      });
    }

    referralRewards = data;
  } else {
    const reason = skipRebuild ? "incremental_run" : "sync_not_caught_up";
    referralResolve = { reason, skipped: true };
    referralRewards = { reason, skipped: true };
  }

  return jsonResponse(200, {
    ...results,
    allSourcesCaughtUp,
    authorCount: totalsCount ?? 0,
    blockChunkSize: Number(BLOCK_CHUNK_SIZE),
    interactionHpRebuild,
    message: "Author payout sync completed",
    referralResolve,
    referralRewards,
    skippedRebuild: skipRebuild
  });
};
