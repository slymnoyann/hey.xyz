import { createClient } from "npm:@supabase/supabase-js@2.49.8";
import {
  type Address,
  createPublicClient,
  getAddress,
  http
} from "npm:viem@2.21.54";
import {
  DEFAULT_LENS_RPC_URL,
  fetchPremiumSubscriptionLogs,
  isPremiumSubscriptionActive,
  LENS_CHAIN_ID,
  LENS_GRAPHQL_URL,
  LENS_MULTICALL3_ADDRESS,
  normalizeAddress,
  PREMIUM_CONTRACT_ADDRESS,
  PREMIUM_GIFT_SENT_TOPIC,
  PREMIUM_RPC_TIMEOUT_MS,
  PREMIUM_SCAN_FROM_BLOCK,
  PREMIUM_SUBSCRIBED_TOPIC,
  PREMIUM_SUBSCRIPTION_READ_ABI,
  PREMIUM_TIER_ENTERPRISE,
  PREMIUM_TIER_NONE,
  PREMIUM_TIER_UPGRADED_TOPIC
} from "../_shared/premiumChain.ts";

interface PremiumMemberHpFlags {
  address: string;
  is_active: boolean;
  tier: number;
  ultra_hp_baseline_frozen: boolean | null;
  ultra_hp_lifetime_2x: boolean | null;
}

const loadPremiumMemberHpFlags = async (
  supabase: ReturnType<typeof createClient>,
  addresses: string[]
): Promise<{
  error: string | null;
  flags: Map<string, PremiumMemberHpFlags>;
}> => {
  const flags = new Map<string, PremiumMemberHpFlags>();
  const chunkSize = 200;

  for (let index = 0; index < addresses.length; index += chunkSize) {
    const chunk = addresses.slice(index, index + chunkSize);
    const { data, error } = await supabase
      .from("premium_members")
      .select(
        "address,tier,is_active,ultra_hp_baseline_frozen,ultra_hp_lifetime_2x"
      )
      .in("address", chunk);

    if (error) {
      return { error: error.message, flags };
    }

    for (const row of data ?? []) {
      flags.set(normalizeAddress(row.address), row as PremiumMemberHpFlags);
    }
  }

  return { error: null, flags };
};

const MULTICALL_CHUNK_SIZE = 150;

/** Hard-return before the ~150s Edge gateway. Catch-up cron is every 1 minute. */
const HARD_RETURN_MS = 80_000;
const LOG_SCAN_MS = 50_000;
const MEMBER_REFRESH_UNTIL_MS = 68_000;
const IN_PROGRESS_LOCK_MS = 180_000;
const CAUGHT_UP_INTERVAL_MS = 10 * 60 * 1000;

const nextCronSeconds = (caughtUpToChainHead: boolean): number =>
  caughtUpToChainHead ? 600 : 60;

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

const lensChain = {
  contracts: {
    multicall3: {
      address: LENS_MULTICALL3_ADDRESS
    }
  },
  id: LENS_CHAIN_ID,
  name: "Lens",
  nativeCurrency: { decimals: 18, name: "GHO", symbol: "GHO" },
  rpcUrls: {
    default: { http: [DEFAULT_LENS_RPC_URL] }
  }
} as const;

const decodeAddressTopic = (topic?: string | null): Address | null => {
  if (!topic || topic.length !== 66) {
    return null;
  }

  try {
    return getAddress(`0x${topic.slice(26)}`);
  } catch {
    return null;
  }
};

