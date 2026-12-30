import { hashTranslationStorageKey } from "@/helpers/translate/hashTranslationStorageKey";
import { normalizeSourceLocale } from "@/helpers/translate/normalizeSourceLocale";
import { LONG_TASK_BUDGET_MS, yieldToMain } from "@/helpers/yieldToMain";
import type { Locale } from "@/i18n/types";

const LEGACY_SESSION_STORAGE_KEY = "hey:post-translation-cache-v2";
const DB_NAME = "hey-post-translation-cache";
const DB_VERSION = 1;
const STORE_NAME = "entries";
const POST_TRANSLATION_CACHE_MAX_ENTRIES = 2000;
const POST_TRANSLATION_CACHE_MAX_BYTES = 15 * 1024 * 1024;

interface StoredTranslationEntry {
  h: string;
  s?: string;
  t: string;
}

interface MemoryCacheEntry {
  byteSize: number;
  lastAccessedAt: number;
  noTranslationNeeded: boolean;
  pipelineVersion?: string;
  sourceLocale: string | null;
  translatedContent: string;
}

interface IndexedDbTranslationRecord {
  byteSize: number;
  hash: string;
  lastAccessedAt: number;
  noTranslationNeeded?: boolean;
  pipelineVersion?: string;
  sourceLocale?: string;
  translatedContent: string;
}

export interface CachedPostTranslation {
  /**
   * Set when the content is already in the reader's language. Persisting this
   * verdict is what stops the same post from being sent to the provider again
   * on every single session.
   */
  noTranslationNeeded?: boolean;
  /** Pipeline that produced this row; a mismatch on read is a miss. */
  pipelineVersion?: string;
  sourceLocale: string | null;
  translatedContent: string;
}

const memoryEntries = new Map<string, MemoryCacheEntry>();
const keyListeners = new Map<string, Set<() => void>>();
let totalBytes = 0;
let dbPromise: Promise<IDBDatabase | null> | null = null;
let hydratePromise: Promise<void> | null = null;
let isHydrated = typeof indexedDB === "undefined";

const notifyKeyListeners = (hash: string): void => {
  const listeners = keyListeners.get(hash);

  if (!listeners?.size) {
    return;
  }

  for (const listener of [...listeners]) {
    listener();
  }
};

const notifyHydratedKeyListeners = (): void => {
  if (!keyListeners.size) {
    return;
  }

  for (const [hash, listeners] of [...keyListeners.entries()]) {
    if (!memoryEntries.has(hash) || !listeners.size) {
      continue;
    }

    for (const listener of [...listeners]) {
      listener();
    }
  }
};

/**
 * The server names the pipeline that produced a translation (`build`). A row
 * written by an older prompt can still be rendered while a newer one is already
 * cached behind the same key, so the row has to carry its version: on read, a
 * mismatch is a miss rather than a wrong sentence.
 */
let currentPipelineVersion: string | null = null;

export const noteTranslationPipelineVersion = (build?: string | null): void => {
  if (build) {
    currentPipelineVersion = build;
  }
};

const isStalePipelineVersion = (pipelineVersion?: string): boolean =>
  Boolean(
    pipelineVersion &&
      currentPipelineVersion &&
      pipelineVersion !== currentPipelineVersion
  );

const textEncoder = new TextEncoder();

const estimateEntryBytes = (
  translatedContent: string,
  sourceLocale: string | null
): number => {
  let bytes = textEncoder.encode(translatedContent).length + 48;

  if (sourceLocale) {
    bytes += textEncoder.encode(sourceLocale).length;
  }

  return bytes;
};

const isIndexedDbAvailable = (): boolean => typeof indexedDB !== "undefined";

const openDatabase = (): Promise<IDBDatabase | null> => {
  if (!isIndexedDbAvailable()) {
    return Promise.resolve(null);
  }

  if (!dbPromise) {
    dbPromise = new Promise((resolve) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;

        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: "hash" });
        }
      };

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onerror = () => {
        resolve(null);
      };
    });
  }

  return dbPromise;
};

