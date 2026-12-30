import {
  type Address,
  decodeEventLog,
  getEventSelector,
  type Hex,
  isAddressEqual,
  type Log,
  type PublicClient,
  parseAbiItem,
  toHex
} from "viem";
import { CHAIN } from "@/data/chain";
import { CONTRACTS } from "@/data/contracts";
import { blockNumberCache } from "@/helpers/blockNumberCache";
import { SOCIAL_PAYMENT_MODULE_FIRST_BLOCK } from "@/helpers/socialPaymentSettlementWeiMap";

const SOCIAL_PAYMENT_POST_RULE_FIRST_BLOCK = SOCIAL_PAYMENT_MODULE_FIRST_BLOCK;

/** Previous V2 deploy creation block on Lens (eth_getCode binary search). */
const SOCIAL_PAYMENT_POST_RULE_V2_PREVIOUS_FIRST_BLOCK = 6_222_639n;

/** Current V2 `SocialPaymentPostRuleV2` creation block on Lens. */
export const SOCIAL_PAYMENT_POST_RULE_V2_FIRST_BLOCK = 6_222_966n;

const LOG_CHUNK_SIZE = 25_000n;

const INTERACTION_PREPAID_EVENT = parseAbiItem(
  "event InteractionPrepaid(address indexed feed, bytes32 indexed configSalt, uint256 indexed rootPostId, address payer, uint8 actionType, address payoutAuthor, uint256 authorShare, uint256 treasuryShare, uint256 prepaidUntil)"
);

const SHARES_DISTRIBUTED_EVENT = parseAbiItem(
  "event SharesDistributed(address indexed feed, address indexed payoutAuthor, address indexed groupOwner, uint256 entityId, uint8 actionType, uint256 authorShare, uint256 groupOwnerShare, uint256 treasuryShare)"
);

const INTERACTION_PREPAID_TOPIC = getEventSelector(INTERACTION_PREPAID_EVENT);

const SHARES_DISTRIBUTED_TOPIC = getEventSelector(SHARES_DISTRIBUTED_EVENT);

export const SOCIAL_PAYMENT_POST_RULE_EARNINGS_QUERY_KEY = [
  "socialPaymentPostRuleAuthorEarningsMap",
  CHAIN.id
] as const;

export const SOCIAL_PAYMENT_POST_RULE_EARNINGS_META_QUERY_KEY = [
  "socialPaymentPostRuleAuthorEarningsMapMeta",
  CHAIN.id
] as const;

export const postRuleAuthorEarningsLookupKey = (
  payoutAuthor: Address,
  feedAddress: Address,
  rootPostId: bigint
): string =>
  `${payoutAuthor.toLowerCase()}|${feedAddress.toLowerCase()}|${rootPostId.toString()}`;

const mergePostRuleAuthorEarningsMaps = (
  base: Map<string, bigint>,
  incoming: Map<string, bigint>
): Map<string, bigint> => {
  if (incoming.size === 0) {
    return base;
  }

  const merged = new Map(base);

  for (const [key, authorShare] of incoming) {
    if (authorShare <= 0n) {
      continue;
    }

    merged.set(key, (merged.get(key) ?? 0n) + authorShare);
  }

  return merged;
};

type PostRuleAuthorShareRow = {
  authorShare: bigint;
  feedAddress: Address;
  payoutAuthor: Address;
  rootPostId: bigint;
};

const decodeInteractionPrepaidAuthorShare = (
  log: Log,
  payoutAuthor?: Address
): PostRuleAuthorShareRow | null => {
  try {
    const decoded = decodeEventLog({
      abi: [INTERACTION_PREPAID_EVENT],
      data: log.data,
      eventName: "InteractionPrepaid",
      topics: log.topics
    });

    const decodedPayoutAuthor = decoded.args.payoutAuthor as Address;

    if (
      payoutAuthor !== undefined &&
      !isAddressEqual(decodedPayoutAuthor, payoutAuthor)
    ) {
      return null;
    }

    return {
      authorShare: decoded.args.authorShare as bigint,
      feedAddress: decoded.args.feed as Address,
      payoutAuthor: decodedPayoutAuthor,
      rootPostId: decoded.args.rootPostId as bigint
    };
  } catch {
    return null;
  }
};

