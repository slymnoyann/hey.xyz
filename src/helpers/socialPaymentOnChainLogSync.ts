import type { QueryClient } from "@tanstack/react-query";
import type { PublicClient } from "viem";
import { CHAIN } from "@/data/chain";
import { blockNumberCache } from "@/helpers/blockNumberCache";
import { fetchSocialPaymentHubExecutedPostIdsFromBlock } from "@/helpers/socialPaymentHubExecutedPostIds";
import { fetchSocialPaymentSettlementWeiMapFromBlock } from "@/helpers/socialPaymentSettlementWeiMap";

interface SocialPaymentLogSyncMeta {
  cacheVersion?: number;
  lastSyncedBlock: string;
}

export const SOCIAL_PAYMENT_SETTLEMENT_QUERY_KEY = [
  "socialPaymentSettlementWeiMap",
  CHAIN.id
] as const;

export const SOCIAL_PAYMENT_SETTLEMENT_META_QUERY_KEY = [
  "socialPaymentSettlementWeiMapMeta",
  CHAIN.id
] as const;

export const SOCIAL_PAYMENT_HUB_EXECUTED_QUERY_KEY = [
  "socialPaymentHubExecutedPostIds",
  CHAIN.id
] as const;

export const SOCIAL_PAYMENT_HUB_EXECUTED_META_QUERY_KEY = [
  "socialPaymentHubExecutedPostIdsMeta",
  CHAIN.id
] as const;

const mergeSettlementWeiMaps = (
  base: Map<string, { authorWei: bigint; treasuryWei: bigint }>,
  incoming: Map<string, { authorWei: bigint; treasuryWei: bigint }>
): Map<string, { authorWei: bigint; treasuryWei: bigint }> => {
  if (incoming.size === 0) {
    return base;
  }

  const merged = new Map(base);
  for (const [key, row] of incoming) {
    const prev = merged.get(key);
    merged.set(key, {
      authorWei: (prev?.authorWei ?? 0n) + row.authorWei,
      treasuryWei: (prev?.treasuryWei ?? 0n) + row.treasuryWei
    });
  }
  return merged;
};

const mergeHubExecutedPostIdSets = (
  base: Set<string>,
  incoming: Set<string>
): Set<string> => {
  if (incoming.size === 0) {
    return base;
  }

  const merged = new Set(base);
  for (const key of incoming) {
    merged.add(key);
  }
  return merged;
};

const fetchSocialPaymentSettlementWeiMapIncremental = async (
  client: PublicClient,
  previousMap?: Map<string, { authorWei: bigint; treasuryWei: bigint }>,
  previousLastBlock?: bigint,
  latestBlock?: bigint
): Promise<{
  map: Map<string, { authorWei: bigint; treasuryWei: bigint }>;
  lastSyncedBlock: bigint;
}> => {
  const latest = latestBlock ?? (await blockNumberCache.get(client));
  const baseMap = previousMap ?? new Map();
  const fromBlock =
    previousLastBlock !== undefined && previousLastBlock < latest
      ? previousLastBlock + 1n
      : undefined;

  if (fromBlock !== undefined && fromBlock > latest) {
    return { lastSyncedBlock: latest, map: baseMap };
  }

  const incoming = await fetchSocialPaymentSettlementWeiMapFromBlock(
    client,
    fromBlock,
    latest
  );
  return {
    lastSyncedBlock: latest,
    map: mergeSettlementWeiMaps(baseMap, incoming)
  };
};

const fetchSocialPaymentHubExecutedPostIdsIncremental = async (
  client: PublicClient,
  previousSet?: Set<string>,
  previousLastBlock?: bigint,
  latestBlock?: bigint
): Promise<{ executed: Set<string>; lastSyncedBlock: bigint }> => {
  const latest = latestBlock ?? (await blockNumberCache.get(client));
  const baseSet = previousSet ?? new Set<string>();
  const fromBlock =
    previousLastBlock !== undefined && previousLastBlock < latest
      ? previousLastBlock + 1n
      : undefined;

  if (fromBlock !== undefined && fromBlock > latest) {
    return { executed: baseSet, lastSyncedBlock: latest };
  }

  const incoming = await fetchSocialPaymentHubExecutedPostIdsFromBlock(
    client,
    fromBlock,
    latest
  );
  return {
    executed: mergeHubExecutedPostIdSets(baseSet, incoming),
    lastSyncedBlock: latest
  };
};

