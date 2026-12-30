import {
  type Address,
  encodeAbiParameters,
  encodeEventTopics,
  type Hex,
  type PublicClient,
  parseAbiItem,
  toHex
} from "viem";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CONTRACTS } from "@/data/contracts";
import { blockNumberCache } from "@/helpers/blockNumberCache";
import {
  markPostRuleAuthorEarningsStale,
  postRuleAuthorEarningsLookupKey,
  readPostRuleAuthorEarningsMap,
  resetPostRuleAuthorEarningsCache,
  SOCIAL_PAYMENT_POST_RULE_V2_FIRST_BLOCK
} from "@/helpers/socialPaymentPostRuleLogSync";

const SHARES_DISTRIBUTED_EVENT = parseAbiItem(
  "event SharesDistributed(address indexed feed, address indexed payoutAuthor, address indexed groupOwner, uint256 entityId, uint8 actionType, uint256 authorShare, uint256 groupOwnerShare, uint256 treasuryShare)"
);

const INTERACTION_PREPAID_EVENT = parseAbiItem(
  "event InteractionPrepaid(address indexed feed, bytes32 indexed configSalt, uint256 indexed rootPostId, address payer, uint8 actionType, address payoutAuthor, uint256 authorShare, uint256 treasuryShare, uint256 prepaidUntil)"
);

const FEED = "0x1111111111111111111111111111111111111111" as Address;
const AUTHOR = "0x2222222222222222222222222222222222222222" as Address;
const OTHER_AUTHOR = "0x4444444444444444444444444444444444444444" as Address;
const GROUP_OWNER = "0x3333333333333333333333333333333333333333" as Address;
const PAYER = "0x5555555555555555555555555555555555555555" as Address;
const SALT = `0x${"ab".repeat(32)}` as Hex;

interface FakeLog {
  address: Address;
  blockNumber: Hex;
  data: Hex;
  topics: Hex[];
}

const sharesLog = (
  blockNumber: bigint,
  rootPostId: bigint,
  share: bigint,
  payoutAuthor: Address = AUTHOR
): FakeLog => ({
  address: CONTRACTS.socialPaymentPostRule,
  blockNumber: toHex(blockNumber),
  data: encodeAbiParameters(
    [
      { type: "uint256" },
      { type: "uint8" },
      { type: "uint256" },
      { type: "uint256" },
      { type: "uint256" }
    ],
    [rootPostId, 1, share, 0n, 0n]
  ),
  topics: encodeEventTopics({
    abi: [SHARES_DISTRIBUTED_EVENT],
    args: { feed: FEED, groupOwner: GROUP_OWNER, payoutAuthor },
    eventName: "SharesDistributed"
  }) as Hex[]
});

const prepaidLog = (
  blockNumber: bigint,
  rootPostId: bigint,
  share: bigint
): FakeLog => ({
  address: CONTRACTS.socialPaymentPostRuleV1,
  blockNumber: toHex(blockNumber),
  data: encodeAbiParameters(
    [
      { type: "address" },
      { type: "uint8" },
      { type: "address" },
      { type: "uint256" },
      { type: "uint256" },
      { type: "uint256" }
    ],
    [PAYER, 1, AUTHOR, share, 0n, 0n]
  ),
  topics: encodeEventTopics({
    abi: [INTERACTION_PREPAID_EVENT],
    args: { configSalt: SALT, feed: FEED, rootPostId },
    eventName: "InteractionPrepaid"
  }) as Hex[]
});

interface LogFilter {
  address: string;
  fromBlock: Hex;
  toBlock: Hex;
  topics: (Hex | Hex[] | null)[];
}

const matchesTopics = (log: FakeLog, topics: LogFilter["topics"]): boolean =>
  topics.every((expected, index) => {
    if (expected === null) {
      return true;
    }

    const actual = log.topics[index]?.toLowerCase();
    const options = Array.isArray(expected) ? expected : [expected];
    return options.some((option) => option.toLowerCase() === actual);
  });

const createClient = (
  latest: { value: bigint },
  logs: FakeLog[],
  options: { resultCap?: number } = {}
) => {
  const filters: LogFilter[] = [];
  const request = vi.fn(async ({ params }: { params: [LogFilter] }) => {
    const [filter] = params;
    filters.push(filter);
    const from = BigInt(filter.fromBlock);
    const to = BigInt(filter.toBlock);
    const matched = logs.filter((log) => {
      const block = BigInt(log.blockNumber);
      return (
        log.address.toLowerCase() === filter.address.toLowerCase() &&
        block >= from &&
        block <= to &&
        matchesTopics(log, filter.topics)
      );
    });

    if (options.resultCap !== undefined && matched.length > options.resultCap) {
      throw Object.assign(new Error("RPC Request failed."), {
        details: `Query returned more than ${options.resultCap} results.`
      });
    }

    return matched;
  });
  const client = {
    getBlockNumber: vi.fn(async () => latest.value),
    request
  } as unknown as PublicClient;

  return { client, filters, request };
};