const decodeSharesDistributedAuthorShare = (
  log: Log,
  payoutAuthor?: Address
): PostRuleAuthorShareRow | null => {
  try {
    const decoded = decodeEventLog({
      abi: [SHARES_DISTRIBUTED_EVENT],
      data: log.data,
      eventName: "SharesDistributed",
      topics: log.topics
    });

    const decodedPayoutAuthor = decoded.args.payoutAuthor as Address;

    if (
      payoutAuthor !== undefined &&
      !isAddressEqual(decodedPayoutAuthor, payoutAuthor)
    ) {
      return null;
    }

    return {
      authorShare: decoded.args.authorShare as bigint,
      feedAddress: decoded.args.feed as Address,
      payoutAuthor: decodedPayoutAuthor,
      rootPostId: decoded.args.entityId as bigint
    };
  } catch {
    return null;
  }
};

const decodePostRuleAuthorShare = (
  log: Log,
  payoutAuthor?: Address
): PostRuleAuthorShareRow | null =>
  // Each failed decode throws a costly viem error, so pick by topic first.
  log.topics[0] === SHARES_DISTRIBUTED_TOPIC
    ? decodeSharesDistributedAuthorShare(log, payoutAuthor)
    : decodeInteractionPrepaidAuthorShare(log, payoutAuthor);

const accumulateInteractionPrepaidLogsIntoMap = (
  logs: readonly Log[],
  targetMap: Map<string, bigint>,
  payoutAuthor?: Address
): void => {
  for (const log of logs) {
    const row = decodePostRuleAuthorShare(log, payoutAuthor);

    if (!row || row.authorShare <= 0n) {
      continue;
    }

    const key = postRuleAuthorEarningsLookupKey(
      row.payoutAuthor,
      row.feedAddress,
      row.rootPostId
    );
    targetMap.set(key, (targetMap.get(key) ?? 0n) + row.authorShare);
  }
};

/** Decoding one log hashes its event signature; a slice stays within a frame. */
const DECODE_SLICE_SIZE = 8;

const accumulateLogsInSlices = async (
  logs: readonly Log[],
  targetMap: Map<string, bigint>,
  payoutAuthor: Address
): Promise<void> => {
  for (let start = 0; start < logs.length; start += DECODE_SLICE_SIZE) {
    if (start > 0) {
      await new Promise((resolve) => setTimeout(resolve, 0));
    }

    accumulateInteractionPrepaidLogsIntoMap(
      logs.slice(start, start + DECODE_SLICE_SIZE),
      targetMap,
      payoutAuthor
    );
  }
};

const fetchLogsForAddress = async (
  client: PublicClient,
  address: Address,
  topic: Hex,
  from: bigint,
  latest: bigint
): Promise<Log[]> => {
  if (from > latest) {
    return [];
  }

  const collected: Log[] = [];
  let cursor = from;

  while (cursor <= latest) {
    const to =
      cursor + LOG_CHUNK_SIZE > latest ? latest : cursor + LOG_CHUNK_SIZE;
    const raw = await client.request({
      method: "eth_getLogs",
      params: [
        {
          address,
          fromBlock: toHex(cursor),
          toBlock: toHex(to),
          topics: [topic]
        }
      ]
    });
    collected.push(...(raw as Log[]));
    cursor = to + 1n;
  }

  return collected;
};

const fetchPostRuleEarningsLogs = async (
  client: PublicClient,
  options?: {
    fromBlock?: bigint;
    latestBlock?: bigint;
  }
): Promise<Log[]> => {
  const latest = options?.latestBlock ?? (await blockNumberCache.get(client));
  const requestedFrom = options?.fromBlock;
  const v1From =
    requestedFrom === undefined ||
    requestedFrom < SOCIAL_PAYMENT_POST_RULE_FIRST_BLOCK
      ? SOCIAL_PAYMENT_POST_RULE_FIRST_BLOCK
      : requestedFrom;
  const v2PreviousFrom =
    requestedFrom === undefined ||
    requestedFrom < SOCIAL_PAYMENT_POST_RULE_V2_PREVIOUS_FIRST_BLOCK
      ? SOCIAL_PAYMENT_POST_RULE_V2_PREVIOUS_FIRST_BLOCK
      : requestedFrom;
  const v2From =
    requestedFrom === undefined ||
    requestedFrom < SOCIAL_PAYMENT_POST_RULE_V2_FIRST_BLOCK
      ? SOCIAL_PAYMENT_POST_RULE_V2_FIRST_BLOCK
      : requestedFrom;

  const [v1Logs, v2Logs, v2PreviousLogs] = await Promise.all([
    fetchLogsForAddress(
      client,
      CONTRACTS.socialPaymentPostRuleV1,
      INTERACTION_PREPAID_TOPIC,
      v1From,
      latest
    ),
    fetchLogsForAddress(
      client,
      CONTRACTS.socialPaymentPostRule,
      SHARES_DISTRIBUTED_TOPIC,
      v2From,
      latest
    ),
    fetchLogsForAddress(
      client,
      CONTRACTS.socialPaymentPostRuleV2Previous,
      SHARES_DISTRIBUTED_TOPIC,
      v2PreviousFrom,
      latest
    )
  ]);

  return [...v1Logs, ...v2Logs, ...v2PreviousLogs];
};

