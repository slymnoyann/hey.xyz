import type { NormalizedCacheObject } from "@apollo/client";
import { ApolloLink } from "@apollo/client";
import { Localstorage } from "@/data/storage";
import { scheduleIdle } from "@/helpers/scheduleIdle";

const DATABASE_NAME = "hey-apollo-cache";
const STORE_NAME = "snapshots";
const RECORD_KEY = "current";
const DATABASE_VERSION = 1;

/** Bump when a cache/typePolicy change makes old snapshots unsafe to restore. */
const SNAPSHOT_VERSION = "1";
const MAX_SNAPSHOT_AGE_MS = 6 * 60 * 60 * 1000;
/** Home feeds read cache-first with in-memory soft-refresh epochs, so a stale
 *  list would render without a network fetch. They are only restored while the
 *  snapshot is this fresh; older snapshots restore entities but refetch feeds. */
const FEED_RESTORE_MAX_AGE_MS = 2 * 60 * 1000;
const FEED_ROOT_QUERY_PREFIXES = [
  "posts(",
  "posts:",
  "timeline(",
  "timeline:",
  "timelineHighlights(",
  "timelineHighlights:"
] as const;
/**
 * Long feeds normalize thousands of entities. Writing the whole cache to
 * IndexedDB on an idle tick is a main-thread structured clone; on low-memory
 * phones that is where the tab gets killed (which the user sees as a reload).
 * The snapshot is a warm-start optimization, not correctness, so past this
 * entity count it is skipped instead of serialized.
 */
/**
 * IndexedDB `put` structured-clones the whole snapshot on the main thread:
 * ~1.5k entities (20 feed screens) took 7 ms on a laptop, so 20k was a
 * 100 ms+ task on a phone. 8k keeps the worst case short; past it the
 * snapshot is skipped (the live cache is unaffected).
 */
const MAX_SNAPSHOT_ENTITIES = 8000;
/** Don't serialize right after a tap, key or scroll: wait for a quiet beat. */
const INPUT_QUIET_MS = 1500;
const PERSIST_DEBOUNCE_MS = 6000;

interface PersistableCache {
  extract: (optimistic?: boolean) => NormalizedCacheObject;
  restore: (data: NormalizedCacheObject) => unknown;
}

interface ApolloCacheSnapshot {
  accountKey: string;
  data: NormalizedCacheObject;
  savedAt: number;
  version: string;
}

/**
 * Snapshots are scoped to the account that produced them. Switching accounts —
 * or signing out, which clears the account store — changes the key, so a
 * restored snapshot can never leak one account's data into another's session.
 */
const resolveAccountKey = (): string => {
  if (typeof window === "undefined") {
    return "guest";
  }

  try {
    const raw = window.localStorage.getItem(Localstorage.AccountStore);

    if (!raw) {
      return "guest";
    }

    const parsed = JSON.parse(raw) as {
      state?: { currentAccount?: { address?: unknown } };
    };
    const address = parsed.state?.currentAccount?.address;

    return typeof address === "string" && address !== ""
      ? address.toLowerCase()
      : "guest";
  } catch {
    return "guest";
  }
};

