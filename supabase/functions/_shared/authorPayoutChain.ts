import {
  type Address,
  decodeAbiParameters,
  decodeEventLog,
  getAddress,
  type Hex,
  isAddressEqual,
  type Log,
  parseAbiItem,
  toHex,
  zeroAddress
} from "npm:viem@2.21.54";
import {
  DEFAULT_LENS_RPC_URL,
  LENS_CHAIN_ID,
  SOCIAL_PAYMENT_ACTION,
  SOCIAL_PAYMENT_POST_RULE,
  SOCIAL_PAYMENT_POST_RULE_V1,
  SOCIAL_PAYMENT_POST_RULE_V2_PREVIOUS
} from "./heyLensConstants.ts";

export const SOCIAL_PAYMENT_MODULE_FIRST_BLOCK = 5_841_012n;
export const SOCIAL_PAYMENT_POST_RULE_V2_PREVIOUS_FIRST_BLOCK = 6_222_639n;
export const SOCIAL_PAYMENT_POST_RULE_V2_FIRST_BLOCK = 6_222_966n;
export const BLOCK_CHUNK_SIZE = 1_500n;
export const MAX_INDEXED_BLOCKS_PER_RUN = 1_500n;

/** `SocialPaymentPostRuleV2.ACTION_POST`. */
export const SOCIAL_PAYMENT_ACTION_POST = 0;

export const PAYMENT_PROCESSED_TOPIC0 =
  "0x7a81a128485542614b1609b6fae9e126d4c023251ef32491b8a3f8e8a45040c3" as const;

const PAYMENT_PROCESSED_DATA_ABI = [
  { name: "authorShare", type: "uint256" },
  { name: "treasuryShare", type: "uint256" },
  { name: "feed", type: "address" },
  { name: "postId", type: "uint256" }
] as const;

export const PAYMENT_PROCESSED_EVENT = parseAbiItem(
  "event PaymentProcessed(uint8 indexed actionType, address indexed payer, address indexed author, uint256 authorShare, uint256 treasuryShare, address feed, uint256 postId)"
);

export const INTERACTION_PREPAID_EVENT = parseAbiItem(
  "event InteractionPrepaid(address indexed feed, bytes32 indexed configSalt, uint256 indexed rootPostId, address payer, uint8 actionType, address payoutAuthor, uint256 authorShare, uint256 treasuryShare, uint256 prepaidUntil)"
);

export const SHARES_DISTRIBUTED_EVENT = parseAbiItem(
  "event SharesDistributed(address indexed feed, address indexed payoutAuthor, address indexed groupOwner, uint256 entityId, uint8 actionType, uint256 authorShare, uint256 groupOwnerShare, uint256 treasuryShare)"
);

export const SHARES_DISTRIBUTED_TOPIC0 =
  "0xe11e913c2cd9ba42f5299fbfc5a29d9c3cf043fd42852dd8fbfeb50195ae66d5" as const;

/**
 * V2 post-rule prepay receipt emitted in the same transaction as
 * `SharesDistributed`. Its `account` is the paying Lens account, which for
 * `ACTION_POST` is the account that authored the root post.
 */
export const INTERACTION_PREPAID_V2_EVENT = parseAbiItem(
  "event InteractionPrepaid(address indexed feed, bytes32 indexed configSalt, uint256 indexed entityId, address executor, address account, uint8 actionType, address payoutAuthor, address groupOwner, uint256 authorShare, uint256 groupOwnerShare, uint256 treasuryShare, uint256 prepaidUntil)"
);

export const INTERACTION_PREPAID_V2_TOPIC0 =
  "0xc6617b2bcb344b9fcfc9848171a4d87cd144754e0f623d789a55dae1ebc93db6" as const;

/** Fallback cursor for the root-post HP backfill (V2 post rule deploy block). */
export const SOCIAL_PAYMENT_POST_HP_FIRST_BLOCK =
  SOCIAL_PAYMENT_POST_RULE_V2_FIRST_BLOCK;

export const lensAuthorPayoutChain = {
  id: LENS_CHAIN_ID,
  name: "Lens",
  nativeCurrency: { decimals: 18, name: "GHO", symbol: "GHO" },
  rpcUrls: {
    default: { http: [DEFAULT_LENS_RPC_URL] }
  }
} as const;

export type AuthorPayoutRole = "author" | "group_owner";

export interface AuthorPayoutEventRow {
  chain_id?: number;
  action_type: number;
  author_wei: string;
  block_number: number;
  block_timestamp: string;
  feed_address: string;
  gross_wei: string;
  log_index: number;
  payer_address: string;
  payout_author_address: string;
  payout_role: AuthorPayoutRole;
  post_id: string;
  root_post_id: string | null;
  source: "action_hub" | "post_rule";
  treasury_wei: string;
  tx_hash: string;
}

