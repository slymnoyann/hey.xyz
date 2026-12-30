import { requestTranslationsWithViews } from "@/helpers/postExtras";
import { readServerViewSeededTranslation } from "@/helpers/serverViewSeed";
import {
  getSupabaseConfig,
  getTranslateFunctionUrl
} from "@/helpers/supabase/getSupabaseConfig";
import { shouldTranslatePostContent } from "@/helpers/translate/detectPostContentLanguage";
import { getTranslationCacheKey } from "@/helpers/translate/getTranslationCacheKey";
import { hasCollapsedListLines } from "@/helpers/translate/hasCollapsedListLines";
import { hasGluedSentences } from "@/helpers/translate/hasGluedSentences";
import { getTranslationRequestId } from "@/helpers/translate/hashTranslationStorageKey";
import { hasUntranslatedProse } from "@/helpers/translate/hasUntranslatedProse";
import { isProseLikePostContent } from "@/helpers/translate/isProseLikePostContent";
import { normalizeSourceLocale } from "@/helpers/translate/normalizeSourceLocale";
import {
  type CachedPostTranslation,
  isTranslationCacheHydrated,
  noteTranslationPipelineVersion,
  readPersistentPostTranslation,
  subscribePersistentPostTranslation,
  whenTranslationCacheHydrated,
  writePersistentPostTranslation
} from "@/helpers/translate/postTranslationPersistentCache";
import {
  canLookUpStoredTranslation,
  isStoredTranslationLookupAvailable,
  lookupStoredTranslations
} from "@/helpers/translate/storedTranslationLookup";
import {
  isTranslationEqualToSource,
  normalizeTranslatedContent,
  pickUsableStoredTranslation
} from "@/helpers/translate/storedTranslationUsability";
import type { Locale } from "@/i18n/types";

export { isTranslationEqualToSource };

/**
 * Automatic requests skip content whose last provider run failed within this
 * window. Without it every remount of a card (back to the feed, opening the
 * post, switching tabs) paid for a new model call plus one retry, and showed a
 * spinner that ended in the same failure: the server rejects the same text the
 * same way. Manual requests ("translate" tapped by the reader) always go out.
 */
const RECENT_FAILURE_WINDOW_MS = 10 * 60_000;
const RECENT_FAILURE_LIMIT = 500;
const recentFailureAt = new Map<string, number>();

/** Server answers that say "not now" rather than "this text fails". */
const TRANSIENT_TRANSLATION_MESSAGES = new Set([
  "Too many requests",
  "Translation budget exceeded",
  "Translation cache read failed",
  "Translation timed out"
]);

/**
 * Failures that say nothing about the text: a timeout, a rate limit, a server
 * or network error. They used to be remembered like a real failure, so one
 * 429 or a dropped connection kept every post in that batch untranslated for
 * ten minutes. They are retried the next time the post is read instead.
 */
const isTransientTranslationError = (error: unknown): boolean => {
  if (!(error instanceof Error)) {
    return false;
  }

  if (error.name === "AbortError" || error.name === "TypeError") {
    return true;
  }

  const status = (error as Error & { status?: number }).status;

  if (typeof status === "number" && (status === 429 || status >= 500)) {
    return true;
  }

  return TRANSIENT_TRANSLATION_MESSAGES.has(error.message);
};

/**
 * Automatic requests pause for this long after the server said "not now" (a
 * 429 or a spent character budget). Treating those as transient fixed the
 * ten-minute skip, but with no pause at all every card that remounted during
 * the window sent its own request into the same refusal. The server's
 * `Retry-After` wins when it is shorter; manual requests always go out.
 */
const THROTTLE_DEFAULT_MS = 30_000;
const THROTTLE_MAX_MS = 60_000;
const THROTTLE_MESSAGES = new Set([
  "Too many requests",
  "Translation budget exceeded"
]);
let throttledUntil = 0;

type TranslationFailure = Error & { retryAfterMs?: number; status?: number };

const parseRetryAfterMs = (value: string | null): number | undefined => {
  if (!value) {
    return undefined;
  }

  const seconds = Number(value);

  if (Number.isFinite(seconds) && seconds >= 0) {
    return seconds * 1000;
  }

  const at = Date.parse(value);

  return Number.isNaN(at) ? undefined : Math.max(0, at - Date.now());
};

const noteThrottle = (error: unknown): void => {
  if (!(error instanceof Error)) {
    return;
  }

  const { retryAfterMs, status } = error as TranslationFailure;

  if (status !== 429 && !THROTTLE_MESSAGES.has(error.message)) {
    return;
  }

  const pauseMs = Math.min(
    THROTTLE_MAX_MS,
    retryAfterMs ?? THROTTLE_DEFAULT_MS
  );

  throttledUntil = Math.max(throttledUntil, Date.now() + pauseMs);
};

export type TranslationErrorKind =
  | "failed"
  | "offline"
  | "rate-limited"
  | "timeout";

const NETWORK_ERROR_PATTERN =
  /failed to fetch|networkerror|load failed|network request failed|offline/i;

const TIMEOUT_ERROR_PATTERN = /aborted|timed out/i;

export const classifyTranslationError = (
  error: unknown
): TranslationErrorKind => {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return "offline";
  }

  if (error instanceof DOMException && error.name === "AbortError") {
    return "timeout";
  }

  if (error instanceof Error) {
    const status = (error as TranslationFailure).status;

    if (status === 429 || THROTTLE_MESSAGES.has(error.message)) {
      return "rate-limited";
    }

    if (
      error.name === "AbortError" ||
      TIMEOUT_ERROR_PATTERN.test(error.message)
    ) {
      return "timeout";
    }

    if (
      error.name === "TypeError" ||
      NETWORK_ERROR_PATTERN.test(error.message)
    ) {
      return "offline";
    }
  }

  return "failed";
};

