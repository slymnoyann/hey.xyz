import type { Hex, Log, PublicClient } from "viem";
import { pad, toHex } from "viem";
import { CONTRACTS } from "@/data/contracts";
import { SOCIAL_PAYMENT_MODULE_FIRST_BLOCK } from "@/helpers/socialPaymentSettlementWeiMap";

/** Lens Action Hub `PostActionExecuted` (module + executor + postId indexed). */
export const ACTION_HUB_POST_ACTION_EXECUTED_TOPIC0 =
  "0xe5d7d22fefcecc68012f9ab5063950d197aaa750ffc232d29cd108bdb91ed2f5" as const;

const LOG_CHUNK_SIZE = 25_000n;

const hubExecutedKey = (feed: string, postId: bigint) =>
  `${feed.toLowerCase()}:${postId.toString()}`;

const feedAddressFromHubEventData = (data: Hex | undefined): string | null => {
  if (data === undefined || data.length < 66) {
    return null;
  }
  return `0x${data.slice(26, 66)}`.toLowerCase();
};

const topic0Matches = (topics: readonly Hex[] | undefined): boolean => {
  const first = topics?.[0]?.toLowerCase();
  return first === ACTION_HUB_POST_ACTION_EXECUTED_TOPIC0.toLowerCase();
};

const moduleTopicMatches = (topics: readonly Hex[] | undefined): boolean => {
  const moduleTopic = topics?.[1]?.toLowerCase();
  return (
    moduleTopic ===
    pad(CONTRACTS.socialPaymentAction, { size: 32 }).toLowerCase()
  );
};

/** Social Payment `executePostAction` receipts keyed by feed + executing publication id. */
export const fetchSocialPaymentHubExecutedPostIdsFromBlock = async (
  client: PublicClient,
  fromBlock?: bigint,
  latestBlock?: bigint
): Promise<Set<string>> => {
  const executed = new Set<string>();
  const latest = latestBlock ?? (await client.getBlockNumber());
  let from = fromBlock ?? SOCIAL_PAYMENT_MODULE_FIRST_BLOCK;
  if (from < SOCIAL_PAYMENT_MODULE_FIRST_BLOCK) {
    from = SOCIAL_PAYMENT_MODULE_FIRST_BLOCK;
  }
  const moduleTopic = pad(CONTRACTS.socialPaymentAction, { size: 32 });

  while (from <= latest) {
    const to = from + LOG_CHUNK_SIZE > latest ? latest : from + LOG_CHUNK_SIZE;
    const raw = await client.request({
      method: "eth_getLogs",
      params: [
        {
          address: CONTRACTS.actionHub,
          fromBlock: toHex(from),
          toBlock: toHex(to),
          topics: [ACTION_HUB_POST_ACTION_EXECUTED_TOPIC0, moduleTopic]
        }
      ]
    });
    const logs = raw as Log[];
    for (const log of logs) {
      if (!topic0Matches(log.topics) || !moduleTopicMatches(log.topics)) {
        continue;
      }

      const postIdTopic = log.topics[3];
      if (postIdTopic === undefined) {
        continue;
      }

      const feed = feedAddressFromHubEventData(log.data);
      if (!feed) {
        continue;
      }

      try {
        executed.add(hubExecutedKey(feed, BigInt(postIdTopic)));
      } catch {}
    }
    from = to + 1n;
  }

  return executed;
};

export const hubExecutedPostIdSetHasPublication = (
  executed: Set<string>,
  feedAddress: string,
  publicationId: bigint
): boolean => executed.has(hubExecutedKey(feedAddress, publicationId));