export const fetchPostRuleAuthorEarningsMapIncremental = async (
  client: PublicClient,
  previousMap?: Map<string, bigint>,
  previousLastBlock?: bigint,
  latestBlock?: bigint
): Promise<{ lastSyncedBlock: bigint; map: Map<string, bigint> }> => {
  const latest = latestBlock ?? (await blockNumberCache.get(client));
  const baseMap = previousMap ?? new Map<string, bigint>();
  const fromBlock =
    previousLastBlock !== undefined && previousLastBlock < latest
      ? previousLastBlock + 1n
      : undefined;

  if (fromBlock !== undefined && fromBlock > latest) {
    return { lastSyncedBlock: latest, map: baseMap };
  }

  const logs = await fetchPostRuleEarningsLogs(client, {
    fromBlock,
    latestBlock: latest
  });
  const incoming = new Map<string, bigint>();
  accumulateInteractionPrepaidLogsIntoMap(logs, incoming);

  return {
    lastSyncedBlock: latest,
    map: mergePostRuleAuthorEarningsMaps(baseMap, incoming)
  };
};

/**
 * Blocks behind the head that every sync reads again instead of folding into
 * the kept snapshot. A node can answer `eth_getLogs` for the newest blocks
 * before its log index has them; re-reading a short tail costs nothing extra
 * and keeps such a log from being skipped for the rest of the session.
 */
const POST_RULE_EARNINGS_CONFIRMATIONS = 200n;

/** One read serves every earnings card for the same author or post this long. */
const POST_RULE_EARNINGS_REUSE_MS = 30_000;

/** Thread roots per V1 request (`rootPostId` is an OR list in `topics[3]`). */
const V1_ROOT_TOPICS_PER_REQUEST = 50;

/** The Lens RPC refuses a filter that matches more than 10k logs. */
const LOG_RESULT_CAP_PATTERN = /more than \d+ results/i;

const collectErrorText = (error: unknown): string => {
  const parts: string[] = [];
  let current: unknown = error;

  for (let depth = 0; current != null && depth < 5; depth += 1) {
    if (typeof current !== "object") {
      parts.push(String(current));
      break;
    }

    const { cause, details, message, shortMessage } = current as {
      cause?: unknown;
      details?: unknown;
      message?: unknown;
      shortMessage?: unknown;
    };

    for (const value of [details, shortMessage, message]) {
      if (typeof value === "string") {
        parts.push(value);
      }
    }

    current = cause;
  }

  return parts.join(" ");
};

const isLogResultCapError = (error: unknown): boolean =>
  LOG_RESULT_CAP_PATTERN.test(collectErrorText(error));

type LogTopics = (Hex | Hex[] | null)[];

/**
 * One `eth_getLogs` over the whole range; a range the node refuses for
 * matching too many logs is halved until each half fits.
 */
const requestLogsInRange = async (
  client: PublicClient,
  address: Address,
  topics: LogTopics,
  from: bigint,
  to: bigint
): Promise<Log[]> => {
  if (from > to) {
    return [];
  }

  try {
    const raw = await client.request({
      method: "eth_getLogs",
      params: [
        {
          address,
          fromBlock: toHex(from),
          toBlock: toHex(to),
          topics
        }
      ]
    });

    return raw as Log[];
  } catch (error) {
    if (from >= to || !isLogResultCapError(error)) {
      throw error;
    }

    const middle = from + (to - from) / 2n;
    const left = await requestLogsInRange(
      client,
      address,
      topics,
      from,
      middle
    );
    const right = await requestLogsInRange(
      client,
      address,
      topics,
      middle + 1n,
      to
    );

    return [...left, ...right];
  }
};

const addressTopic = (address: Address): Hex =>
  `0x${address.slice(2).toLowerCase().padStart(64, "0")}`;

const uint256Topic = (value: bigint): Hex =>
  `0x${value.toString(16).padStart(64, "0")}`;

const readLogBlockNumber = (log: Log): bigint | null => {
  const value = log.blockNumber as unknown;

  if (typeof value === "bigint") {
    return value;
  }

  if (typeof value === "string" && value.length > 0) {
    try {
      return BigInt(value);
    } catch {
      return null;
    }
  }

  return null;
};

const maxBlock = (a: bigint, b: bigint): bigint => (a > b ? a : b);