const collectAddressesFromLog = (log: {
  eventName?: string;
  topics?: readonly string[] | string[];
}): Address[] => {
  const topic0 = (log.topics?.[0] ?? "").toLowerCase();
  const isSubscribed =
    log.eventName === "Subscribed" ||
    topic0 === PREMIUM_SUBSCRIBED_TOPIC.toLowerCase();
  const isTierUpgraded =
    log.eventName === "TierUpgraded" ||
    topic0 === PREMIUM_TIER_UPGRADED_TOPIC.toLowerCase();
  const isGiftSent =
    log.eventName === "GiftSent" ||
    topic0 === PREMIUM_GIFT_SENT_TOPIC.toLowerCase();

  if (isSubscribed || isTierUpgraded) {
    const subscriber = decodeAddressTopic(log.topics?.[1]);
    return subscriber ? [subscriber] : [];
  }

  if (isGiftSent) {
    const recipient = decodeAddressTopic(log.topics?.[2]);
    return recipient ? [recipient] : [];
  }

  return [];
};

const readSyncMode = async (
  request: Request
): Promise<"backfill" | "incremental"> => {
  const urlMode = new URL(request.url).searchParams.get("mode")?.trim();

  if (urlMode === "backfill") {
    return "backfill";
  }

  try {
    const body = (await request.json()) as { mode?: unknown } | null;

    if (body?.mode === "backfill") {
      return "backfill";
    }
  } catch {}

  return "incremental";
};

const resolveCuratedAddresses = async (
  localNames: readonly string[],
  deadlineAt?: number
): Promise<Address[]> => {
  if (localNames.length === 0) {
    return [];
  }

  if (deadlineAt !== undefined && Date.now() >= deadlineAt) {
    return [];
  }

  const remainingMs =
    deadlineAt === undefined ? 8_000 : Math.max(1, deadlineAt - Date.now());

  let response: Response;

  try {
    response = await fetch(LENS_GRAPHQL_URL, {
      body: JSON.stringify({
        query: `
        query CuratedWhoToFollow($request: AccountsBulkRequest!) {
          accountsBulk(request: $request) {
            address
          }
        }
      `,
        variables: {
          request: {
            usernames: localNames.map((localName) => ({ localName }))
          }
        }
      }),
      headers: {
        "Content-Type": "application/json"
      },
      method: "POST",
      signal: AbortSignal.timeout(Math.min(8_000, remainingMs))
    });
  } catch {
    return [];
  }

  if (!response.ok) {
    return [];
  }

  const payload = (await response.json()) as {
    data?: { accountsBulk?: Array<{ address?: string | null }> };
  };

  const addresses: Address[] = [];

  for (const account of payload.data?.accountsBulk ?? []) {
    if (!account.address) {
      continue;
    }

    try {
      addresses.push(getAddress(account.address));
    } catch {}
  }

  return addresses;
};

type SubscriptionState = {
  address: Address;
  expiryUnix: bigint;
  tier: number;
};

const readSubscriptionChunk = async (
  client: ReturnType<typeof createPublicClient>,
  chunk: Address[]
): Promise<{ failed: Address[]; states: SubscriptionState[] }> => {
  const contracts = chunk.flatMap((address) => [
    {
      abi: PREMIUM_SUBSCRIPTION_READ_ABI,
      address: PREMIUM_CONTRACT_ADDRESS,
      args: [address] as const,
      functionName: "tierOf" as const
    },
    {
      abi: PREMIUM_SUBSCRIPTION_READ_ABI,
      address: PREMIUM_CONTRACT_ADDRESS,
      args: [address] as const,
      functionName: "expiryOf" as const
    }
  ]);

  let results: Awaited<ReturnType<typeof client.multicall>>;

  try {
    results = await client.multicall({
      allowFailure: true,
      contracts
    });
  } catch {
    return { failed: chunk, states: [] };
  }

  const failed: Address[] = [];
  const states: SubscriptionState[] = [];

  for (let index = 0; index < chunk.length; index++) {
    const address = chunk[index];
    const tierResult = results[index * 2];
    const expiryResult = results[index * 2 + 1];

    if (
      !address ||
      tierResult?.status !== "success" ||
      expiryResult?.status !== "success"
    ) {
      if (address) {
        failed.push(address);
      }

      continue;
    }

    states.push({
      address,
      expiryUnix: BigInt(expiryResult.result),
      tier: Number(tierResult.result)
    });
  }

  return { failed, states };
};