const isTranslationThrottled = (): boolean => Date.now() < throttledUntil;

export const getTranslationThrottleRemainingMs = (): number =>
  Math.max(0, throttledUntil - Date.now());

const rememberTranslationFailure = (cacheKey: string): void => {
  recentFailureAt.delete(cacheKey);

  if (recentFailureAt.size >= RECENT_FAILURE_LIMIT) {
    const oldest = recentFailureAt.keys().next().value;

    if (oldest !== undefined) {
      recentFailureAt.delete(oldest);
    }
  }

  recentFailureAt.set(cacheKey, Date.now());
};

const hasRecentTranslationFailure = (cacheKey: string): boolean => {
  const failedAt = recentFailureAt.get(cacheKey);

  if (failedAt === undefined) {
    return false;
  }

  if (Date.now() - failedAt >= RECENT_FAILURE_WINDOW_MS) {
    recentFailureAt.delete(cacheKey);
    return false;
  }

  return true;
};

/**
 * Texts the database did not have a moment ago. A post is looked up when it
 * comes near the screen and again when it is on it: the second time goes
 * straight to the function, which looks once more before it translates.
 */
const KNOWN_MISSING_MS = 5 * 60_000;
const KNOWN_MISSING_LIMIT = 500;
const missingUntil = new Map<string, number>();

const rememberMissingTranslation = (cacheKey: string): void => {
  if (missingUntil.size >= KNOWN_MISSING_LIMIT) {
    missingUntil.clear();
  }

  missingUntil.set(cacheKey, Date.now() + KNOWN_MISSING_MS);
};

const isKnownMissingTranslation = (cacheKey: string): boolean =>
  (missingUntil.get(cacheKey) ?? 0) > Date.now();

/** Test seam. */
export const resetRecentTranslationFailuresForTests = (): void => {
  missingUntil.clear();
  recentFailureAt.clear();
  throttledUntil = 0;
};

interface TranslationRequestOptions {
  /**
   * The reader asked for this translation. Bypasses the recent-failure skip
   * that keeps automatic requests from re-billing a known failure.
   */
  manual?: boolean;
  /**
   * Ask the server for a translation it already has, never for a new one.
   *
   * A prefetch uses this to warm the local cache for posts that are about to be
   * read. A miss costs a cache lookup instead of a billed model call, and the
   * post is translated normally once it is on screen.
   */
  cacheOnly?: boolean;
  confirmLanguage?: boolean;
  /**
   * First ~200 characters of the post this one replies to or quotes. The model
   * reads it only to make sense of a short comment ("yep", "this"); it is never
   * translated and never changes the request's cache key.
   */
  context?: string;
  immediate?: boolean;
  signal?: AbortSignal;
  timeoutMs?: number;
}

interface PostTranslationResult {
  sourceLocale: string | null;
  translatedContent: string;
}

interface BatchTranslateItem {
  confirmLanguage?: boolean;
  content: string;
  context?: string;
  id: string;
  targetLocale: Locale;
}

interface BatchTranslateResult {
  build?: string;
  error?: string;
  id: string;
  noTranslationNeeded?: boolean;
  /** Sent only for a cache-only request: no row exists yet, nothing was billed. */
  notCached?: boolean;
  sourceLocale?: string | null;
  translatedContent?: string;
}

interface BatchTranslateResponse {
  results: BatchTranslateResult[];
}

interface TranslatePostError {
  message?: string;
}

const MAX_CONCURRENT_BATCHES = 4;
const MAX_CONCURRENT_PREFETCH_BATCHES = 2;
/**
 * The first batch goes out at once: the reader is waiting on it. After that,
 * posts that scroll into view within this window share one request instead of
 * each paying for its own (one post per call used to be the norm while
 * scrolling, and every call counts against the Edge Function quota).
 */
const BATCH_COALESCE_MS = 200;
let batchCoalesceMs = BATCH_COALESCE_MS;
/**
 * What the database does not have waits this long for the misses of the next
 * lookups, and they share one function call. The first screen used to make two
 * and every stop while scrolling one more. The model needs seconds for a new
 * translation, so the wait is hardly seen.
 */
const MISS_COALESCE_MS = 500;
let missCoalesceMs = MISS_COALESCE_MS;

/** Test seam: queue tests that step one macrotask at a time pass 0. */
export const setTranslationBatchCoalesceMsForTests = (ms: number): void => {
  batchCoalesceMs = ms;
  missCoalesceMs = ms;
};
/** Kept in lockstep with the server's `MAX_BATCH_SIZE`; a contract test asserts it. */
export const BATCH_MAX_SIZE = 60;
/**
 * The first real batch is the one the reader is waiting on, so it goes out as
 * soon as a couple of visible posts are queued. Batching wider only moves the
 * same total work later; the rest of the feed still packs up to
 * `BATCH_MAX_SIZE`.
 */
export const FIRST_BATCH_MAX_SIZE = 3;
/** Prefetches are speculative, so they are capped well below a full batch. */
export const PREFETCH_BATCH_MAX_SIZE = 20;
const DEFAULT_TRANSLATION_TIMEOUT_MS = 30_000;
const BATCH_FETCH_TIMEOUT_MS = 30_000;
const NDJSON_CONTENT_TYPE = "application/x-ndjson";

const EMPTY_TRANSLATION: PostTranslationResult = {
  sourceLocale: null,
  translatedContent: ""
};