type AuthorPayoutParsedRow = Omit<
  AuthorPayoutEventRow,
  "block_number" | "block_timestamp" | "log_index" | "tx_hash"
>;

export const normalizeAddress = (value: string): string =>
  getAddress(value).toLowerCase();

const topicToUint8 = (topic?: string | null): number | null => {
  if (!topic || topic.length !== 66) {
    return null;
  }

  try {
    return Number(BigInt(topic));
  } catch {
    return null;
  }
};

const topicToAddress = (topic?: string | null): Address | null => {
  if (!topic || topic.length !== 66) {
    return null;
  }

  try {
    return getAddress(`0x${topic.slice(26)}`);
  } catch {
    return null;
  }
};

export const parsePaymentProcessedLog = (
  log: Log
): AuthorPayoutParsedRow | null => {
  const actionType = topicToUint8(log.topics?.[1]);
  const payer = topicToAddress(log.topics?.[2]);
  const author = topicToAddress(log.topics?.[3]);

  if (actionType === null || !payer || !author) {
    return null;
  }

  const hex = log.data;
  if (hex === undefined || hex.length !== 2 + 32 * 4 * 2) {
    return null;
  }

  let authorShare: bigint;
  let treasuryShare: bigint;
  let feed: Address;
  let postId: bigint;

  try {
    [authorShare, treasuryShare, feed, postId] = decodeAbiParameters(
      PAYMENT_PROCESSED_DATA_ABI,
      hex as Hex
    );
  } catch {
    return null;
  }

  const authorWei = authorShare;
  const grossWei = authorShare + treasuryShare;

  if (grossWei <= 0n) {
    return null;
  }

  return {
    action_type: actionType,
    author_wei: authorWei.toString(),
    feed_address: normalizeAddress(feed),
    gross_wei: (authorShare + treasuryShare).toString(),
    payer_address: normalizeAddress(payer),
    payout_author_address: normalizeAddress(author),
    payout_role: "author",
    post_id: postId.toString(),
    root_post_id: null,
    source: "action_hub",
    treasury_wei: treasuryShare.toString()
  };
};

export const parseInteractionPrepaidLog = (
  log: Log
): AuthorPayoutParsedRow | null => {
  try {
    const decoded = decodeEventLog({
      abi: [INTERACTION_PREPAID_EVENT],
      data: log.data,
      eventName: "InteractionPrepaid",
      topics: log.topics
    });

    const authorShare = decoded.args.authorShare as bigint;
    const treasuryShare = decoded.args.treasuryShare as bigint;
    const payoutAuthor = decoded.args.payoutAuthor as Address;
    const payer = decoded.args.payer as Address;
    const feed = decoded.args.feed as Address;
    const rootPostId = decoded.args.rootPostId as bigint;
    const actionType = Number(decoded.args.actionType);
    const grossWei = authorShare + treasuryShare;

    if (grossWei <= 0n) {
      return null;
    }

    return {
      action_type: actionType,
      author_wei: authorShare.toString(),
      feed_address: normalizeAddress(feed),
      gross_wei: (authorShare + treasuryShare).toString(),
      payer_address: normalizeAddress(payer),
      payout_author_address: normalizeAddress(payoutAuthor),
      payout_role: "author",
      post_id: rootPostId.toString(),
      root_post_id: rootPostId.toString(),
      source: "post_rule",
      treasury_wei: treasuryShare.toString()
    };
  } catch {
    return null;
  }
};

export const parseSharesDistributedPayoutRows = (
  log: Log
): AuthorPayoutParsedRow[] => {
  try {
    const decoded = decodeEventLog({
      abi: [SHARES_DISTRIBUTED_EVENT],
      data: log.data,
      eventName: "SharesDistributed",
      topics: log.topics
    });

    const authorShare = decoded.args.authorShare as bigint;
    const treasuryShare = decoded.args.treasuryShare as bigint;
    const groupOwnerShare = decoded.args.groupOwnerShare as bigint;
    const payoutAuthor = decoded.args.payoutAuthor as Address;
    const groupOwner = decoded.args.groupOwner as Address;
    const feed = decoded.args.feed as Address;
    const entityId = decoded.args.entityId as bigint;
    const actionType = Number(decoded.args.actionType);
    const grossWei = authorShare + groupOwnerShare + treasuryShare;

    if (grossWei <= 0n) {
      return [];
    }

    const rows: AuthorPayoutParsedRow[] = [];
    const feedAddress = normalizeAddress(feed);
    const postId = entityId.toString();
    const hasAuthorShare =
      authorShare > 0n && !isAddressEqual(payoutAuthor, zeroAddress);
    const hasGroupOwnerShare =
      groupOwnerShare > 0n && !isAddressEqual(groupOwner, zeroAddress);

    if (hasAuthorShare) {
      rows.push({
        action_type: actionType,
        author_wei: authorShare.toString(),
        feed_address: feedAddress,
        gross_wei: (authorShare + treasuryShare).toString(),
        payer_address: normalizeAddress(payoutAuthor),
        payout_author_address: normalizeAddress(payoutAuthor),
        payout_role: "author",
        post_id: postId,
        root_post_id: postId,
        source: "post_rule",
        treasury_wei: treasuryShare.toString()
      });
    }

    if (hasGroupOwnerShare) {
      rows.push({
        action_type: actionType,
        author_wei: groupOwnerShare.toString(),
        feed_address: feedAddress,
        gross_wei: (
          groupOwnerShare + (hasAuthorShare ? 0n : treasuryShare)
        ).toString(),
        payer_address: normalizeAddress(groupOwner),
        payout_author_address: normalizeAddress(groupOwner),
        payout_role: "group_owner",
        post_id: postId,
        root_post_id: postId,
        source: "post_rule",
        treasury_wei: hasAuthorShare ? "0" : treasuryShare.toString()
      });
    }

    return rows;
  } catch {
    return [];
  }
};