interface AuthorEarningsSnapshot {
  /** Author share per lookup key for every log at or below `safeBlock`. */
  map: Map<string, bigint>;
  safeBlock: bigint;
}

interface AuthorEarningsState {
  inFlight: Promise<Map<string, bigint>> | null;
  last: { map: Map<string, bigint>; syncedAt: number } | null;
  snapshot: AuthorEarningsSnapshot | null;
}

const authorEarningsStates = new Map<string, AuthorEarningsState>();

/**
 * V2 `SharesDistributed` logs carry `payoutAuthor` as an indexed topic, so the
 * node returns only this author's logs. The first read covers both contracts
 * from their deploy blocks; later reads in the session start from the kept
 * snapshot and only cover the confirmation tail plus newer blocks.
 */
const syncAuthorV2Earnings = async (
  client: PublicClient,
  payoutAuthor: Address,
  state: AuthorEarningsState
): Promise<Map<string, bigint>> => {
  const latest = await blockNumberCache.get(client);
  const base = state.snapshot;

  if (base && base.safeBlock >= latest) {
    return base.map;
  }

  const safeBlock =
    latest > POST_RULE_EARNINGS_CONFIRMATIONS
      ? latest - POST_RULE_EARNINGS_CONFIRMATIONS
      : 0n;
  const from = base ? base.safeBlock + 1n : 0n;
  const topics: LogTopics = [
    SHARES_DISTRIBUTED_TOPIC,
    null,
    addressTopic(payoutAuthor)
  ];
  const [v2Logs, v2PreviousLogs] = await Promise.all([
    requestLogsInRange(
      client,
      CONTRACTS.socialPaymentPostRule,
      topics,
      maxBlock(from, SOCIAL_PAYMENT_POST_RULE_V2_FIRST_BLOCK),
      latest
    ),
    requestLogsInRange(
      client,
      CONTRACTS.socialPaymentPostRuleV2Previous,
      topics,
      maxBlock(from, SOCIAL_PAYMENT_POST_RULE_V2_PREVIOUS_FIRST_BLOCK),
      latest
    )
  ]);
  const confirmedLogs: Log[] = [];
  const tailLogs: Log[] = [];

  for (const log of [...v2Logs, ...v2PreviousLogs]) {
    const blockNumber = readLogBlockNumber(log);

    if (blockNumber !== null && blockNumber <= safeBlock) {
      confirmedLogs.push(log);
    } else {
      tailLogs.push(log);
    }
  }

  const confirmed = new Map<string, bigint>();
  await accumulateLogsInSlices(confirmedLogs, confirmed, payoutAuthor);
  const tail = new Map<string, bigint>();
  await accumulateLogsInSlices(tailLogs, tail, payoutAuthor);

  state.snapshot = {
    map: mergePostRuleAuthorEarningsMaps(base?.map ?? new Map(), confirmed),
    safeBlock: base ? maxBlock(base.safeBlock, safeBlock) : safeBlock
  };

  return mergePostRuleAuthorEarningsMaps(state.snapshot.map, tail);
};

const readAuthorV2Earnings = (
  client: PublicClient,
  payoutAuthor: Address
): Promise<Map<string, bigint>> => {
  const authorKey = payoutAuthor.toLowerCase();
  let state = authorEarningsStates.get(authorKey);

  if (!state) {
    state = { inFlight: null, last: null, snapshot: null };
    authorEarningsStates.set(authorKey, state);
  }

  if (
    state.last &&
    Date.now() - state.last.syncedAt < POST_RULE_EARNINGS_REUSE_MS
  ) {
    return Promise.resolve(state.last.map);
  }

  if (state.inFlight) {
    return state.inFlight;
  }

  const current = state;
  const inFlight = syncAuthorV2Earnings(client, payoutAuthor, current)
    .then((map) => {
      current.last = { map, syncedAt: Date.now() };
      return map;
    })
    .finally(() => {
      if (current.inFlight === inFlight) {
        current.inFlight = null;
      }
    });

  current.inFlight = inFlight;
  return inFlight;
};

interface V1RootEarnings {
  /** Author share per lookup key for this thread root, every payout author. */
  map: Map<string, bigint>;
  syncedAt: number;
}

const v1RootEarnings = new Map<string, V1RootEarnings>();
const v1RootReadsInFlight = new Map<string, Promise<void>>();

/**
 * V1 `InteractionPrepaid` keeps `payoutAuthor` in the data, but `rootPostId`
 * is indexed: ask only for the thread roots on screen.
 */