const openDatabase = (): Promise<IDBDatabase | null> =>
  new Promise((resolve) => {
    if (typeof indexedDB === "undefined") {
      resolve(null);
      return;
    }

    try {
      const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);

      request.onupgradeneeded = () => {
        const database = request.result;

        if (!database.objectStoreNames.contains(STORE_NAME)) {
          database.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });

const runRequest = async <T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest
): Promise<T | null> => {
  const database = await openDatabase();

  if (!database) {
    return null;
  }

  return new Promise((resolve) => {
    const close = (value: T | null): void => {
      database.close();
      resolve(value);
    };

    try {
      const transaction = database.transaction(STORE_NAME, mode);
      const request = run(transaction.objectStore(STORE_NAME));

      request.onsuccess = () => resolve((request.result as T) ?? null);
      request.onerror = () => resolve(null);
      transaction.onabort = () => close(null);
      transaction.oncomplete = () => database.close();
    } catch {
      close(null);
    }
  });
};

const readSnapshot = (): Promise<ApolloCacheSnapshot | null> =>
  runRequest<ApolloCacheSnapshot>("readonly", (store) => store.get(RECORD_KEY));

const isHollowTimelineConnection = (value: unknown): boolean => {
  if (!value || typeof value !== "object") {
    return false;
  }

  const items = (value as { items?: unknown }).items;

  if (!Array.isArray(items) || items.length === 0) {
    return false;
  }

  return items.every((item) => {
    if (!item || typeof item !== "object") {
      return true;
    }

    const record = item as { __ref?: unknown; primary?: unknown };

    return record.__ref == null && record.primary == null;
  });
};

/**
 * A restored Following list of empty rows is cache-first, so it never refetches
 * and the tab paints the empty state. Drop that connection and let the query run.
 */
export const dropHollowTimelineConnections = (
  data: NormalizedCacheObject
): NormalizedCacheObject => {
  const rootQuery = data.ROOT_QUERY;

  if (!rootQuery) {
    return data;
  }

  const filtered = { ...rootQuery };
  let removed = false;

  for (const key of Object.keys(filtered)) {
    if (!key.startsWith("timeline(") && !key.startsWith("timeline:")) {
      continue;
    }

    if (!isHollowTimelineConnection(filtered[key])) {
      continue;
    }

    delete filtered[key];
    removed = true;
  }

  return removed ? { ...data, ROOT_QUERY: filtered } : data;
};

/** Drops cache-first feed connections so an older snapshot never serves a stale list. */
const stripFeedConnections = (
  data: NormalizedCacheObject
): NormalizedCacheObject => {
  const rootQuery = data.ROOT_QUERY;

  if (!rootQuery) {
    return data;
  }

  const filtered = { ...rootQuery };
  let removed = false;

  for (const key of Object.keys(filtered)) {
    if (FEED_ROOT_QUERY_PREFIXES.some((prefix) => key.startsWith(prefix))) {
      delete filtered[key];
      removed = true;
    }
  }

  return removed ? { ...data, ROOT_QUERY: filtered } : data;
};

const writeSnapshot = (snapshot: ApolloCacheSnapshot): Promise<unknown> =>
  runRequest("readwrite", (store) => store.put(snapshot, RECORD_KEY));

const deleteSnapshot = (): Promise<unknown> =>
  runRequest("readwrite", (store) => store.delete(RECORD_KEY));

let requestPersist: (() => void) | null = null;
let stopPersistence: (() => void) | null = null;

/** Schedules a debounced snapshot whenever an operation lands in the cache. */
export const cachePersistLink = new ApolloLink((operation, forward) =>
  forward(operation).map((result) => {
    requestPersist?.();
    return result;
  })
);

export const clearPersistedApolloCache = (): void => {
  void deleteSnapshot();
};

/** Drop the snapshot and stop writing — used when a session ends. */
export const stopApolloCachePersistence = (): void => {
  stopPersistence?.();
  stopPersistence = null;
  requestPersist = null;
  void deleteSnapshot();
};

/**
 * Restore the previous session's cache after first paint (never blocking LCP)
 * and keep it warm with debounced snapshots. Fresh data always wins: the live
 * cache is layered over the snapshot so a restore cannot overwrite entities a
 * query already wrote during the current boot.
 */
export const startApolloCachePersistence = (
  cache: PersistableCache
): (() => void) => {
  if (typeof window === "undefined" || typeof indexedDB === "undefined") {
    return () => {};
  }

  let cancelPersist: (() => void) | null = null;
  let isDisposed = false;
  let lastInputAt = 0;
  const markInput = (): void => {
    lastInputAt = performance.now();
  };
  const inputEvents = ["pointerdown", "keydown", "wheel", "touchmove"] as const;

  for (const type of inputEvents) {
    window.addEventListener(type, markInput, { capture: true, passive: true });
  }

  const persistNow = (options?: { force?: boolean }): void => {
    if (isDisposed) {
      return;
    }

    // The reader is mid-interaction: a long clone now would land on their
    // next frame. Try again after things settle (a page hide cannot wait).
    if (!options?.force && performance.now() - lastInputAt < INPUT_QUIET_MS) {
      schedulePersist();
      return;
    }

    try {
      const data = cache.extract();

      if (Object.keys(data).length > MAX_SNAPSHOT_ENTITIES) {
        if (import.meta.env.DEV) {
          console.warn(
            `Skipping Apollo cache snapshot: ${Object.keys(data).length} entities > ${MAX_SNAPSHOT_ENTITIES}`
          );
        }

        return;
      }

      void writeSnapshot({
        accountKey: resolveAccountKey(),
        data,
        savedAt: Date.now(),
        version: SNAPSHOT_VERSION
      });
    } catch {
      // Serializing the cache is best-effort; a failure must not affect the UI.
    }
  };

  const schedulePersist = (): void => {
    if (isDisposed || cancelPersist) {
      return;
    }

    cancelPersist = scheduleIdle(
      () => {
        cancelPersist = null;
        persistNow();
      },
      { delayMs: PERSIST_DEBOUNCE_MS, timeoutMs: PERSIST_DEBOUNCE_MS + 3000 }
    );
  };

  const restore = async (): Promise<void> => {
    const snapshot = await readSnapshot();

    if (isDisposed || !snapshot) {
      return;
    }

    const isStale = Date.now() - snapshot.savedAt > MAX_SNAPSHOT_AGE_MS;
    const isForeignKey = snapshot.accountKey !== resolveAccountKey();

    if (snapshot.version !== SNAPSHOT_VERSION || isStale || isForeignKey) {
      void deleteSnapshot();
      return;
    }

    try {
      const withinFeedWindow =
        Date.now() - snapshot.savedAt <= FEED_RESTORE_MAX_AGE_MS;
      const restorable = dropHollowTimelineConnections(
        withinFeedWindow ? snapshot.data : stripFeedConnections(snapshot.data)
      );

      cache.restore({ ...restorable, ...cache.extract() });
    } catch {
      void deleteSnapshot();
    }
  };

  requestPersist = schedulePersist;

  scheduleIdle(
    () => {
      void restore();
    },
    { delayMs: 150, timeoutMs: 2500 }
  );

  const handlePageHide = (): void => {
    cancelPersist?.();
    cancelPersist = null;
    persistNow({ force: true });
  };

  window.addEventListener("pagehide", handlePageHide);

  const dispose = (): void => {
    isDisposed = true;
    requestPersist = null;
    cancelPersist?.();
    cancelPersist = null;
    window.removeEventListener("pagehide", handlePageHide);

    for (const type of inputEvents) {
      window.removeEventListener(type, markInput, { capture: true });
    }
  };

  stopPersistence = dispose;

  return dispose;
};