const memoryCache = new Map<string, CachedPostTranslation>();
const inflight = new Map<string, Promise<PostTranslationResult>>();
const pendingBatch = new Map<string, BatchTranslateItem>();
const batchResolvers = new Map<
  string,
  {
    reject: (error: Error) => void;
    resolve: (value: PostTranslationResult) => void;
  }
>();

/**
 * Prefetches live in their own queue so a burst of below-the-fold posts can
 * never delay the visible post the reader is waiting on, and so the
 * `cacheOnly` flag is always unambiguous per request.
 */
const pendingPrefetch = new Map<string, BatchTranslateItem>();
const prefetchResolvers = new Map<
  string,
  {
    reject: (error: Error) => void;
    resolve: (value: PostTranslationResult) => void;
  }
>();
const prefetchInflight = new Map<string, Promise<PostTranslationResult>>();

let activeBatchCount = 0;
let activePrefetchBatchCount = 0;
let batchTimer: ReturnType<typeof setTimeout> | null = null;
let prefetchTimer: ReturnType<typeof setTimeout> | null = null;
let hasFlushedFirstBatch = false;
const batchWaitQueue: Array<() => void> = [];
const prefetchWaitQueue: Array<() => void> = [];

const throwIfAborted = (signal?: AbortSignal) => {
  if (signal?.aborted) {
    throw new DOMException("Translation aborted", "AbortError");
  }
};

const raceWithAbort = (
  promise: Promise<PostTranslationResult>,
  signal?: AbortSignal
): Promise<PostTranslationResult> => {
  throwIfAborted(signal);

  if (!signal) {
    return promise;
  }

  return new Promise<PostTranslationResult>((resolve, reject) => {
    const onAbort = () => {
      reject(new DOMException("Translation aborted", "AbortError"));
    };

    signal.addEventListener("abort", onAbort, { once: true });

    promise.then(
      (value) => {
        signal.removeEventListener("abort", onAbort);
        resolve(value);
      },
      (error) => {
        signal.removeEventListener("abort", onAbort);
        reject(error);
      }
    );
  });
};

const withTimeout = (
  promise: Promise<PostTranslationResult>,
  timeoutMs: number
): Promise<PostTranslationResult> => {
  if (timeoutMs <= 0) {
    return promise;
  }

  return new Promise<PostTranslationResult>((resolve, reject) => {
    const timeoutId = setTimeout(() => {
      reject(new Error("Translation timed out"));
    }, timeoutMs);

    promise.then(
      (value) => {
        clearTimeout(timeoutId);
        resolve(value);
      },
      (error) => {
        clearTimeout(timeoutId);
        reject(error);
      }
    );
  });
};

const buildHeaders = (): Record<string, string> => {
  const headers: Record<string, string> = {
    // Opting into NDJSON lets the server flush each translation as soon as it
    // is ready instead of holding cache hits behind the slowest item.
    Accept: `${NDJSON_CONTENT_TYPE}, application/json`,
    "Content-Type": "application/json"
  };
  const supabaseConfig = getSupabaseConfig();

  if (supabaseConfig) {
    headers.Authorization = `Bearer ${supabaseConfig.anonKey}`;
    headers.apikey = supabaseConfig.anonKey;
  }

  return headers;
};

const getEndpoint = (): string => getTranslateFunctionUrl() ?? "/api/translate";

/**
 * A "no translation needed" verdict is only evidence when it carries a reason:
 * the server named the reader's language, or the content has no prose a
 * translation could rewrite (handles, brands, amounts). A skip with no language
 * on foreign prose is what a provider echo and a stale gate verdict look like,
 * and honouring one pins the post to the manual "Translate" button for good: the
 * row is reserved, no request is ever made, and a click asks the same cache
 * again. Those runs are failures — worth a retry, never a verdict.
 */
const isUntrustworthySkipVerdict = (
  content: string,
  locale: Locale,
  sourceLocale: string | null | undefined
): boolean =>
  normalizeSourceLocale(sourceLocale) === null &&
  shouldTranslatePostContent(content, locale) &&
  isProseLikePostContent(content);

const normalizeCachedEntry = (
  entry: CachedPostTranslation,
  trimmedContent: string,
  locale: Locale
): CachedPostTranslation | null => {
  if (entry.noTranslationNeeded) {
    return {
      noTranslationNeeded: true,
      sourceLocale: entry.sourceLocale,
      translatedContent: ""
    };
  }

  const translatedContent = normalizeTranslatedContent(entry.translatedContent);

  // A stored "translation" that is the source text is not a translation, so it
  // must neither be rendered as one nor counted as a skip verdict.
  if (isTranslationEqualToSource(translatedContent, trimmedContent)) {
    return null;
  }

  // Rows written while unicode dash lists were unwrapped into one paragraph.
  if (hasCollapsedListLines(translatedContent, trimmedContent)) {
    return null;
  }

  // Rows written before a glued sentence boundary was repaired render as one
  // broken sentence ("…bilen var mı?Bu kuşun…"), so the post is translated
  // again instead of serving them.
  if (hasGluedSentences(translatedContent)) {
    return null;
  }

  // Rows that kept a paragraph in the source language render as a post that is
  // half translated under a "translated" label. Drop them so the post is
  // translated again instead.
  if (hasUntranslatedProse(translatedContent, trimmedContent, locale)) {
    return null;
  }

  return {
    noTranslationNeeded: false,
    sourceLocale: entry.sourceLocale,
    translatedContent
  };
};