const fetchV1RootEarnings = async (
  client: PublicClient,
  rootPostIds: readonly bigint[]
): Promise<void> => {
  const latest = await blockNumberCache.get(client);
  const logs = await requestLogsInRange(
    client,
    CONTRACTS.socialPaymentPostRuleV1,
    [INTERACTION_PREPAID_TOPIC, null, null, rootPostIds.map(uint256Topic)],
    SOCIAL_PAYMENT_POST_RULE_FIRST_BLOCK,
    latest
  );
  const byRoot = new Map<string, Map<string, bigint>>(
    rootPostIds.map((rootPostId) => [rootPostId.toString(), new Map()])
  );

  for (const log of logs) {
    const row = decodeInteractionPrepaidAuthorShare(log);

    if (!row || row.authorShare <= 0n) {
      continue;
    }

    const rootMap = byRoot.get(row.rootPostId.toString());

    if (!rootMap) {
      continue;
    }

    const key = postRuleAuthorEarningsLookupKey(
      row.payoutAuthor,
      row.feedAddress,
      row.rootPostId
    );
    rootMap.set(key, (rootMap.get(key) ?? 0n) + row.authorShare);
  }

  const syncedAt = Date.now();

  for (const [rootKey, map] of byRoot) {
    v1RootEarnings.set(rootKey, { map, syncedAt });
  }
};

const readV1RootEarnings = async (
  client: PublicClient,
  rootPostIds: readonly bigint[]
): Promise<Map<string, bigint>> => {
  const now = Date.now();
  const rootKeys = [...new Set(rootPostIds.map((id) => id.toString()))];
  const waits: Promise<void>[] = [];
  const toFetch: bigint[] = [];

  for (const rootKey of rootKeys) {
    const cached = v1RootEarnings.get(rootKey);

    if (cached && now - cached.syncedAt < POST_RULE_EARNINGS_REUSE_MS) {
      continue;
    }

    const pending = v1RootReadsInFlight.get(rootKey);

    if (pending) {
      waits.push(pending);
      continue;
    }

    toFetch.push(BigInt(rootKey));
  }

  for (
    let offset = 0;
    offset < toFetch.length;
    offset += V1_ROOT_TOPICS_PER_REQUEST
  ) {
    const chunk = toFetch.slice(offset, offset + V1_ROOT_TOPICS_PER_REQUEST);
    const read = fetchV1RootEarnings(client, chunk).finally(() => {
      for (const rootPostId of chunk) {
        const rootKey = rootPostId.toString();

        if (v1RootReadsInFlight.get(rootKey) === read) {
          v1RootReadsInFlight.delete(rootKey);
        }
      }
    });

    for (const rootPostId of chunk) {
      v1RootReadsInFlight.set(rootPostId.toString(), read);
    }

    waits.push(read);
  }

  await Promise.all(waits);

  const merged = new Map<string, bigint>();

  for (const rootKey of rootKeys) {
    for (const [key, wei] of v1RootEarnings.get(rootKey)?.map ?? []) {
      merged.set(key, (merged.get(key) ?? 0n) + wei);
    }
  }

  return merged;
};

/**
 * Post-rule author earnings for one payout author across the given thread
 * roots, keyed by {@link postRuleAuthorEarningsLookupKey}.
 *
 * The previous path read every log of all three contracts from their deploy
 * blocks on each earnings read: ~40k logs (tens of MB) in 51 sequential
 * requests per post or profile view, growing by thousands of logs a day, and
 * about to fail outright once one 25k-block chunk passed the node's 10k-log
 * cap. Topic filters now ask the node for this author's V2 logs and these
 * roots' V1 logs only, shared while in flight and reused for
 * {@link POST_RULE_EARNINGS_REUSE_MS}.
 */
export const readPostRuleAuthorEarningsMap = async (
  client: PublicClient,
  payoutAuthor: Address,
  threadRootPostIds: readonly bigint[]
): Promise<Map<string, bigint>> => {
  const [v2Map, v1Map] = await Promise.all([
    readAuthorV2Earnings(client, payoutAuthor),
    threadRootPostIds.length > 0
      ? readV1RootEarnings(client, threadRootPostIds)
      : Promise.resolve(new Map<string, bigint>())
  ]);

  return mergePostRuleAuthorEarningsMaps(v2Map, v1Map);
};

/** After the viewer pays or is paid, the next read syncs instead of reusing. */
export const markPostRuleAuthorEarningsStale = (): void => {
  for (const state of authorEarningsStates.values()) {
    state.last = null;
  }

  v1RootEarnings.clear();
};

/** Test helper: forget every cached read. */
export const resetPostRuleAuthorEarningsCache = (): void => {
  authorEarningsStates.clear();
  v1RootEarnings.clear();
  v1RootReadsInFlight.clear();
};
