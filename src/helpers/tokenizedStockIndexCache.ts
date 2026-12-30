import { stockCashtagSymbolCandidates } from "@/helpers/resolveStockCashtag";
import {
  fetchTokenizedStockCatalog,
  type TokenizedStockCatalog,
  type TokenizedStockCatalogToken
} from "@/helpers/tokenizedStocks";

/**
 * Last identity and price the app managed to resolve, kept across reloads.
 *
 * A post's stock card cannot be drawn until we know whether `$AMDc` is a
 * tokenized stock, and that answer used to need a network round trip — so the
 * card appeared after the post did and pushed everything below it down. Identity
 * (symbol, name, icon, address) is effectively static, and keeping it means the
 * second visit resolves the cashtag during the first render, so the card is part
 * of the post from the frame it appears.
 *
 * A price is kept too, but no longer than `PRICE_TTL_MS`: past that the row is
 * handed back with `priceIsStale`, so a card prints the remembered number with
 * the same "last close" notice a closed market shows instead of silently
 * claiming an old price is live — and, just as important, it does not blank out
 * to "no price yet" while the live request is still in flight.
 *
 * A "miss" is cached as well: most cashtags on this app are crypto (`$ETH`), and
 * re-asking the server about them on every feed is pure latency for an answer
 * that does not change.
 */
const STORAGE_KEY = "hey:stock-index:v2";
/**
 * Bumped whenever the persisted shape or the token schema changes, so a deploy
 * that adds a field does not keep answering from an older snapshot. The key
 * keeps its name so the older entry is overwritten in place, not orphaned.
 *
 * v3: prices stopped counting the multiplier twice (SNDKc was stored at 8x).
 */
const STORAGE_VERSION = 3;
/** Identity is stable, but a new listing has to show up the same day. */
const MAX_AGE_MS = 12 * 60 * 60 * 1000;
/** How old a remembered price may be before it is labelled instead of trusted. */
const PRICE_TTL_MS = 15 * 60 * 1000;
/**
 * Base's tokenized market is ~184 rows. The cap keeps a long-lived session from
 * growing the entry without bound if the catalog ever explodes.
 */
const MAX_ENTRIES = 400;

interface PersistedStockEntry {
  savedAt: number;
  token: TokenizedStockCatalogToken;
}

interface PersistedStockIndex {
  entries: Record<string, PersistedStockEntry>;
  /** Cashtag body (uppercase, no `$`) the server said is not a stock. */
  misses: Record<string, number>;
  updatedAt: number;
  version: number;
}

const emptyIndex = (): PersistedStockIndex => ({
  entries: {},
  misses: {},
  updatedAt: 0,
  version: STORAGE_VERSION
});

const isBrowser = (): boolean =>
  typeof window !== "undefined" && typeof localStorage !== "undefined";

/** Shape check: a corrupted or hand-edited entry must not break a feed. */
const isTokenLike = (value: unknown): value is TokenizedStockCatalogToken => {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const token = value as Partial<TokenizedStockCatalogToken>;

  return (
    typeof token.contractAddress === "string" &&
    typeof token.symbol === "string" &&
    typeof token.name === "string"
  );
};

const readIndex = (): PersistedStockIndex => {
  if (!isBrowser()) {
    return emptyIndex();
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);

    if (!raw) {
      return emptyIndex();
    }

    const parsed = JSON.parse(raw) as Partial<PersistedStockIndex>;

    if (
      parsed.version !== STORAGE_VERSION ||
      typeof parsed.entries !== "object" ||
      parsed.entries === null ||
      typeof parsed.updatedAt !== "number" ||
      Date.now() - parsed.updatedAt > MAX_AGE_MS
    ) {
      return emptyIndex();
    }

    const entries: Record<string, PersistedStockEntry> = {};

    for (const [key, value] of Object.entries(parsed.entries)) {
      if (typeof value !== "object" || value === null) {
        continue;
      }

      const entry = value as Partial<PersistedStockEntry>;

      if (isTokenLike(entry.token)) {
        entries[key] = {
          savedAt: typeof entry.savedAt === "number" ? entry.savedAt : 0,
          token: entry.token
        };
      }
    }

    const misses: Record<string, number> = {};

    for (const [key, value] of Object.entries(parsed.misses ?? {})) {
      if (typeof value === "number" && Number.isFinite(value)) {
        misses[key] = value;
      }
    }

    return {
      entries,
      misses,
      updatedAt: parsed.updatedAt,
      version: STORAGE_VERSION
    };
  } catch {
    return emptyIndex();
  }
};