const readCachedTranslation = (
  content: string,
  locale: Locale
): CachedPostTranslation | null => {
  const trimmed = content.trim();

  if (!trimmed) {
    return null;
  }

  const cacheKey = getTranslationCacheKey(trimmed, locale);
  const memoryHit = memoryCache.get(cacheKey);
  const persistentHit = memoryHit
    ? null
    : readPersistentPostTranslation(trimmed, locale);
  const normalized = memoryHit
    ? memoryHit
    : persistentHit
      ? normalizeCachedEntry(persistentHit, trimmed, locale)
      : null;

  if (!normalized) {
    const seeded = readServerViewSeededTranslation(trimmed, locale);

    if (!seeded) {
      return null;
    }

    const seededEntry: CachedPostTranslation = {
      noTranslationNeeded: false,
      sourceLocale: null,
      translatedContent: normalizeTranslatedContent(seeded)
    };
    memoryCache.set(cacheKey, seededEntry);
    return seededEntry;
  }

  // A skip recorded by the old two-word gate must not keep a foreign post from
  // being translated, and must not surface as "already in your language".
  if (
    normalized.noTranslationNeeded &&
    shouldTranslatePostContent(trimmed, locale) &&
    // A skip verdict on a list of handles, brands and amounts is the right
    // answer and must survive the reload; only prose that should have been
    // translated is re-checked.
    isProseLikePostContent(trimmed)
  ) {
    memoryCache.delete(cacheKey);
    return null;
  }

  if (!memoryHit) {
    memoryCache.set(cacheKey, normalized);
  }

  return normalized;
};

const storeCachedTranslation = (
  content: string,
  locale: Locale,
  translatedContent: string,
  sourceLocale: string | null
) => {
  const trimmed = content.trim();
  const normalizedTranslation = normalizeTranslatedContent(translatedContent);
  // Content the provider returned unchanged is already in the reader's
  // language. Remembering that verdict is what keeps it from being requested
  // again on every session.
  const noTranslationNeeded = isTranslationEqualToSource(
    normalizedTranslation,
    trimmed
  );

  // An echo on foreign prose is a failed run, not a skip: storing it would
  // record "already in your language" for a post nobody translated.
  if (
    noTranslationNeeded &&
    isUntrustworthySkipVerdict(trimmed, locale, sourceLocale)
  ) {
    return;
  }

  const cachedValue: CachedPostTranslation = {
    noTranslationNeeded,
    sourceLocale,
    translatedContent: noTranslationNeeded ? "" : normalizedTranslation
  };

  memoryCache.set(getTranslationCacheKey(trimmed, locale), cachedValue);
  writePersistentPostTranslation(trimmed, locale, cachedValue);
};

interface BatchChannel {
  inflight: Map<string, Promise<PostTranslationResult>>;
  resolvers: Map<
    string,
    {
      reject: (error: Error) => void;
      resolve: (value: PostTranslationResult) => void;
    }
  >;
}

const fullChannel: BatchChannel = { inflight, resolvers: batchResolvers };

const prefetchChannel: BatchChannel = {
  inflight: prefetchInflight,
  resolvers: prefetchResolvers
};

const acquireBatchSlot = async (priority = false) => {
  const limit = priority ? MAX_CONCURRENT_BATCHES + 1 : MAX_CONCURRENT_BATCHES;

  if (activeBatchCount < limit) {
    activeBatchCount += 1;
    return;
  }

  await new Promise<void>((resolve) => {
    if (priority) {
      batchWaitQueue.unshift(resolve);
    } else {
      batchWaitQueue.push(resolve);
    }
  });
  activeBatchCount += 1;
};

const releaseBatchSlot = () => {
  activeBatchCount = Math.max(0, activeBatchCount - 1);
  const next = batchWaitQueue.shift();

  if (next) {
    next();
  }
};

const acquirePrefetchSlot = async () => {
  if (activePrefetchBatchCount < MAX_CONCURRENT_PREFETCH_BATCHES) {
    activePrefetchBatchCount += 1;
    return;
  }

  await new Promise<void>((resolve) => {
    prefetchWaitQueue.push(resolve);
  });
  activePrefetchBatchCount += 1;
};

const releasePrefetchSlot = () => {
  activePrefetchBatchCount = Math.max(0, activePrefetchBatchCount - 1);
  const next = prefetchWaitQueue.shift();

  if (next) {
    next();
  }
};