/**
 * Credits the root-post author for a V2 POST prepay.
 *
 * `_quotePayoutSplit(ACTION_POST)` sends the whole post fee to the group owner
 * and protocol treasury, so `authorShare` is always 0 and `_payoutAuthor`
 * returns `address(0)` for posts. `SharesDistributed` therefore never yields an
 * author row for a root post. The same transaction's `InteractionPrepaid`
 * receipt carries the paying `account`, which `_requireAuthorizedAccount`
 * forces to be the Lens account that authored the post.
 */
export const parseV2PostPrepaidHpRow = (
  log: Log
): AuthorPayoutParsedRow | null => {
  try {
    const decoded = decodeEventLog({
      abi: [INTERACTION_PREPAID_V2_EVENT],
      data: log.data,
      eventName: "InteractionPrepaid",
      topics: log.topics
    });

    const actionType = Number(decoded.args.actionType);

    if (actionType !== SOCIAL_PAYMENT_ACTION_POST) {
      return null;
    }

    const account = decoded.args.account as Address;

    if (isAddressEqual(account, zeroAddress)) {
      return null;
    }

    const authorShare = decoded.args.authorShare as bigint;
    const groupOwnerShare = decoded.args.groupOwnerShare as bigint;
    const treasuryShare = decoded.args.treasuryShare as bigint;
    const feed = decoded.args.feed as Address;
    const entityId = decoded.args.entityId as bigint;
    const accountAddress = normalizeAddress(account);

    return {
      action_type: actionType,
      author_wei: authorShare.toString(),
      feed_address: normalizeAddress(feed),
      gross_wei: (authorShare + groupOwnerShare + treasuryShare).toString(),
      payer_address: accountAddress,
      payout_author_address: accountAddress,
      payout_role: "author",
      post_id: entityId.toString(),
      root_post_id: entityId.toString(),
      source: "post_rule",
      treasury_wei: treasuryShare.toString()
    };
  } catch {
    return null;
  }
};

export const fetchLogsChunked = async (
  client: {
    request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  },
  options: {
    address: Address;
    fromBlock: bigint;
    toBlock: bigint;
    topics: Hex[] | Hex[][];
  }
): Promise<Log[]> => {
  const collected: Log[] = [];
  let from = options.fromBlock;

  while (from <= options.toBlock) {
    const to =
      from + BLOCK_CHUNK_SIZE > options.toBlock
        ? options.toBlock
        : from + BLOCK_CHUNK_SIZE;

    const raw = await client.request({
      method: "eth_getLogs",
      params: [
        {
          address: options.address,
          fromBlock: toHex(from),
          toBlock: toHex(to),
          topics: options.topics
        }
      ]
    });

    collected.push(...(raw as Log[]));
    from = to + 1n;
  }

  return collected;
};

export const SOCIAL_PAYMENT_ACTION_ADDRESS = SOCIAL_PAYMENT_ACTION as Address;

export const SOCIAL_PAYMENT_POST_RULE_V1_ADDRESS =
  SOCIAL_PAYMENT_POST_RULE_V1 as Address;

export const SOCIAL_PAYMENT_POST_RULE_V2_ADDRESS =
  SOCIAL_PAYMENT_POST_RULE as Address;

export const SOCIAL_PAYMENT_POST_RULE_V2_PREVIOUS_ADDRESS =
  SOCIAL_PAYMENT_POST_RULE_V2_PREVIOUS as Address;

export const SOCIAL_PAYMENT_POST_RULE_ADDRESS =
  SOCIAL_PAYMENT_POST_RULE_V1_ADDRESS;