const runTransaction = async <T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T> | undefined
): Promise<T | undefined> => {
  const db = await openDatabase();

  if (!db) {
    return undefined;
  }

  return new Promise((resolve) => {
    const transaction = db.transaction(STORE_NAME, mode);
    const store = transaction.objectStore(STORE_NAME);
    const request = run(store);

    if (!request) {
      transaction.oncomplete = () => resolve(undefined);
      transaction.onerror = () => resolve(undefined);
      return;
    }

    request.onsuccess = () => {
      resolve(request.result as T);
    };

    request.onerror = () => {
      resolve(undefined);
    };
  });
};

const deleteFromIndexedDb = (hash: string): void => {
  void runTransaction("readwrite", (store) => store.delete(hash));
};

const writeToIndexedDb = (record: IndexedDbTranslationRecord): void => {
  void runTransaction("readwrite", (store) => store.put(record));
};

const touchMemoryEntry = (hash: string, entry: MemoryCacheEntry): void => {
  memoryEntries.delete(hash);
  memoryEntries.set(hash, entry);
};

const removeMemoryEntry = (hash: string): void => {
  const existing = memoryEntries.get(hash);

  if (!existing) {
    return;
  }

  totalBytes -= existing.byteSize;
  memoryEntries.delete(hash);
};

const evictLruUntilWithinLimits = (): void => {
  while (
    memoryEntries.size > POST_TRANSLATION_CACHE_MAX_ENTRIES ||
    totalBytes > POST_TRANSLATION_CACHE_MAX_BYTES
  ) {
    const oldestHash = memoryEntries.keys().next().value;

    if (!oldestHash) {
      break;
    }

    removeMemoryEntry(oldestHash);
    deleteFromIndexedDb(oldestHash);
  }
};

const ingestMemoryEntry = (
  hash: string,
  value: CachedPostTranslation,
  byteSize: number,
  lastAccessedAt: number
): void => {
  removeMemoryEntry(hash);

  const entry: MemoryCacheEntry = {
    byteSize,
    lastAccessedAt,
    noTranslationNeeded: value.noTranslationNeeded ?? false,
    pipelineVersion: value.pipelineVersion,
    sourceLocale: value.sourceLocale,
    translatedContent: value.translatedContent
  };

  touchMemoryEntry(hash, entry);
  totalBytes += byteSize;
};

const migrateLegacySessionStorage = (): void => {
  try {
    const raw = sessionStorage.getItem(LEGACY_SESSION_STORAGE_KEY);

    if (!raw) {
      return;
    }

    const payload = JSON.parse(raw) as StoredTranslationEntry[];
    const migratedAt = Date.now();

    for (const entry of payload) {
      if (typeof entry.h !== "string" || typeof entry.t !== "string") {
        continue;
      }

      const value: CachedPostTranslation = {
        sourceLocale: normalizeSourceLocale(entry.s),
        translatedContent: entry.t
      };
      const byteSize = estimateEntryBytes(entry.t, value.sourceLocale);

      ingestMemoryEntry(entry.h, value, byteSize, migratedAt);

      writeToIndexedDb({
        byteSize,
        hash: entry.h,
        lastAccessedAt: migratedAt,
        sourceLocale: value.sourceLocale ?? undefined,
        translatedContent: value.translatedContent
      });
    }

    sessionStorage.removeItem(LEGACY_SESSION_STORAGE_KEY);
    evictLruUntilWithinLimits();
  } catch {
    //
  }
};

const hydrateFromIndexedDb = async (): Promise<void> => {
  try {
    migrateLegacySessionStorage();

    const records = await runTransaction<IndexedDbTranslationRecord[]>(
      "readonly",
      (store) => store.getAll()
    );

    if (!records?.length) {
      evictLruUntilWithinLimits();
      return;
    }

    const sortedRecords = records.toSorted(
      (left, right) => left.lastAccessedAt - right.lastAccessedAt
    );

    let deadline = performance.now() + LONG_TASK_BUDGET_MS;

    for (const record of sortedRecords) {
      if (
        typeof record.hash !== "string" ||
        typeof record.translatedContent !== "string"
      ) {
        continue;
      }

      const value: CachedPostTranslation = {
        noTranslationNeeded: record.noTranslationNeeded ?? false,
        pipelineVersion: record.pipelineVersion,
        sourceLocale: normalizeSourceLocale(record.sourceLocale),
        translatedContent: record.translatedContent
      };
      const byteSize =
        record.byteSize ||
        estimateEntryBytes(record.translatedContent, value.sourceLocale);

      ingestMemoryEntry(record.hash, value, byteSize, record.lastAccessedAt);

      if (performance.now() >= deadline) {
        await yieldToMain();
        deadline = performance.now() + LONG_TASK_BUDGET_MS;
      }
    }

    evictLruUntilWithinLimits();
  } finally {
    isHydrated = true;
    notifyHydratedKeyListeners();
  }
};