const writeIndex = (index: PersistedStockIndex): void => {
  if (!isBrowser()) {
    return;
  }

  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...index, version: STORAGE_VERSION })
    );
  } catch {
    // Storage full or disabled: the in-memory query cache still works, the next
    // visit just pays the round trip again.
  }
};

const trimEntries = (
  entries: Record<string, PersistedStockEntry>
): Record<string, PersistedStockEntry> => {
  const keys = Object.keys(entries);

  if (keys.length <= MAX_ENTRIES) {
    return entries;
  }

  // Object key order is insertion order, and every write re-inserts the entries
  // it touched, so dropping from the front drops the least recently seen.
  const trimmed: Record<string, PersistedStockEntry> = {};

  for (const key of keys.slice(-MAX_ENTRIES)) {
    const entry = entries[key];

    if (entry) {
      trimmed[key] = entry;
    }
  }

  return trimmed;
};

let memoryIndex: PersistedStockIndex | null = null;

/** One parse per session; every later read is a map lookup. */
const getIndex = (): PersistedStockIndex => {
  if (memoryIndex === null) {
    memoryIndex = readIndex();
  }

  return memoryIndex;
};

/** A remembered price past its window is still shown, but labelled. */
const withFreshness = (
  entry: PersistedStockEntry,
  now: number
): TokenizedStockCatalogToken => {
  if (entry.token.price === null) {
    return entry.token;
  }

  return now - entry.savedAt > PRICE_TTL_MS
    ? { ...entry.token, priceIsStale: true }
    : entry.token;
};

/** Tokens previously resolved, keyed by every symbol and alias they answer to. */
export const readKnownStockTokens = (): Map<
  string,
  TokenizedStockCatalogToken
> => {
  const index = getIndex();
  const known = new Map<string, TokenizedStockCatalogToken>();
  const now = Date.now();

  for (const entry of Object.values(index.entries)) {
    const token = withFreshness(entry, now);

    // A cashtag can be written either way — `$NVDA` and `$NVDAc` are the same
    // row — so the bare ticker is a key alongside the listed symbol.
    for (const key of [token.symbol, token.ticker]) {
      if (key) {
        known.set(key.toUpperCase(), token);
      }
    }

    for (const alias of token.tickerAliases) {
      if (!known.has(alias)) {
        known.set(alias, token);
      }
    }
  }

  return known;
};

/** True when the server has already said this cashtag body is not a stock. */
export const isKnownNonStockCashtag = (body: string): boolean => {
  const upper = body.toUpperCase();

  return Object.hasOwn(getIndex().misses, upper);
};

export interface StockResolutionUpdate {
  /** Cashtag bodies asked about in this response. */
  asked: readonly string[];
  tokens: readonly TokenizedStockCatalogToken[];
}

/**
 * Merges one server answer into the persisted index.
 *
 * A token is stored under its symbol and aliases; an asked cashtag body that no
 * returned token answers to becomes a miss. Matching is by symbol because that is
 * what the resolver keys on, and the body can be either `AMD` or `AMDC`.
 */
