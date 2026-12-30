import { BLOCK_EXPLORER_URL } from "@/data/constants";
import { PRIMARY_LENS_RPC_URL } from "@/data/rpcs";

const ACTIVITY_FETCH_TIMEOUT_MS = 8000;

/**
 * How long a resolved activity lookup is trusted. A manager's newest outgoing
 * transaction does not move often, so re-querying on every settings visit would
 * only add load to the indexer and the RPC.
 */
export const MANAGER_ACTIVITY_CACHE_TTL_MS = 6 * 60 * 60 * 1000;

export interface ManagerActivitySnapshot {
  /** `null` when the nonce could not be read. */
  hasEverTransacted: boolean | null;
  /** Newest outgoing transaction time in ms, or `null` when unknown. */
  lastActivityAtMs: number | null;
}

interface ActivityCacheEntry {
  fetchedAt: number;
  snapshot: ManagerActivitySnapshot;
}

const UNKNOWN_ACTIVITY: ManagerActivitySnapshot = {
  hasEverTransacted: null,
  lastActivityAtMs: null
};

const activityCache = new Map<string, ActivityCacheEntry>();
const inflightLookups = new Map<string, Promise<ManagerActivitySnapshot>>();

const normalizeManagerAddress = (managerAddress: string) =>
  managerAddress.toLowerCase();

const fetchJson = async (
  url: string,
  init: RequestInit
): Promise<unknown | null> => {
  try {
    const response = await fetch(url, {
      ...init,
      priority: "low",
      signal: AbortSignal.timeout(ACTIVITY_FETCH_TIMEOUT_MS)
    });

    if (!response.ok) {
      return null;
    }

    return await response.json().catch(() => null);
  } catch {
    return null;
  }
};

const fetchLastActivityAtMs = async (
  managerAddress: string
): Promise<number | null> => {
  const payload = await fetchJson(
    `${BLOCK_EXPLORER_URL}/api/v2/addresses/${managerAddress}/transactions?filter=from`,
    { headers: { accept: "application/json" }, method: "GET" }
  );

  if (!payload || typeof payload !== "object") {
    return null;
  }

  const items = (payload as { items?: unknown }).items;

  if (!Array.isArray(items) || items.length === 0) {
    return null;
  }

  const timestamp = (items[0] as { timestamp?: unknown } | undefined)
    ?.timestamp;

  if (typeof timestamp !== "string") {
    return null;
  }

  const parsed = Date.parse(timestamp);

  return Number.isFinite(parsed) ? parsed : null;
};

const fetchHasEverTransacted = async (
  managerAddress: string
): Promise<boolean | null> => {
  const payload = await fetchJson(PRIMARY_LENS_RPC_URL, {
    body: JSON.stringify({
      id: 1,
      jsonrpc: "2.0",
      method: "eth_getTransactionCount",
      params: [managerAddress, "latest"]
    }),
    headers: { "content-type": "application/json" },
    method: "POST"
  });

  if (!payload || typeof payload !== "object") {
    return null;
  }

  const result = (payload as { result?: unknown }).result;

  if (typeof result !== "string") {
    return null;
  }

  const nonce = Number.parseInt(result, 16);

  return Number.isInteger(nonce) ? nonce > 0 : null;
};

const lookupManagerActivity = async (
  managerAddress: string
): Promise<ManagerActivitySnapshot> => {
  const [lastActivityAtMs, nonceHasEverTransacted] = await Promise.all([
    fetchLastActivityAtMs(managerAddress),
    fetchHasEverTransacted(managerAddress)
  ]);

  return {
    hasEverTransacted:
      nonceHasEverTransacted ?? (lastActivityAtMs === null ? null : true),
    lastActivityAtMs
  };
};

/**
 * Resolves the freshest evidence of a manager's on-chain activity.
 *
 * The Lens GraphQL API does not expose a manager's last-used timestamp, so this
 * combines the explorer index (newest outgoing transaction) with the RPC nonce
 * (a zero nonce proves the manager never sent a transaction). Both sources are
 * best-effort: unknown fields stay `null` so callers never invent activity.
 */
export const resolveManagerActivity = async (
  managerAddress: string
): Promise<ManagerActivitySnapshot> => {
  const key = normalizeManagerAddress(managerAddress);
  const cached = activityCache.get(key);

  if (cached && Date.now() - cached.fetchedAt < MANAGER_ACTIVITY_CACHE_TTL_MS) {
    return cached.snapshot;
  }

  const inflight = inflightLookups.get(key);

  if (inflight) {
    return inflight;
  }

  const lookup = lookupManagerActivity(key)
    .then((snapshot) => {
      activityCache.set(key, { fetchedAt: Date.now(), snapshot });
      return snapshot;
    })
    .catch(() => UNKNOWN_ACTIVITY)
    .finally(() => {
      inflightLookups.delete(key);
    });

  inflightLookups.set(key, lookup);

  return lookup;
};