const fetchTranslationResults = async (
  items: BatchTranslateItem[],
  onResult: (result: BatchTranslateResult) => void,
  signal?: AbortSignal,
  cacheOnly = false
): Promise<void> => {
  const response = await fetch(getEndpoint(), {
    body: JSON.stringify(cacheOnly ? { cacheOnly: true, items } : { items }),
    headers: buildHeaders(),
    method: "POST",
    ...(cacheOnly ? { priority: "low" as const } : {}),
    signal
  });

  if (!response.ok) {
    const error = (await response
      .json()
      .catch(() => null)) as TranslatePostError | null;
    const failure = new Error(
      error?.message ?? "Translation failed"
    ) as TranslationFailure;
    failure.status = response.status;
    failure.retryAfterMs = parseRetryAfterMs(
      response.headers.get("retry-after")
    );
    throw failure;
  }

  const isNdjson = response.headers
    .get("content-type")
    ?.includes(NDJSON_CONTENT_TYPE);

  if (!isNdjson) {
    const data = (await response.json()) as BatchTranslateResponse;

    for (const result of data.results ?? []) {
      onResult(result);
    }

    return;
  }

  const emitLine = (line: string) => {
    try {
      onResult(JSON.parse(line) as BatchTranslateResult);
    } catch {
      // A malformed line only loses its own item; the caller fails it below.
    }
  };

  // Streaming is the whole point, but a runtime without a readable body still
  // has to get its results out of the same NDJSON payload.
  if (!response.body) {
    for (const line of (await response.text()).split("\n")) {
      if (line.trim()) {
        emitLine(line.trim());
      }
    }

    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  const drain = (chunk: string) => {
    buffer += chunk;

    let newlineIndex = buffer.indexOf("\n");

    while (newlineIndex !== -1) {
      const line = buffer.slice(0, newlineIndex).trim();
      buffer = buffer.slice(newlineIndex + 1);

      if (line) {
        emitLine(line);
      }

      newlineIndex = buffer.indexOf("\n");
    }
  };

  for (;;) {
    const { done, value } = await reader.read();

    if (done) {
      break;
    }

    drain(decoder.decode(value, { stream: true }));
  }

  drain(decoder.decode());

  const tail = buffer.trim();

  if (tail) {
    emitLine(tail);
  }
};

interface WaitingMisses {
  items: BatchTranslateItem[];
  onResult: (result: BatchTranslateResult) => void;
  reject: (error: unknown) => void;
  resolve: () => void;
}

const waitingMisses: WaitingMisses[] = [];
let missTimer: ReturnType<typeof setTimeout> | null = null;

const sendWaitingMisses = (): void => {
  if (missTimer) {
    clearTimeout(missTimer);
    missTimer = null;
  }

  // As many lookups as fit into one call; the rest leaves with the next.
  let size = 0;
  const count = waitingMisses.findIndex(({ items }) => {
    size += items.length;
    return size > BATCH_MAX_SIZE;
  });
  const sent = waitingMisses.splice(
    0,
    count > 0 ? count : waitingMisses.length
  );
  const items = [
    ...new Map(
      sent.flatMap((entry) => entry.items).map((item) => [item.id, item])
    ).values()
  ];
  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    BATCH_FETCH_TIMEOUT_MS
  );

  void fetchTranslationResults(
    items,
    (result) => {
      for (const { onResult } of sent) {
        onResult(result);
      }
    },
    controller.signal
  )
    .then(
      () => {
        for (const { resolve } of sent) {
          resolve();
        }
      },
      (error: unknown) => {
        for (const { reject } of sent) {
          reject(error);
        }
      }
    )
    .finally(() => clearTimeout(timeoutId));

  if (waitingMisses.length > 0) {
    sendWaitingMisses();
  }
};

/** Sends these with the misses of the lookups that end around the same time. */
const translateMisses = (
  items: BatchTranslateItem[],
  onResult: (result: BatchTranslateResult) => void
): Promise<void> =>
  new Promise((resolve, reject) => {
    waitingMisses.push({ items, onResult, reject, resolve });
    missTimer ??= setTimeout(sendWaitingMisses, missCoalesceMs);
  });

const settleBatchItem = (
  channel: BatchChannel,
  content: string,
  locale: Locale,
  result: PostTranslationResult | null,
  error?: Error
) => {
  const cacheKey = getTranslationCacheKey(content, locale);
  const resolver = channel.resolvers.get(cacheKey);

  // An empty translation is "no row server-side", not a translation: writing it
  // would record a skip verdict for a post that has simply not been read yet.
  if (result?.translatedContent) {
    storeCachedTranslation(
      content,
      locale,
      result.translatedContent,
      result.sourceLocale
    );

    // If a cache-only prefetch landed before an identical full request flushed,
    // settle the queued full request immediately and save the extra round trip.
    if (channel === prefetchChannel) {
      const requestId = getTranslationRequestId(content, locale);

      if (pendingBatch.delete(requestId)) {
        const queuedResolver = fullChannel.resolvers.get(cacheKey);

        if (queuedResolver) {
          fullChannel.resolvers.delete(cacheKey);
          fullChannel.inflight.delete(cacheKey);
          queuedResolver.resolve(result);
        }
      }
    }
  }

  if (!resolver) {
    return;
  }

  channel.resolvers.delete(cacheKey);
  channel.inflight.delete(cacheKey);

  if (result) {
    resolver.resolve(result);
    return;
  }

  resolver.reject(error ?? new Error("Translation failed"));
};

/**
 * Answers what it can from stored rows (a database read, not an Edge Function
 * call) and returns the items still to send. Null when the lookup could not
 * run, so the caller falls back to the function for the whole batch.
 *
 * A reader's "translate anyway" (`confirmLanguage`) skips the lookup: the
 * function bypasses its language gate for it.
 */
const applyStoredTranslations = async (
  items: BatchTranslateItem[],
  applyResult: (result: BatchTranslateResult) => void,
  signal: AbortSignal
): Promise<BatchTranslateItem[] | null> => {
  if (!isStoredTranslationLookupAvailable()) {
    return null;
  }

  const eligibleByLocale = new Map<Locale, BatchTranslateItem[]>();
  const misses: BatchTranslateItem[] = [];

  for (const item of items) {
    if (
      item.confirmLanguage ||
      isKnownMissingTranslation(
        getTranslationCacheKey(item.content, item.targetLocale)
      ) ||
      !canLookUpStoredTranslation(item.content, item.targetLocale)
    ) {
      misses.push(item);
      continue;
    }

    const group = eligibleByLocale.get(item.targetLocale) ?? [];
    group.push(item);
    eligibleByLocale.set(item.targetLocale, group);
  }

  try {
    const lookups = await Promise.all(
      [...eligibleByLocale].map(async ([locale, group]) => ({
        group,
        locale,
        rows: await lookupStoredTranslations(
          group.map((item) => item.content),
          locale,
          signal,
          undefined,
          requestTranslationsWithViews
        )
      }))
    );

    for (const { group, locale, rows } of lookups) {
      for (const item of group) {
        const row = pickUsableStoredTranslation(
          rows.get(item.content),
          item.content,
          locale
        );

        if (!row) {
          rememberMissingTranslation(
            getTranslationCacheKey(item.content, item.targetLocale)
          );
          misses.push(item);
          continue;
        }

        applyResult({
          id: item.id,
          noTranslationNeeded: row.isNoop,
          sourceLocale: row.sourceLocale,
          translatedContent: row.translatedContent
        });
      }
    }
  } catch {
    if (signal.aborted) {
      throw new Error("Translation timed out");
    }

    return null;
  }

  return misses;
};