const readSubscriptionStates = async (
  client: ReturnType<typeof createPublicClient>,
  addresses: readonly Address[],
  deadlineAt?: number
) => {
  const states: SubscriptionState[] = [];
  let pending = [...addresses];
  let timedOut = false;

  for (let attempt = 0; attempt < 2 && pending.length > 0; attempt++) {
    const failed: Address[] = [];

    for (
      let offset = 0;
      offset < pending.length;
      offset += MULTICALL_CHUNK_SIZE
    ) {
      if (deadlineAt !== undefined && Date.now() >= deadlineAt) {
        timedOut = true;
        failed.push(...pending.slice(offset));
        break;
      }

      if (
        deadlineAt !== undefined &&
        deadlineAt - Date.now() < PREMIUM_RPC_TIMEOUT_MS
      ) {
        timedOut = true;
        failed.push(...pending.slice(offset));
        break;
      }

      const chunk = pending.slice(offset, offset + MULTICALL_CHUNK_SIZE);
      const result = await readSubscriptionChunk(client, chunk);
      states.push(...result.states);
      failed.push(...result.failed);
    }

    pending = timedOut ? [] : failed;
  }

  return { states, timedOut };
};

const isAuthorized = (request: Request, serviceRoleKey: string): boolean => {
  const authorization = request.headers.get("Authorization")?.trim() ?? "";
  const cronSecret = request.headers.get("x-cron-secret")?.trim() ?? "";
  const configuredCronSecret = Deno.env.get("PREMIUM_SYNC_CRON_SECRET")?.trim();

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

interface ClaimPremiumSyncLockResult {
  caught_up_to_chain_head?: boolean;
  claimed: boolean;
  last_indexed_block?: number;
  last_synced_at?: string | null;
}

const claimPremiumSyncLock = async (
  supabase: ReturnType<typeof createClient>,
  staleMs: number
): Promise<{
  claim: ClaimPremiumSyncLockResult | null;
  error: string | null;
}> => {
  const { data, error } = await supabase.rpc("claim_premium_sync_lock", {
    p_stale_ms: staleMs
  });

  if (!error) {
    return {
      claim: (data ?? { claimed: false }) as ClaimPremiumSyncLockResult,
      error: null
    };
  }

  const lockAt = new Date().toISOString();
  const lockThreshold = new Date(Date.now() - staleMs).toISOString();
  const { data: lockRow, error: lockError } = await supabase
    .from("premium_sync_state")
    .update({ sync_started_at: lockAt })
    .eq("id", "default")
    .or(`sync_started_at.is.null,sync_started_at.lt."${lockThreshold}"`)
    .select("id")
    .maybeSingle();

  if (lockError) {
    return { claim: null, error: lockError.message };
  }

  return {
    claim: { claimed: Boolean(lockRow) },
    error: null
  };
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
  const lensRpcUrl = Deno.env.get("LENS_RPC_URL") ?? DEFAULT_LENS_RPC_URL;
  const configuredFromBlock = Deno.env.get("PREMIUM_SYNC_FROM_BLOCK");

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(500, { message: "Supabase service is not configured" });
  }

  if (!isAuthorized(request, serviceRoleKey)) {
    return jsonResponse(401, { message: "Unauthorized" });
  }

  const syncMode = await readSyncMode(request);
  const supabase = createClient(supabaseUrl, serviceRoleKey);
  const startedAt = Date.now();
  const logDeadlineAt = startedAt + LOG_SCAN_MS;
  const memberDeadlineAt = startedAt + MEMBER_REFRESH_UNTIL_MS;
  const hardDeadlineAt = startedAt + HARD_RETURN_MS;
  const client = createPublicClient({
    chain: lensChain,
    transport: http(lensRpcUrl, { timeout: PREMIUM_RPC_TIMEOUT_MS })
  });

  let releaseStartedAt = false;

  try {
    const { data: syncState, error: syncStateError } = await supabase
      .from("premium_sync_state")
      .select(
        "last_indexed_block, last_synced_at, sync_started_at, caught_up_to_chain_head"
      )
      .eq("id", "default")
      .maybeSingle();

    if (syncStateError) {
      return jsonResponse(500, {
        error: syncStateError.message,
        message: "Failed to read sync state"
      });
    }

    const startedMs = syncState?.sync_started_at
      ? Date.parse(syncState.sync_started_at)
      : Number.NaN;

    if (
      !Number.isNaN(startedMs) &&
      Date.now() - startedMs < IN_PROGRESS_LOCK_MS
    ) {
      return jsonResponse(200, {
        lastSyncedAt: syncState?.last_synced_at,
        message: "Premium sync already in progress",
        nextCronSeconds: 60,
        skipped: true
      });
    }

    const lastSyncedMs = syncState?.last_synced_at
      ? Date.parse(syncState.last_synced_at)
      : Number.NaN;

    if (
      syncMode !== "backfill" &&
      syncState?.caught_up_to_chain_head &&
      !Number.isNaN(lastSyncedMs) &&
      Date.now() - lastSyncedMs < CAUGHT_UP_INTERVAL_MS
    ) {
      return jsonResponse(200, {
        caughtUpToChainHead: true,
        lastSyncedAt: syncState.last_synced_at,
        message: "Premium sync is caught up; next run in 10 minutes",
        nextCronSeconds: 600,
        skipped: true
      });
    }

    const { claim, error: lockError } = await claimPremiumSyncLock(
      supabase,
      IN_PROGRESS_LOCK_MS
    );

    if (lockError) {
      return jsonResponse(500, {
        error: lockError,
        message: "Failed to claim sync lock"
      });
    }

    if (!claim?.claimed) {
      return jsonResponse(200, {
        lastSyncedAt: syncState?.last_synced_at,
        message: "Premium sync already in progress",
        nextCronSeconds: 60,
        skipped: true
      });
    }

    releaseStartedAt = true;

    let currentBlock: bigint;

    try {
      currentBlock = await client.getBlockNumber();
    } catch (error) {
      return jsonResponse(200, {
        caughtUpToChainHead: false,
        error: error instanceof Error ? error.message : String(error),
        message: "Premium member sync stopped; will resume next minute",
        nextCronSeconds: 60
      });
    }
    let scanFromBlock = PREMIUM_SCAN_FROM_BLOCK;

    if (configuredFromBlock) {
      const configured = BigInt(configuredFromBlock);

      if (configured > 0n && configured < scanFromBlock) {
        scanFromBlock = configured;
      }
    }
    const storedLastBlock = BigInt(syncState?.last_indexed_block ?? 0);
    const isBackfill = syncMode === "backfill" || storedLastBlock === 0n;
    const fromBlock = isBackfill
      ? scanFromBlock
      : storedLastBlock >= scanFromBlock
        ? storedLastBlock + 1n
        : scanFromBlock;
    const toBlock = currentBlock;
    const discoveredAddresses = new Set<string>();
    let scannedLogs = 0;
    let logScanComplete = fromBlock > toBlock;
    let scannedToBlock: bigint | null = fromBlock > toBlock ? toBlock : null;

    let scanRpcError: string | undefined;

    if (fromBlock <= toBlock) {
      const scan = await fetchPremiumSubscriptionLogs(
        client,
        fromBlock,
        toBlock,
        { deadlineAt: logDeadlineAt }
      );
      scannedLogs = scan.logs.length;
      logScanComplete = scan.complete;
      scannedToBlock = scan.scannedToBlock;
      scanRpcError = scan.rpcError;

      for (const log of scan.logs) {
        for (const address of collectAddressesFromLog(log)) {
          discoveredAddresses.add(normalizeAddress(address));
        }
      }

      const nowIso = new Date().toISOString();
      const discoveredRows = [...discoveredAddresses].map((address) => ({
        address,
        last_seen_at: nowIso
      }));

      if (discoveredRows.length > 0) {
        await supabase
          .from("premium_member_candidates")
          .upsert(discoveredRows, { onConflict: "address" });
      }
    }

    const indexedToBlock =
      scannedToBlock ??
      (storedLastBlock > 0n ? storedLastBlock : scanFromBlock - 1n);

    const caughtUpToChainHead =
      logScanComplete && indexedToBlock === currentBlock;

    const saveCursor = async ({
      block,
      caughtUp,
      finish,
      syncedAt
    }: {
      block: bigint;
      caughtUp: boolean;
      finish: boolean;
      syncedAt: string;
    }) => {
      if (block < 0n && !finish) {
        return { error: null };
      }

      const payload: {
        caught_up_to_chain_head: boolean;
        last_indexed_block?: number;
        last_synced_at?: string;
        sync_started_at?: string | null;
      } = {
        caught_up_to_chain_head: caughtUp
      };

      if (block >= 0n) {
        payload.last_indexed_block = Number(block);
      }

      if (finish) {
        payload.last_synced_at = syncedAt;
        payload.sync_started_at = null;
      }

      return supabase
        .from("premium_sync_state")
        .update(payload)
        .eq("id", "default");
    };

    const persistScanProgress = async () => {
      if (fromBlock > toBlock && logScanComplete) {
        return saveCursor({
          block: toBlock,
          caughtUp: false,
          finish: false,
          syncedAt: new Date().toISOString()
        });
      }

      if (scannedToBlock === null) {
        return { error: null };
      }

      return saveCursor({
        block: scannedToBlock,
        caughtUp: false,
        finish: false,
        syncedAt: new Date().toISOString()
      });
    };

    const finishSync = async (
      syncedAt: string,
      caughtUp = caughtUpToChainHead
    ) => {
      const block =
        fromBlock > toBlock && logScanComplete
          ? toBlock
          : (scannedToBlock ??
            (storedLastBlock > 0n ? storedLastBlock : scanFromBlock - 1n));

      return saveCursor({
        block,
        caughtUp,
        finish: true,
        syncedAt
      });
    };

    if (scannedToBlock !== null || (fromBlock > toBlock && logScanComplete)) {
      await persistScanProgress();
    }

    const stopEarly = async (
      extra: Record<string, unknown> = {}
    ): Promise<Response> => {
      const timedOut = extra.timedOut === true;
      const caughtUp = timedOut ? false : caughtUpToChainHead;
      const syncedAt = new Date().toISOString();
      await finishSync(syncedAt, caughtUp);
      releaseStartedAt = false;

      return jsonResponse(200, {
        caughtUpToChainHead: caughtUp,
        currentChainBlock: Number(currentBlock),
        indexedToBlock: Number(indexedToBlock < 0n ? 0n : indexedToBlock),
        mode: isBackfill || !logScanComplete ? "backfill" : "incremental",
        nextCronSeconds: nextCronSeconds(caughtUp),
        scannedLogs,
        ...extra
      });
    };

    if (Date.now() >= memberDeadlineAt || Date.now() >= hardDeadlineAt) {
      return await stopEarly({
        error: scanRpcError,
        message: "Premium member sync stopped; will resume next minute",
        timedOut: true
      });
    }

    const { data: curatedRows } = await supabase
      .from("curated_who_to_follow")
      .select("local_name")
      .order("priority", { ascending: false });

    const curatedAddresses = await resolveCuratedAddresses(
      (curatedRows ?? []).map((row) => row.local_name),
      memberDeadlineAt
    );

    for (const address of curatedAddresses) {
      discoveredAddresses.add(normalizeAddress(address));
    }

    const { data: candidateRows } = await supabase
      .from("premium_member_candidates")
      .select("address");

    const candidateAddresses = (candidateRows ?? []).map((row) =>
      normalizeAddress(row.address)
    );
    const allKnownAddresses = [
      ...new Set([
        ...discoveredAddresses,
        ...candidateAddresses,
        ...curatedAddresses.map((address) => normalizeAddress(address))
      ])
    ] as Address[];

    let refreshAddresses = allKnownAddresses;

    if (Date.now() >= memberDeadlineAt || Date.now() >= hardDeadlineAt) {
      return await stopEarly({
        error: scanRpcError,
        message: "Premium member sync stopped; will resume next minute",
        timedOut: true
      });
    }

    if (!logScanComplete) {
      const { data: memberRows } = await supabase
        .from("premium_members")
        .select("address");

      const syncedMembers = new Set(
        (memberRows ?? []).map((row) => normalizeAddress(row.address))
      );

      refreshAddresses = [
        ...new Set([
          ...discoveredAddresses,
          ...curatedAddresses.map((address) => normalizeAddress(address)),
          ...candidateAddresses.filter((address) => !syncedMembers.has(address))
        ])
      ] as Address[];
    }

    if (refreshAddresses.length === 0) {
      return await stopEarly({
        activeMembers: 0,
        error: scanRpcError,
        syncedMembers: 0
      });
    }

    const { states, timedOut: memberRefreshTimedOut } =
      await readSubscriptionStates(client, refreshAddresses, memberDeadlineAt);
    const existingFlags = await loadPremiumMemberHpFlags(
      supabase,
      Date.now() >= hardDeadlineAt ? [] : refreshAddresses
    );

    const syncedAt = new Date().toISOString();
    const memberRows = states.map((state) => ({
      address: normalizeAddress(state.address),
      expiry_unix: state.expiryUnix.toString(),
      is_active:
        state.tier !== PREMIUM_TIER_NONE &&
        isPremiumSubscriptionActive(state.expiryUnix),
      synced_at: syncedAt,
      tier: state.tier
    }));

    const freezeAddresses = memberRows
      .filter((row) => {
        if (row.tier !== PREMIUM_TIER_ENTERPRISE || !row.is_active) {
          return false;
        }

        const previous = existingFlags.flags.get(row.address);
        const wasUltra =
          previous?.tier === PREMIUM_TIER_ENTERPRISE && previous.is_active;

        if (wasUltra) {
          return false;
        }

        return (
          !previous?.ultra_hp_lifetime_2x && !previous?.ultra_hp_baseline_frozen
        );
      })
      .map((row) => row.address);

    if (memberRows.length > 0) {
      await supabase
        .from("premium_members")
        .upsert(memberRows, { onConflict: "address" });
    }

    await finishSync(syncedAt);
    releaseStartedAt = false;

    if (freezeAddresses.length > 0 && Date.now() < hardDeadlineAt) {
      await supabase.rpc("freeze_ultra_hp_baselines", {
        p_addresses: freezeAddresses
      });
    }

    const activeCount = memberRows.filter((row) => row.is_active).length;

    return jsonResponse(200, {
      activeMembers: activeCount,
      caughtUpToChainHead,
      currentChainBlock: Number(currentBlock),
      frozenUltraBaselines: freezeAddresses.length,
      indexedToBlock: Number(indexedToBlock < 0n ? 0n : indexedToBlock),
      memberRefreshTimedOut,
      mode: isBackfill || !logScanComplete ? "backfill" : "incremental",
      nextCronSeconds: nextCronSeconds(caughtUpToChainHead),
      scannedLogs,
      syncedMembers: memberRows.length,
      ...(scanRpcError ? { error: scanRpcError } : {})
    });
  } catch (error) {
    return jsonResponse(200, {
      caughtUpToChainHead: false,
      error: error instanceof Error ? error.message : String(error),
      message: "Premium member sync stopped; will resume next minute",
      nextCronSeconds: 60
    });
  } finally {
    if (releaseStartedAt) {
      await supabase
        .from("premium_sync_state")
        .update({ sync_started_at: null })
        .eq("id", "default");
    }
  }
});