const readFreshLogSyncCache = (
  queryClient: QueryClient,
  latestBlock: bigint,
  logSyncStaleTime: number
): {
  hubExecutedPostIds: Set<string>;
  settlementMap: Map<string, { authorWei: bigint; treasuryWei: bigint }>;
} | null => {
  const previousSettlement = queryClient.getQueryData<
    Map<string, { authorWei: bigint; treasuryWei: bigint }>
  >(SOCIAL_PAYMENT_SETTLEMENT_QUERY_KEY);
  const settlementMeta = queryClient.getQueryData<SocialPaymentLogSyncMeta>(
    SOCIAL_PAYMENT_SETTLEMENT_META_QUERY_KEY
  );
  const previousHub = queryClient.getQueryData<Set<string>>(
    SOCIAL_PAYMENT_HUB_EXECUTED_QUERY_KEY
  );
  const hubMeta = queryClient.getQueryData<SocialPaymentLogSyncMeta>(
    SOCIAL_PAYMENT_HUB_EXECUTED_META_QUERY_KEY
  );

  if (!previousSettlement || !previousHub || !settlementMeta || !hubMeta) {
    return null;
  }

  const settlementBlock = BigInt(settlementMeta.lastSyncedBlock);
  const hubBlock = BigInt(hubMeta.lastSyncedBlock);

  if (settlementBlock < latestBlock || hubBlock < latestBlock) {
    return null;
  }

  const now = Date.now();
  const settlementUpdatedAt =
    queryClient.getQueryState(SOCIAL_PAYMENT_SETTLEMENT_QUERY_KEY)
      ?.dataUpdatedAt ?? 0;
  const hubUpdatedAt =
    queryClient.getQueryState(SOCIAL_PAYMENT_HUB_EXECUTED_QUERY_KEY)
      ?.dataUpdatedAt ?? 0;

  if (
    now - settlementUpdatedAt >= logSyncStaleTime ||
    now - hubUpdatedAt >= logSyncStaleTime
  ) {
    return null;
  }

  return {
    hubExecutedPostIds: previousHub,
    settlementMap: previousSettlement
  };
};

interface SyncSocialPaymentFeeGateLogMapsOptions {
  logSyncStaleTime?: number;
}

export const syncSocialPaymentFeeGateLogMaps = async (
  queryClient: QueryClient,
  client: PublicClient,
  latestBlock: bigint,
  options?: SyncSocialPaymentFeeGateLogMapsOptions
): Promise<{
  hubExecutedPostIds: Set<string>;
  settlementMap: Map<string, { authorWei: bigint; treasuryWei: bigint }>;
}> => {
  if (options?.logSyncStaleTime !== undefined) {
    const freshCache = readFreshLogSyncCache(
      queryClient,
      latestBlock,
      options.logSyncStaleTime
    );
    if (freshCache) {
      return freshCache;
    }
  }

  const previousSettlement = queryClient.getQueryData<
    Map<string, { authorWei: bigint; treasuryWei: bigint }>
  >(SOCIAL_PAYMENT_SETTLEMENT_QUERY_KEY);
  const settlementMeta = queryClient.getQueryData<SocialPaymentLogSyncMeta>(
    SOCIAL_PAYMENT_SETTLEMENT_META_QUERY_KEY
  );
  const previousHub = queryClient.getQueryData<Set<string>>(
    SOCIAL_PAYMENT_HUB_EXECUTED_QUERY_KEY
  );
  const hubMeta = queryClient.getQueryData<SocialPaymentLogSyncMeta>(
    SOCIAL_PAYMENT_HUB_EXECUTED_META_QUERY_KEY
  );

  const [settlementResult, hubResult] = await Promise.all([
    fetchSocialPaymentSettlementWeiMapIncremental(
      client,
      previousSettlement ?? undefined,
      settlementMeta ? BigInt(settlementMeta.lastSyncedBlock) : undefined,
      latestBlock
    ),
    fetchSocialPaymentHubExecutedPostIdsIncremental(
      client,
      previousHub ?? undefined,
      hubMeta ? BigInt(hubMeta.lastSyncedBlock) : undefined,
      latestBlock
    )
  ]);

  queryClient.setQueryData(
    SOCIAL_PAYMENT_SETTLEMENT_QUERY_KEY,
    settlementResult.map
  );
  queryClient.setQueryData(SOCIAL_PAYMENT_SETTLEMENT_META_QUERY_KEY, {
    lastSyncedBlock: settlementResult.lastSyncedBlock.toString()
  } satisfies SocialPaymentLogSyncMeta);
  queryClient.setQueryData(
    SOCIAL_PAYMENT_HUB_EXECUTED_QUERY_KEY,
    hubResult.executed
  );
  queryClient.setQueryData(SOCIAL_PAYMENT_HUB_EXECUTED_META_QUERY_KEY, {
    lastSyncedBlock: hubResult.lastSyncedBlock.toString()
  } satisfies SocialPaymentLogSyncMeta);

  return {
    hubExecutedPostIds: hubResult.executed,
    settlementMap: settlementResult.map
  };
};