const executeBatch = async (
  items: BatchTranslateItem[],
  channel: BatchChannel,
  cacheOnly: boolean,
  priority = false
) => {
  if (cacheOnly) {
    await acquirePrefetchSlot();
  } else {
    await acquireBatchSlot(priority);
  }

  const controller = new AbortController();
  const fetchTimeoutId = setTimeout(() => {
    controller.abort();
  }, BATCH_FETCH_TIMEOUT_MS);
  const itemById = new Map(items.map((item) => [item.id, item]));
  const settledIds = new Set<string>();

  const settle = (
    item: BatchTranslateItem,
    result: PostTranslationResult | null,
    error?: Error
  ) => settleBatchItem(channel, item.content, item.targetLocale, result, error);

  const applyResult = (result: BatchTranslateResult) => {
    const item = itemById.get(result.id);

    if (!item || settledIds.has(result.id)) {
      return;
    }

    settledIds.add(result.id);
    noteTranslationPipelineVersion(result.build);

    // A prefetch that found nothing is not a failure and not a verdict: the
    // post is translated normally the moment it scrolls into view.
    if (result.notCached) {
      settle(item, EMPTY_TRANSLATION);
      return;
    }

    // Gated content comes back without a translation; the source content is the
    // result. A verdict that names no language is only accepted when there is
    // no prose to translate, and only then is it cached as a skip.
    if (result.noTranslationNeeded) {
      if (
        isUntrustworthySkipVerdict(
          item.content,
          item.targetLocale,
          result.sourceLocale
        )
      ) {
        settle(item, null, new Error("Translation not produced"));
        return;
      }

      settle(item, {
        sourceLocale: normalizeSourceLocale(result.sourceLocale),
        translatedContent: item.content
      });
      return;
    }

    // Provider output is normalized here so the first paint matches what a later
    // cache read would render.
    const translatedContent = result.translatedContent
      ? normalizeTranslatedContent(result.translatedContent).trim()
      : "";

    // The server gates same-language content before it reaches the provider, so
    // a translation that still reads as the source produced nothing — a
    // degraded run, or the model punting on a proper-noun-heavy headline.
    // Rendering it as a translation showed English posts behind a "translated"
    // label, and counting it as a skip verdict showed them as "already in your
    // language"; fail instead so the original text stays put and a retry is
    // possible.
    if (
      !translatedContent ||
      isTranslationEqualToSource(translatedContent, item.content)
    ) {
      // Nothing to change: a list of handles, brands and amounts is readable as
      // it stands. Failing here showed "Translation failed" on such a post and
      // hid the text behind a retry.
      if (
        translatedContent &&
        !isProseLikePostContent(item.content) &&
        isTranslationEqualToSource(translatedContent, item.content)
      ) {
        settle(item, {
          sourceLocale: null,
          translatedContent: item.content
        });
        return;
      }

      settle(item, null, new Error(result.error ?? "Translation failed"));
      return;
    }

    // A response that kept a paragraph in the source language is not a
    // translation: rendering it showed a post that was half translated under a
    // "translated from English" label. Fail instead, so the original text stays
    // put and a retry can still produce a clean one.
    if (
      hasUntranslatedProse(translatedContent, item.content, item.targetLocale)
    ) {
      settle(
        item,
        null,
        new Error("Translation came back partly untranslated")
      );
      return;
    }

    settle(item, {
      sourceLocale: normalizeSourceLocale(result.sourceLocale),
      translatedContent
    });
  };

  try {
    const misses = await applyStoredTranslations(
      items,
      applyResult,
      controller.signal
    );

    if (misses === null) {
      // The lookup failed: let the function answer, as before.
      await fetchTranslationResults(
        items,
        applyResult,
        controller.signal,
        cacheOnly
      );
    } else if (cacheOnly) {
      // A prefetch never pays: what the database does not have is translated
      // once the post is on screen.
      for (const item of misses) {
        applyResult({ id: item.id, notCached: true });
      }
    } else if (misses.length > 0 && priority) {
      // The reader tapped "translate" and is waiting for this one.
      await fetchTranslationResults(misses, applyResult, controller.signal);
    } else if (misses.length > 0) {
      await translateMisses(misses, applyResult);
    }

    for (const item of items) {
      if (!settledIds.has(item.id)) {
        settle(item, null, new Error("Translation failed"));
      }
    }
  } catch (error) {
    const isAbort =
      (error instanceof DOMException && error.name === "AbortError") ||
      (error instanceof Error && /aborted|timed out/i.test(error.message));
    const normalizedError = isAbort
      ? new Error("Translation timed out")
      : error instanceof Error
        ? error
        : new Error("Translation failed");

    for (const item of items) {
      if (!settledIds.has(item.id)) {
        settle(item, null, normalizedError);
      }
    }
  } finally {
    clearTimeout(fetchTimeoutId);

    if (cacheOnly) {
      releasePrefetchSlot();
    } else {
      releaseBatchSlot();
    }
  }
};

