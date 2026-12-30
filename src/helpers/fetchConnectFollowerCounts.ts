import { LENS_API_URL } from "@/data/constants";
import lensFetch from "@/helpers/lensFetch";
import sanitizeGraphFollowCount from "@/helpers/sanitizeGraphFollowCount";

/**
 * Lens rejects a selection with more than 10 top-level aliases, so follower
 * counts are read in batches of that size.
 */
const FOLLOWER_COUNT_BATCH_SIZE = 10;
/**
 * Lens takes a JSON array of operations in one POST (Apollo's BatchHttpLink
 * relies on it with the same cap of 10). Sending ten 10-alias operations per
 * request turned the ~400-account Connect read from 40 requests in seven
 * six-wide waves (~1.3 s) into four requests in one wave; results are
 * identical (measured against the single-operation path).
 */
const FOLLOWER_COUNT_OPERATIONS_PER_REQUEST = 10;
const FOLLOWER_COUNT_REQUEST_CONCURRENCY = 4;
const ADDRESS_PATTERN = /^0x[a-fA-F0-9]{40}$/;

interface FollowerCountEnvelope {
  data?: Record<string, { graphFollowStats?: { followers?: unknown } } | null>;
}

const uniqueAddresses = (addresses: readonly string[]): string[] => {
  const seen = new Set<string>();
  const unique: string[] = [];

  for (const address of addresses) {
    if (!ADDRESS_PATTERN.test(address)) {
      continue;
    }

    const key = address.toLowerCase();

    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    unique.push(address);
  }

  return unique;
};

const readBatchCounts = (
  addresses: readonly string[],
  payload: FollowerCountEnvelope
): Map<string, number> => {
  const counts = new Map<string, number>();
  const data = payload.data;

  if (!data) {
    return counts;
  }

  for (let index = 0; index < addresses.length; index += 1) {
    const address = addresses[index];

    if (!address) {
      continue;
    }

    counts.set(
      address.toLowerCase(),
      sanitizeGraphFollowCount(data[`c${index}`]?.graphFollowStats?.followers)
    );
  }

  return counts;
};

const buildFollowerCountOperation = (
  addresses: readonly string[]
): { query: string } => {
  const selection = addresses
    .map(
      (address, index) =>
        `c${index}: accountStats(request: { account: "${address}" }) { graphFollowStats { followers } }`
    )
    .join("\n");

  return { query: `query ConnectFollowerCounts { ${selection} }` };
};

const fetchFollowerCountBatch = async (
  addresses: readonly string[]
): Promise<Map<string, number>> => {
  try {
    const response = await lensFetch(LENS_API_URL, {
      body: JSON.stringify(buildFollowerCountOperation(addresses)),
      headers: { "content-type": "application/json" },
      method: "POST"
    });

    if (!response.ok) {
      return new Map();
    }

    const payload = (await response.json()) as FollowerCountEnvelope;

    return readBatchCounts(addresses, payload);
  } catch {
    return new Map();
  }
};

/**
 * Several alias batches in one POST. A response that is not an array of the
 * same length (array batching refused) falls back to one request per batch,
 * so a server-side change can cost time but never counts.
 */
const fetchFollowerCountBatchGroup = async (
  batches: readonly string[][]
): Promise<Map<string, number>[]> => {
  if (batches.length === 1) {
    const [only] = batches;
    return [only ? await fetchFollowerCountBatch(only) : new Map()];
  }

  try {
    const response = await lensFetch(LENS_API_URL, {
      body: JSON.stringify(batches.map(buildFollowerCountOperation)),
      headers: { "content-type": "application/json" },
      method: "POST"
    });

    if (response.ok) {
      const payload = (await response.json()) as unknown;

      if (Array.isArray(payload) && payload.length === batches.length) {
        return batches.map((batch, index) =>
          readBatchCounts(
            batch,
            (payload[index] ?? {}) as FollowerCountEnvelope
          )
        );
      }
    }
  } catch {
    // Fall through to one request per batch.
  }

  return Promise.all(batches.map((batch) => fetchFollowerCountBatch(batch)));
};

/**
 * Global-graph follower counts for Connect ranking. A failed batch contributes
 * nothing, and the caller treats a missing address as zero followers.
 */
export const fetchConnectFollowerCounts = async (
  addresses: readonly string[]
): Promise<Map<string, number>> => {
  const unique = uniqueAddresses(addresses);
  const counts = new Map<string, number>();

  if (unique.length === 0) {
    return counts;
  }

  const batches: string[][] = [];

  for (
    let offset = 0;
    offset < unique.length;
    offset += FOLLOWER_COUNT_BATCH_SIZE
  ) {
    batches.push(unique.slice(offset, offset + FOLLOWER_COUNT_BATCH_SIZE));
  }

  const groups: string[][][] = [];

  for (
    let offset = 0;
    offset < batches.length;
    offset += FOLLOWER_COUNT_OPERATIONS_PER_REQUEST
  ) {
    groups.push(
      batches.slice(offset, offset + FOLLOWER_COUNT_OPERATIONS_PER_REQUEST)
    );
  }

  let nextGroup = 0;
  const workerCount = Math.min(
    FOLLOWER_COUNT_REQUEST_CONCURRENCY,
    groups.length
  );

  await Promise.all(
    Array.from({ length: workerCount }, async () => {
      while (nextGroup < groups.length) {
        const group = groups[nextGroup];
        nextGroup += 1;

        if (!group) {
          return;
        }

        for (const groupCounts of await fetchFollowerCountBatchGroup(group)) {
          for (const [address, count] of groupCounts) {
            counts.set(address, count);
          }
        }
      }
    })
  );

  return counts;
};
