import { BLOCK_EXPLORER_API_URL } from "@/data/constants";
import { resolveIncomingPayment } from "@/helpers/walletActivity/resolveIncomingPayment";
import type {
  ExplorerInternalTransaction,
  WalletEarningItem,
  WalletEarningsBlockWindow,
  WalletEarningsCursor,
  WalletEarningsPage
} from "@/helpers/walletActivity/types";

/**
 * Blockscout is paged by block window, not by offset: each request covers one
 * week of blocks, and the next page continues below the previous start block.
 * A whole history in one question takes it most of a minute.
 */
const WALLET_EARNINGS_WINDOW_SECONDS = 7 * 24 * 60 * 60;
const WALLET_EARNINGS_PAGE_LIMIT = 1000;
/** The explorer answers no further than its first ten thousand rows. */
const WALLET_EARNINGS_MAX_PAGES = 10;

interface ExplorerEnvelope<T> {
  result?: T;
  status?: string;
}

const fetchExplorer = async <T>(
  params: Record<string, string>,
  signal?: AbortSignal
): Promise<ExplorerEnvelope<T>> => {
  const query = new URLSearchParams(params);
  const response = await fetch(`${BLOCK_EXPLORER_API_URL}?${query}`, {
    signal
  });

  if (!response.ok) {
    throw new Error(`Wallet earnings request failed (${response.status})`);
  }

  return (await response.json()) as ExplorerEnvelope<T>;
};

const fetchBlockNumberByTimestamp = async (
  timestamp: number,
  signal?: AbortSignal
): Promise<number | null> => {
  const data = await fetchExplorer<{ blockNumber?: string }>(
    {
      action: "getblocknobytime",
      closest: "before",
      module: "block",
      timestamp: String(timestamp)
    },
    signal
  );

  const blockNumber = Number(data.result?.blockNumber);

  return Number.isFinite(blockNumber) && blockNumber > 0 ? blockNumber : null;
};

const fetchInternalTransfersPage = async (
  window: WalletEarningsBlockWindow,
  address: string,
  page: number,
  signal?: AbortSignal
): Promise<ExplorerInternalTransaction[]> => {
  const data = await fetchExplorer<ExplorerInternalTransaction[]>(
    {
      action: "txlistinternal",
      address,
      endblock: String(window.endBlock),
      module: "account",
      offset: String(WALLET_EARNINGS_PAGE_LIMIT),
      page: String(page),
      sort: "desc",
      startblock: String(window.startBlock)
    },
    signal
  );

  // `status: "0"` with "No transactions found" is a valid empty window.
  if (data.status !== "1" || !Array.isArray(data.result)) {
    return [];
  }

  return data.result;
};

/**
 * Everything of the week. A busy account has more than a thousand rows in it
 * (each payment is listed twice, and what it paid out itself is there too), and
 * with the first page alone its earliest days were missing: the next window
 * starts below this one and never came back for them.
 */
const fetchInternalTransfers = async (
  window: WalletEarningsBlockWindow,
  address: string,
  signal?: AbortSignal
): Promise<ExplorerInternalTransaction[]> => {
  const rows: ExplorerInternalTransaction[] = [];

  for (let page = 1; page <= WALLET_EARNINGS_MAX_PAGES; page++) {
    const next = await fetchInternalTransfersPage(
      window,
      address,
      page,
      signal
    );
    rows.push(...next);

    if (next.length < WALLET_EARNINGS_PAGE_LIMIT) {
      break;
    }
  }

  return rows;
};

const resolveWindow = async (
  cursor: WalletEarningsCursor | null,
  signal?: AbortSignal
): Promise<WalletEarningsBlockWindow | null> => {
  if (!cursor) {
    const now = Math.floor(Date.now() / 1000);
    const startBlockTimestamp = now - WALLET_EARNINGS_WINDOW_SECONDS;
    const [endBlock, startBlock] = await Promise.all([
      fetchBlockNumberByTimestamp(now, signal),
      fetchBlockNumberByTimestamp(startBlockTimestamp, signal)
    ]);

    if (endBlock === null || startBlock === null) {
      throw new Error("Could not resolve the current Lens chain block");
    }

    return {
      endBlock,
      spanSeconds: WALLET_EARNINGS_WINDOW_SECONDS,
      startBlock,
      startBlockTimestamp
    };
  }

  const endBlock = cursor.startBlock - 1;

  if (endBlock <= 0) {
    return null;
  }

  // Through a time without payments in ever larger steps: half a year of them
  // is five questions instead of twenty-six.
  const spanSeconds = cursor.isEmpty
    ? cursor.spanSeconds * 2
    : WALLET_EARNINGS_WINDOW_SECONDS;
  const startBlockTimestamp = cursor.startBlockTimestamp - spanSeconds;
  const startBlock = await fetchBlockNumberByTimestamp(
    startBlockTimestamp,
    signal
  );

  return {
    endBlock,
    spanSeconds,
    startBlock: startBlock ?? 0,
    startBlockTimestamp
  };
};

const internalFrameKey = (tx: ExplorerInternalTransaction): string =>
  `${tx.transactionHash ?? ""}:${tx.from ?? ""}:${tx.to ?? ""}:${tx.value ?? ""}`;

/**
 * Blockscout reports the proxy and implementation frames of the same transfer
 * (`call` + `delegatecall`), which would print one payment twice. Keep the
 * `call` frame and drop its delegatecall twin; genuine repeat transfers come
 * from separate call frames and survive.
 */
const dedupeInternalFrames = (
  rows: ExplorerInternalTransaction[]
): ExplorerInternalTransaction[] => {
  const callFrameKeys = new Set<string>();

  for (const tx of rows) {
    if (tx.callType === "call") {
      callFrameKeys.add(internalFrameKey(tx));
    }
  }

  if (callFrameKeys.size === 0) {
    return rows;
  }

  return rows.filter(
    (tx) =>
      tx.callType !== "delegatecall" || !callFrameKeys.has(internalFrameKey(tx))
  );
};

export const fetchWalletEarningsPage = async (
  address: string,
  cursor: WalletEarningsCursor | null,
  signal?: AbortSignal
): Promise<WalletEarningsPage> => {
  const window = await resolveWindow(cursor, signal);

  if (!window) {
    return { items: [], nextCursor: null };
  }

  const transfers = await fetchInternalTransfers(window, address, signal);
  const items = dedupeInternalFrames(transfers)
    .map((tx) => resolveIncomingPayment(tx, address))
    .filter((item): item is WalletEarningItem => item !== null)
    .sort((left, right) => right.timestamp - left.timestamp);

  // Windows are disjoint (the next page ends at this startBlock - 1), so a
  // payment cannot repeat across pages. An empty one is not the end: whoever
  // earned nothing this week still has the weeks before.
  return {
    items,
    nextCursor:
      window.startBlock > 0 ? { ...window, isEmpty: items.length === 0 } : null
  };
};
