import { useQuery } from "@tanstack/react-query";
import { STOCK_PNL_STORAGE_PREFIX } from "@/helpers/clearLocalStorage";
import {
  getStockPnlFunctionUrl,
  getSupabaseConfig
} from "@/helpers/supabase/getSupabaseConfig";
import type { StockPnlResponse } from "@/helpers/tokenizedStockTrade/stockPnl";

const OWNER_ADDRESS_PATTERN = /^0x[a-fA-F0-9]{40}$/;
/** The server rescans a wallet at most every ten minutes. */
const STOCK_PNL_STALE_MS = 10 * 60_000;
/** A history still being read resumes on the server after 30 seconds. */
const STOCK_PNL_RESUME_MS = 35_000;

/** One refetch after a background read, to pick up what it found. */
const STOCK_PNL_REFRESH_PICKUP_MS = 20_000;

interface StoredStockPnl {
  savedAt: number;
  value: StockPnlResponse;
}

/**
 * The last answer per wallet, kept in this browser so the card shows the
 * stored books the moment the page opens instead of a "reading" line while
 * the request is in flight. The server still holds the source of truth.
 */
/**
 * Parsed once per wallet per page load: every position row reads this hook,
 * and re-parsing the stored answer for each of them on every render was
 * dozens of JSON.parse calls for one value.
 */
const storedByOwner = new Map<string, StoredStockPnl | undefined>();

const readStoredStockPnl = (owner: string): StoredStockPnl | undefined => {
  if (storedByOwner.has(owner)) {
    return storedByOwner.get(owner);
  }

  const stored = readStoredStockPnlFromStorage(owner);
  storedByOwner.set(owner, stored);

  return stored;
};

const readStoredStockPnlFromStorage = (
  owner: string
): StoredStockPnl | undefined => {
  try {
    const raw = localStorage.getItem(`${STOCK_PNL_STORAGE_PREFIX}${owner}`);
    const parsed = raw ? (JSON.parse(raw) as StoredStockPnl) : null;

    return parsed?.value?.positions ? parsed : undefined;
  } catch {
    return undefined;
  }
};

const writeStoredStockPnl = (owner: string, value: StockPnlResponse) => {
  storedByOwner.set(owner, { savedAt: Date.now(), value });

  try {
    localStorage.setItem(
      `${STOCK_PNL_STORAGE_PREFIX}${owner}`,
      JSON.stringify({ savedAt: Date.now(), value })
    );
  } catch {
    // Storage full or blocked: the card simply waits for the request.
  }
};

export const clearStoredStockPnl = (owner: string | null | undefined) => {
  if (!owner) {
    return;
  }

  const key = owner.toLowerCase();
  storedByOwner.delete(key);

  try {
    localStorage.removeItem(`${STOCK_PNL_STORAGE_PREFIX}${key}`);
  } catch {
    // Ignore storage errors.
  }
};

const fetchStockPnl = async (
  owner: string,
  signal: AbortSignal
): Promise<StockPnlResponse | null> => {
  const url = getStockPnlFunctionUrl();
  const config = getSupabaseConfig();

  if (!url || !config) {
    return null;
  }

  const response = await fetch(url, {
    body: JSON.stringify({ owner }),
    headers: {
      Authorization: `Bearer ${config.anonKey}`,
      apikey: config.anonKey,
      "Content-Type": "application/json"
    },
    method: "POST",
    signal
  });

  if (!response.ok) {
    throw new Error(`Stock PnL request failed (${response.status})`);
  }

  const value = (await response.json()) as StockPnlResponse;
  writeStoredStockPnl(owner.toLowerCase(), value);

  return value;
};

/**
 * The wallet's tracked trade books from the stock-pnl function, which reads
 * the history from Base once and then incrementally. A long history arrives
 * over several requests; until it is complete the query asks again.
 */
const useStockPnl = (owner: string | null | undefined) => {
  const isValidOwner = Boolean(owner && OWNER_ADDRESS_PATTERN.test(owner));
  const ownerKey = owner?.toLowerCase() ?? "";
  const stored = isValidOwner ? readStoredStockPnl(ownerKey) : undefined;

  return useQuery({
    enabled: isValidOwner,
    // Shown at once from this browser's copy.
    initialData: stored?.value,
    initialDataUpdatedAt: stored?.savedAt,
    queryFn: ({ signal }) => fetchStockPnl(owner ?? "", signal),
    queryKey: ["stock-pnl", owner?.toLowerCase()],
    refetchInterval: (query) => {
      const data = query.state.data;

      if (!data || data.scanError) {
        return false;
      }

      if (!data.complete) {
        return STOCK_PNL_RESUME_MS;
      }

      return data.refreshing ? STOCK_PNL_REFRESH_PICKUP_MS : false;
    },

    refetchOnWindowFocus: false,
    retry: false,
    // With `initialDataUpdatedAt`, a stored answer older than this is shown
    // and asked for again; a newer one is used as is (the server would not
    // rescan it yet anyway).
    staleTime: STOCK_PNL_STALE_MS
  });
};

export default useStockPnl;