const keyFor = (rootPostId: bigint, author: Address = AUTHOR) =>
  postRuleAuthorEarningsLookupKey(author, FEED, rootPostId);

const START = SOCIAL_PAYMENT_POST_RULE_V2_FIRST_BLOCK;

beforeEach(() => {
  resetPostRuleAuthorEarningsCache();
  blockNumberCache.reset();
});

describe("readPostRuleAuthorEarningsMap", () => {
  it("asks the node for this author's V2 logs only", async () => {
    const latest = { value: START + 1000n };
    const { client, filters } = createClient(latest, [
      sharesLog(START + 10n, 7n, 5n),
      sharesLog(START + 20n, 7n, 9n, OTHER_AUTHOR)
    ]);

    const map = await readPostRuleAuthorEarningsMap(client, AUTHOR, []);

    expect(map.get(keyFor(7n))).toBe(5n);
    expect(map.has(keyFor(7n, OTHER_AUTHOR))).toBe(false);
    const v2Filter = filters.find(
      (filter) => filter.address === CONTRACTS.socialPaymentPostRule
    );
    expect(v2Filter?.topics[2]).toBe(
      `0x${AUTHOR.slice(2).toLowerCase().padStart(64, "0")}`
    );
    // Whole range in one request, not one per 25k blocks.
    expect(
      filters.filter(
        (filter) => filter.address === CONTRACTS.socialPaymentPostRule
      )
    ).toHaveLength(1);
  });

  it("shares one read between concurrent and recent calls", async () => {
    const latest = { value: START + 1000n };
    const { client, request } = createClient(latest, [
      sharesLog(START + 10n, 7n, 5n)
    ]);

    const [first, second] = await Promise.all([
      readPostRuleAuthorEarningsMap(client, AUTHOR, [7n]),
      readPostRuleAuthorEarningsMap(client, AUTHOR, [7n])
    ]);
    const callsAfterRead = request.mock.calls.length;
    const third = await readPostRuleAuthorEarningsMap(client, AUTHOR, [7n]);

    expect(first.get(keyFor(7n))).toBe(5n);
    expect(second.get(keyFor(7n))).toBe(5n);
    expect(third.get(keyFor(7n))).toBe(5n);
    expect(request.mock.calls.length).toBe(callsAfterRead);
  });

  it("resumes from the kept snapshot without counting a log twice", async () => {
    const latest = { value: START + 1000n };
    const logs = [
      sharesLog(START + 10n, 7n, 5n),
      // Inside the confirmation tail on the first sync: read again next time.
      sharesLog(START + 950n, 7n, 3n)
    ];
    const { client, filters } = createClient(latest, logs);

    const first = await readPostRuleAuthorEarningsMap(client, AUTHOR, []);
    expect(first.get(keyFor(7n))).toBe(8n);

    markPostRuleAuthorEarningsStale();
    blockNumberCache.reset();
    latest.value = START + 5000n;
    logs.push(sharesLog(START + 4000n, 9n, 11n));
    filters.length = 0;

    const second = await readPostRuleAuthorEarningsMap(client, AUTHOR, []);

    expect(second.get(keyFor(7n))).toBe(8n);
    expect(second.get(keyFor(9n))).toBe(11n);
    const v2Filter = filters.find(
      (filter) => filter.address === CONTRACTS.socialPaymentPostRule
    );
    expect(BigInt(v2Filter?.fromBlock ?? "0x0")).toBe(
      START + 1000n - 200n + 1n
    );
    expect(BigInt(v2Filter?.toBlock ?? "0x0")).toBe(START + 5000n);
  });

  it("reads V1 earnings by thread root", async () => {
    const latest = { value: START + 1000n };
    const { client, filters } = createClient(latest, [
      prepaidLog(START - 500n, 21n, 4n),
      prepaidLog(START - 400n, 21n, 6n),
      prepaidLog(START - 300n, 22n, 100n)
    ]);

    const map = await readPostRuleAuthorEarningsMap(client, AUTHOR, [21n]);

    expect(map.get(keyFor(21n))).toBe(10n);
    expect(map.has(keyFor(22n))).toBe(false);
    const v1Filter = filters.find(
      (filter) => filter.address === CONTRACTS.socialPaymentPostRuleV1
    );
    expect(v1Filter?.topics[3]).toEqual([
      `0x${21n.toString(16).padStart(64, "0")}`
    ]);
  });

  it("splits a range the node refuses for too many results", async () => {
    const latest = { value: START + 1000n };
    const logs = Array.from({ length: 6 }, (_, index) =>
      sharesLog(START + BigInt(index * 150), 7n, 1n)
    );
    const { client } = createClient(latest, logs, { resultCap: 2 });

    const map = await readPostRuleAuthorEarningsMap(client, AUTHOR, []);

    expect(map.get(keyFor(7n))).toBe(6n);
  });
});