export const persistStockResolution = ({
  asked,
  tokens
}: StockResolutionUpdate): void => {
  if (asked.length === 0) {
    return;
  }

  const index = getIndex();
  const entries: Record<string, PersistedStockEntry> = { ...index.entries };
  const misses: Record<string, number> = { ...index.misses };
  const answered = new Set<string>();
  const now = Date.now();

  for (const token of tokens) {
    const entry: PersistedStockEntry = { savedAt: now, token };
    const keys = [token.symbol, token.ticker, ...token.tickerAliases].map(
      (key) => key.toUpperCase()
    );

    for (const key of keys) {
      if (!key) {
        continue;
      }

      entries[key] = entry;
      answered.add(key);
    }
  }

  for (const body of asked) {
    const upper = body.toUpperCase();

    // Only a body the answer did not cover is a miss: `$NFLX` resolving to
    // `NFLXc` must not be remembered as "not a stock".
    if (!answered.has(upper)) {
      misses[upper] = now;
    }
  }

  memoryIndex = {
    entries: trimEntries(entries),
    misses,
    updatedAt: now,
    version: STORAGE_VERSION
  };

  writeIndex(memoryIndex);
};

/** Test seam: drops the parsed session copies so the next read re-reads storage. */
export const resetPersistedStockIndexForTests = (): void => {
  memoryIndex = null;
  memoryPickerCatalog = undefined;
};

export interface KnownStockResolution {
  /** Cashtags the stored index already answers. */
  tokens: TokenizedStockCatalogToken[];
  /** Cashtag bodies with no stored answer — these are worth a request. */
  unresolved: string[];
}

/**
 * Splits post cashtags into "already known" and "ask the server".
 *
 * Where the whole market is stored (the stock list or the composer's picker was
 * open today) nothing is left to ask: what it lacks is not a stock. Naming one
 * while writing a post used to send a request per letter, `$T`, `$TS`, `$TSL`,
 * and the card waited behind them.
 *
 * `$ETH` is the common case: after one answer it is remembered as a non-stock, so
 * a feed full of crypto cashtags makes no requests at all. A body with no stored
 * token and no stored miss stays unresolved even when a sibling candidate is
 * known, because `$AMD` and `$AMDc` can resolve to different rows.
 */
export const resolveKnownStockCashtags = (
  cashtags: readonly string[]
): KnownStockResolution => {
  if (cashtags.length === 0) {
    return { tokens: [], unresolved: [] };
  }

  const known = readKnownStockTokens();
  const market = readStoredMarket();
  const tokens: TokenizedStockCatalogToken[] = [];
  const seenContracts = new Set<string>();
  const unresolved: string[] = [];

  for (const body of cashtags) {
    const upper = body.toUpperCase();
    let matched: TokenizedStockCatalogToken | null = null;

    for (const candidate of stockCashtagSymbolCandidates(upper)) {
      const token = known.get(candidate) ?? market?.get(candidate);

      if (token) {
        matched = token;
        break;
      }
    }

    if (matched) {
      if (!seenContracts.has(matched.contractAddress)) {
        seenContracts.add(matched.contractAddress);
        tokens.push(matched);
      }

      continue;
    }

    if (!(market || isKnownNonStockCashtag(upper))) {
      unresolved.push(upper);
    }
  }

  return { tokens, unresolved };
};

/**
 * Local matches first, then whatever the request added. A fetched row replaces a
 * local one for the same contract — it is the fresher answer — while the local
 * order keeps the cards from reordering once it lands.
 */
export const mergeResolvedStockTokens = (
  local: readonly TokenizedStockCatalogToken[],
  fetched: readonly TokenizedStockCatalogToken[]
): TokenizedStockCatalogToken[] => {
  const merged = new Map<string, TokenizedStockCatalogToken>();

  for (const token of local) {
    merged.set(token.contractAddress, token);
  }

  for (const token of fetched) {
    merged.set(token.contractAddress, token);
  }

  return [...merged.values()];
};

const PICKER_CATALOG_STORAGE_KEY = "hey:stock-picker-catalog:v1";
const PICKER_CATALOG_VERSION = 1;
const PICKER_CATALOG_MAX_AGE_MS = 12 * 60 * 60 * 1000;

interface PersistedPickerCatalog {
  ranges: string[];
  tokens: TokenizedStockCatalogToken[];
  updatedAt: number;
  version: number;
}

let memoryPickerCatalog: PersistedPickerCatalog | null | undefined;