const flushBatch = () => {
  batchTimer = null;

  if (!pendingBatch.size) {
    return;
  }

  // The reader is waiting on this one, so the first batch goes out narrow and
  // comes back sooner. Every later batch packs up to the full limit.
  const limit = hasFlushedFirstBatch ? BATCH_MAX_SIZE : FIRST_BATCH_MAX_SIZE;
  hasFlushedFirstBatch = true;

  const items = [...pendingBatch.values()].slice(0, limit);

  for (const item of items) {
    pendingBatch.delete(item.id);
  }

  void executeBatch(items, fullChannel, false);

  if (pendingBatch.size > 0) {
    batchTimer = setTimeout(flushBatch, 0);
  }
};

const flushPrefetchBatch = () => {
  prefetchTimer = null;

  if (!pendingPrefetch.size) {
    return;
  }

  const items = [...pendingPrefetch.values()].slice(0, PREFETCH_BATCH_MAX_SIZE);

  for (const item of items) {
    pendingPrefetch.delete(item.id);
  }

  void executeBatch(items, prefetchChannel, true);

  if (pendingPrefetch.size > 0) {
    prefetchTimer = setTimeout(flushPrefetchBatch, 0);
  }
};

const scheduleBatchFlush = (immediate: boolean) => {
  if (immediate) {
    if (batchTimer) {
      clearTimeout(batchTimer);
      batchTimer = null;
    }

    flushBatch();
    return;
  }

  if (batchTimer) {
    return;
  }

  batchTimer = setTimeout(
    flushBatch,
    hasFlushedFirstBatch ? batchCoalesceMs : 0
  );
};

const schedulePrefetchFlush = () => {
  if (prefetchTimer) {
    return;
  }

  prefetchTimer = setTimeout(flushPrefetchBatch, batchCoalesceMs);
};

const createInflightPromise = (
  content: string,
  locale: Locale,
  immediate: boolean,
  confirmLanguage: boolean,
  context?: string,
  manual = false
): Promise<PostTranslationResult> => {
  const cacheKey = getTranslationCacheKey(content, locale);
  const requestId = getTranslationRequestId(content, locale);
  const item: BatchTranslateItem = {
    content,
    id: requestId,
    targetLocale: locale,
    ...(confirmLanguage ? { confirmLanguage: true } : {}),
    ...(context ? { context } : {})
  };

  const promise = new Promise<PostTranslationResult>((resolve, reject) => {
    batchResolvers.set(cacheKey, { reject, resolve });

    // Reader-triggered manual translate/retry runs on a dedicated priority
    // fast-lane so it never queues behind background feed auto-translations.
    if (manual) {
      void executeBatch([item], fullChannel, false, true);
      return;
    }

    pendingBatch.set(requestId, item);

    if (pendingBatch.size >= BATCH_MAX_SIZE) {
      scheduleBatchFlush(true);
      return;
    }

    scheduleBatchFlush(immediate);
  });

  inflight.set(cacheKey, promise);

  const clearInflight = () => {
    if (inflight.get(cacheKey) === promise) {
      inflight.delete(cacheKey);
    }
  };

  // `then` with both handlers (rather than `finally`) keeps a rejected batch
  // from surfacing as an unhandled rejection through the derived promise.
  promise.then(clearInflight, clearInflight);

  return promise;
};

const createPrefetchPromise = (
  content: string,
  locale: Locale
): Promise<PostTranslationResult> => {
  const cacheKey = getTranslationCacheKey(content, locale);
  const requestId = getTranslationRequestId(content, locale);

  const promise = new Promise<PostTranslationResult>((resolve, reject) => {
    prefetchResolvers.set(cacheKey, { reject, resolve });
    pendingPrefetch.set(requestId, {
      content,
      id: requestId,
      targetLocale: locale
    });

    schedulePrefetchFlush();
  });

  prefetchInflight.set(cacheKey, promise);

  const clearInflight = () => {
    if (prefetchInflight.get(cacheKey) === promise) {
      prefetchInflight.delete(cacheKey);
    }
  };

  promise.then(clearInflight, clearInflight);

  return promise;
};

const requestPrefetchTranslationReady = (
  content: string,
  locale: Locale,
  options: TranslationRequestOptions
): Promise<PostTranslationResult> => {
  const cached = readCachedTranslation(content, locale);

  if (cached) {
    return Promise.resolve({
      sourceLocale: cached.sourceLocale,
      translatedContent: cached.noTranslationNeeded
        ? content
        : cached.translatedContent
    });
  }

  const cacheKey = getTranslationCacheKey(content, locale);
  const promise =
    prefetchInflight.get(cacheKey) ?? createPrefetchPromise(content, locale);
  const timeoutMs = options.timeoutMs ?? DEFAULT_TRANSLATION_TIMEOUT_MS;

  return raceWithAbort(withTimeout(promise, timeoutMs), options.signal);
};

const requestPrefetchTranslation = (
  content: string,
  locale: Locale,
  options: TranslationRequestOptions
): Promise<PostTranslationResult> => {
  if (!isTranslationCacheHydrated()) {
    return whenTranslationCacheHydrated().then(() => {
      throwIfAborted(options.signal);
      return requestPrefetchTranslationReady(content, locale, options);
    });
  }

  return requestPrefetchTranslationReady(content, locale, options);
};

