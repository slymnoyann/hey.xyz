import type { Hex, Log, PublicClient } from "viem";
import { decodeAbiParameters, toHex } from "viem";
import { CONTRACTS } from "@/data/contracts";

const SOCIAL_PAYMENT_SETTLEMENT_EVENT_TOPIC0 =
  "0x7a81a128485542614b1609b6fae9e126d4c023251ef32491b8a3f8e8a45040c3" as const;

const SETTLEMENT_DATA_ABI = [
  { name: "authorWei", type: "uint256" },
  { name: "treasuryWei", type: "uint256" },
  { name: "feed", type: "address" },
  { name: "postId", type: "uint256" }
] as const;

/** Non-indexed `authorWei,treasuryWei,feed,postId`: `0x` + 256 hex chars (4 words). */
const PAYMENT_PROCESSED_LOG_DATA_HEX_LENGTH = 2 + 32 * 4 * 2;

export const SOCIAL_PAYMENT_MODULE_FIRST_BLOCK = 5_841_012n;

const LOG_CHUNK_SIZE = 25_000n;

const settlementRowKey = (feed: string, postId: bigint) =>
  `${feed.toLowerCase()}:${postId.toString()}`;

const topic0Matches = (topics: readonly Hex[] | undefined): boolean => {
  const first = topics?.[0]?.toLowerCase();
  return first === SOCIAL_PAYMENT_SETTLEMENT_EVENT_TOPIC0.toLowerCase();
};

/** True when PaymentProcessed was logged for this exact feed + publication id. */
export const settlementMapHasPaymentForPublication = (
  map: Map<string, { authorWei: bigint; treasuryWei: bigint }>,
  feedAddress: string,
  publicationId: bigint
): boolean => {
  const row = map.get(settlementRowKey(feedAddress, publicationId));
  if (!row) {
    return false;
  }
  return row.authorWei > 0n || row.treasuryWei > 0n;
};

export const fetchSocialPaymentSettlementWeiMapFromBlock = async (
  client: PublicClient,
  fromBlock?: bigint,
  latestBlock?: bigint
): Promise<Map<string, { authorWei: bigint; treasuryWei: bigint }>> => {
  const map = new Map<string, { authorWei: bigint; treasuryWei: bigint }>();
  const latest = latestBlock ?? (await client.getBlockNumber());
  let from = fromBlock ?? SOCIAL_PAYMENT_MODULE_FIRST_BLOCK;
  if (from < SOCIAL_PAYMENT_MODULE_FIRST_BLOCK) {
    from = SOCIAL_PAYMENT_MODULE_FIRST_BLOCK;
  }
  while (from <= latest) {
    const to = from + LOG_CHUNK_SIZE > latest ? latest : from + LOG_CHUNK_SIZE;
    const raw = await client.request({
      method: "eth_getLogs",
      params: [
        {
          address: CONTRACTS.socialPaymentAction,
          fromBlock: toHex(from),
          toBlock: toHex(to),
          topics: [SOCIAL_PAYMENT_SETTLEMENT_EVENT_TOPIC0]
        }
      ]
    });
    const logs = raw as Log[];
    for (const log of logs) {
      if (!topic0Matches(log.topics)) {
        continue;
      }

      const hex = log.data;
      if (
        hex === undefined ||
        hex.length !== PAYMENT_PROCESSED_LOG_DATA_HEX_LENGTH
      ) {
        continue;
      }

      let authorWei: bigint;
      let treasuryWei: bigint;
      let feed: string;
      let postId: bigint;
      try {
        [authorWei, treasuryWei, feed, postId] = decodeAbiParameters(
          SETTLEMENT_DATA_ABI,
          hex as Hex
        );
      } catch {
        continue;
      }

      const key = settlementRowKey(String(feed), postId);
      const prev = map.get(key);
      map.set(key, {
        authorWei: (prev?.authorWei ?? 0n) + authorWei,
        treasuryWei: (prev?.treasuryWei ?? 0n) + treasuryWei
      });
    }
    from = to + 1n;
  }
  return map;
};