export const readPersistedStockCatalog = (): {
  catalog: TokenizedStockCatalog;
  updatedAt: number;
} | null => {
  if (memoryPickerCatalog !== undefined) {
    return memoryPickerCatalog
      ? {
          catalog: {
            ranges: memoryPickerCatalog.ranges,
            tokens: memoryPickerCatalog.tokens
          },
          updatedAt: memoryPickerCatalog.updatedAt
        }
      : null;
  }

  if (!isBrowser()) {
    memoryPickerCatalog = null;
    return null;
  }

  try {
    const raw = localStorage.getItem(PICKER_CATALOG_STORAGE_KEY);

    if (!raw) {
      memoryPickerCatalog = null;
      return null;
    }

    const parsed = JSON.parse(raw) as Partial<PersistedPickerCatalog>;

    if (
      parsed.version !== PICKER_CATALOG_VERSION ||
      !Array.isArray(parsed.tokens) ||
      parsed.tokens.length === 0 ||
      typeof parsed.updatedAt !== "number" ||
      Date.now() - parsed.updatedAt > PICKER_CATALOG_MAX_AGE_MS
    ) {
      memoryPickerCatalog = null;
      return null;
    }

    const tokens = parsed.tokens.filter(isTokenLike);

    if (tokens.length === 0) {
      memoryPickerCatalog = null;
      return null;
    }

    memoryPickerCatalog = {
      ranges: Array.isArray(parsed.ranges) ? parsed.ranges : [],
      tokens,
      updatedAt: parsed.updatedAt,
      version: PICKER_CATALOG_VERSION
    };

    return {
      catalog: {
        ranges: memoryPickerCatalog.ranges,
        tokens: memoryPickerCatalog.tokens
      },
      updatedAt: memoryPickerCatalog.updatedAt
    };
  } catch {
    memoryPickerCatalog = null;
    return null;
  }
};

let storedMarket: {
  key: PersistedPickerCatalog;
  tokens: Map<string, TokenizedStockCatalogToken>;
} | null = null;

/** The stored catalog by symbol, ticker and alias; null when none is stored. */
const readStoredMarket = (): Map<string, TokenizedStockCatalogToken> | null => {
  readPersistedStockCatalog();
  const key = memoryPickerCatalog;

  if (!key) {
    return null;
  }

  if (storedMarket?.key !== key) {
    const tokens = new Map<string, TokenizedStockCatalogToken>();

    for (const token of key.tokens) {
      for (const name of [
        token.symbol,
        token.ticker,
        ...(token.tickerAliases ?? [])
      ]) {
        const upper = name?.toUpperCase();

        if (upper && !tokens.has(upper)) {
          tokens.set(upper, token);
        }
      }
    }

    storedMarket = { key, tokens };
  }

  const now = Date.now();
  const { tokens } = storedMarket;

  // A fresh list is handed over as it is; an older one labels what it answers.
  return now - key.updatedAt > PRICE_TTL_MS
    ? new Map(
        [...tokens].map(([name, token]) => [
          name,
          withFreshness({ savedAt: key.updatedAt, token }, now)
        ])
      )
    : tokens;
};

export const persistStockCatalog = (
  catalog: TokenizedStockCatalog | null | undefined
): void => {
  if (!catalog || catalog.tokens.length === 0) {
    return;
  }

  const record: PersistedPickerCatalog = {
    ranges: catalog.ranges,
    tokens: catalog.tokens,
    updatedAt: Date.now(),
    version: PICKER_CATALOG_VERSION
  };

  memoryPickerCatalog = record;

  if (!isBrowser()) {
    return;
  }

  try {
    localStorage.setItem(PICKER_CATALOG_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Storage full or disabled; in-memory cache still answers instantly.
  }
};

/**
 * The market's catalog, kept in this browser as it arrives. Every page that asks
 * for it goes through here: warmed at boot it was not kept, and the composer's
 * picker waited for the network with the same list already on screen.
 */
export const fetchAndKeepStockCatalog = async (
  ...request: Parameters<typeof fetchTokenizedStockCatalog>
): Promise<TokenizedStockCatalog | null> => {
  const catalog = await fetchTokenizedStockCatalog(...request);
  persistStockCatalog(catalog);

  return catalog;
};