/**
 * Warms the local cache for a post the reader has not reached yet.
 *
 * Resolves `true` only when a translation became available, so the caller can
 * swap the body without ever waiting on it. A miss is free: the request carries
 * `cacheOnly`, so the server answers from `post_translations` and never calls
 * the model.
 */
export const prefetchPostTranslation = async (
  content: string,
  locale: Locale
): Promise<boolean> => {
  const trimmed = content.trim();

  if (!trimmed) {
    return false;
  }

  try {
    await requestPrefetchTranslation(trimmed, locale, { timeoutMs: 8_000 });
  } catch {
    return false;
  }

  return readCachedTranslation(trimmed, locale) !== null;
};

/**
 * Drops a prefetch whose post scrolled away before the reply arrived, so a fast
 * scroll through the feed does not spend lookups on posts nobody stopped at.
 */
export const cancelPostTranslationPrefetch = (
  content: string,
  locale: Locale
): void => {
  const trimmed = content.trim();

  if (!trimmed) {
    return;
  }

  const cacheKey = getTranslationCacheKey(trimmed, locale);
  const requestId = getTranslationRequestId(trimmed, locale);

  pendingPrefetch.delete(requestId);

  const resolver = prefetchResolvers.get(cacheKey);

  prefetchResolvers.delete(cacheKey);
  prefetchInflight.delete(cacheKey);
  resolver?.resolve(EMPTY_TRANSLATION);
};

const requestPostTranslationReady = (
  trimmed: string,
  locale: Locale,
  options: TranslationRequestOptions
): Promise<PostTranslationResult> => {
  const cached = readCachedTranslation(trimmed, locale);

  if (cached) {
    return Promise.resolve({
      sourceLocale: cached.sourceLocale,
      translatedContent: cached.noTranslationNeeded
        ? trimmed
        : cached.translatedContent
    });
  }

  const cacheKey = getTranslationCacheKey(trimmed, locale);
  const requestId = getTranslationRequestId(trimmed, locale);
  const existing = inflight.get(cacheKey);

  if (!existing && !options.manual && hasRecentTranslationFailure(cacheKey)) {
    return Promise.reject(new Error("Translation recently failed"));
  }

  if (!existing && !options.manual && isTranslationThrottled()) {
    return Promise.reject(new Error("Too many requests"));
  }

  if (existing) {
    const pending = pendingBatch.get(requestId);

    if (pending) {
      if (options.confirmLanguage) {
        pending.confirmLanguage = true;
      }

      if (options.manual) {
        pendingBatch.delete(requestId);
        void executeBatch([pending], fullChannel, false, true);
      } else if (options.immediate) {
        scheduleBatchFlush(true);
      }
    }
  }

  const promise =
    existing ??
    createInflightPromise(
      trimmed,
      locale,
      Boolean(options.immediate),
      Boolean(options.confirmLanguage),
      options.context,
      Boolean(options.manual)
    );

  if (!existing) {
    promise.then(
      () => {
        recentFailureAt.delete(cacheKey);
      },
      (error: unknown) => {
        noteThrottle(error);

        if (!isTransientTranslationError(error)) {
          rememberTranslationFailure(cacheKey);
        }
      }
    );
  }

  const timeoutMs = options.timeoutMs ?? DEFAULT_TRANSLATION_TIMEOUT_MS;
  const timedPromise = withTimeout(promise, timeoutMs).catch(
    (error: unknown) => {
      const isTimeout =
        error instanceof Error &&
        (error.message === "Translation timed out" ||
          error.name === "AbortError");

      if (isTimeout) {
        pendingBatch.delete(requestId);

        if (inflight.get(cacheKey) === promise) {
          inflight.delete(cacheKey);
        }

        const resolver = batchResolvers.get(cacheKey);
        batchResolvers.delete(cacheKey);
        resolver?.reject(
          error instanceof Error ? error : new Error("Translation timed out")
        );
      }

      throw error;
    }
  );

  return raceWithAbort(timedPromise, options.signal);
};

export const requestPostTranslation = (
  content: string,
  locale: Locale,
  options: TranslationRequestOptions = {}
): Promise<PostTranslationResult> => {
  throwIfAborted(options.signal);

  const trimmed = content.trim();

  if (!trimmed) {
    return Promise.reject(new Error("Post content is empty"));
  }

  if (options.cacheOnly) {
    return requestPrefetchTranslation(trimmed, locale, options);
  }

  if (!isTranslationCacheHydrated()) {
    return whenTranslationCacheHydrated().then(() => {
      throwIfAborted(options.signal);
      return requestPostTranslationReady(trimmed, locale, options);
    });
  }

  return requestPostTranslationReady(trimmed, locale, options);
};

export const subscribePostTranslationCache = (
  content: string,
  locale: Locale,
  listener: () => void
): (() => void) => {
  const trimmed = content.trim();

  if (!trimmed) {
    return () => undefined;
  }

  return subscribePersistentPostTranslation(trimmed, locale, listener);
};

export const readCachedPostTranslation = (
  content: string,
  locale: Locale
): string | null => {
  const cached = readCachedTranslation(content, locale);

  return cached && !cached.noTranslationNeeded
    ? cached.translatedContent
    : null;
};

export const readCachedPostTranslationSourceLocale = (
  content: string,
  locale: Locale
): string | null =>
  readCachedTranslation(content, locale)?.sourceLocale ?? null;

/** True when a previous run established the content needs no translation. */
export const isPostTranslationSkipped = (
  content: string,
  locale: Locale
): boolean =>
  readCachedTranslation(content, locale)?.noTranslationNeeded === true;