const ensureHydrated = (): Promise<void> => {
  if (!hydratePromise) {
    hydratePromise = hydrateFromIndexedDb();
  }

  return hydratePromise;
};

void ensureHydrated();

export const isTranslationCacheHydrated = (): boolean => isHydrated;

/**
 * Waits briefly for IndexedDB hydration on cold start so cached translations
 * never fire a redundant network batch before IDB finishes loading.
 */
export const whenTranslationCacheHydrated = (
  maxWaitMs = 120
): Promise<void> => {
  if (isHydrated) {
    return Promise.resolve();
  }

  const hydration = ensureHydrated();

  if (maxWaitMs <= 0) {
    return hydration;
  }

  return new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, maxWaitMs);

    void hydration.finally(() => {
      clearTimeout(timer);
      resolve();
    });
  });
};

/**
 * Subscribes to persistent cache updates (including initial IndexedDB hydration)
 * for a specific `(content, locale)` pair so cards react immediately with zero
 * requestAnimationFrame polling.
 */
export const subscribePersistentPostTranslation = (
  content: string,
  locale: Locale,
  listener: () => void
): (() => void) => {
  const hash = hashTranslationStorageKey(content, locale);
  let listeners = keyListeners.get(hash);

  if (!listeners) {
    listeners = new Set();
    keyListeners.set(hash, listeners);
  }

  listeners.add(listener);

  return () => {
    const current = keyListeners.get(hash);

    if (!current) {
      return;
    }

    current.delete(listener);

    if (current.size === 0) {
      keyListeners.delete(hash);
    }
  };
};

export const readPersistentPostTranslation = (
  content: string,
  locale: Locale
): CachedPostTranslation | null => {
  const hash = hashTranslationStorageKey(content, locale);
  const entry = memoryEntries.get(hash);

  if (!entry) {
    return null;
  }

  if (isStalePipelineVersion(entry.pipelineVersion)) {
    removeMemoryEntry(hash);
    deleteFromIndexedDb(hash);
    return null;
  }

  const touchedEntry: MemoryCacheEntry = {
    ...entry,
    lastAccessedAt: Date.now()
  };

  touchMemoryEntry(hash, touchedEntry);

  return {
    noTranslationNeeded: touchedEntry.noTranslationNeeded,
    pipelineVersion: touchedEntry.pipelineVersion,
    sourceLocale: touchedEntry.sourceLocale,
    translatedContent: touchedEntry.translatedContent
  };
};

export const writePersistentPostTranslation = (
  content: string,
  locale: Locale,
  value: CachedPostTranslation
): void => {
  const hash = hashTranslationStorageKey(content, locale);
  const byteSize = estimateEntryBytes(
    value.translatedContent,
    value.sourceLocale
  );
  const lastAccessedAt = Date.now();
  const pipelineVersion = value.pipelineVersion ?? currentPipelineVersion;

  const stampedValue: CachedPostTranslation = pipelineVersion
    ? { ...value, pipelineVersion }
    : value;

  ingestMemoryEntry(hash, stampedValue, byteSize, lastAccessedAt);

  evictLruUntilWithinLimits();
  notifyKeyListeners(hash);

  writeToIndexedDb({
    byteSize,
    hash,
    lastAccessedAt,
    noTranslationNeeded: stampedValue.noTranslationNeeded ?? false,
    pipelineVersion: pipelineVersion ?? undefined,
    sourceLocale: stampedValue.sourceLocale ?? undefined,
    translatedContent: stampedValue.translatedContent
  });
};
