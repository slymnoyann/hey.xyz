import { createClient } from "npm:@supabase/supabase-js@2.49.8";
import {
  clientIpFromRequest,
  consumeEdgeRateBudget,
  consumeEdgeRateLimit,
  hashRateLimitKeyPart,
  rateLimitedJsonResponse,
  TRANSLATE_CACHE_ONLY_RATE_LIMIT,
  TRANSLATE_IP_CHAR_BUDGET,
  TRANSLATE_IP_CHAR_BUDGET_WINDOW_SECONDS,
  TRANSLATE_RATE_LIMIT,
  TRANSLATE_RATE_WINDOW_SECONDS,
  TRANSLATE_ZH_GLOBAL_CHAR_BUDGET_PER_HOUR,
  TRANSLATE_ZH_IP_CHAR_BUDGET,
  TRANSLATE_ZH_MAX_CONTENT_LENGTH
} from "../_shared/edgeRateLimit.ts";
import {
  DEEPSEEK_TIMEOUT_MS,
  MAX_BATCH_SIZE,
  MAX_CONTENT_LENGTH,
  MAX_DEEPSEEK_CONCURRENCY
} from "../_shared/translationConstants.ts";
import {
  buildTranslationSystemPrompt,
  buildTranslationUserMessage,
  groupPackableTranslationJobs,
  hasCollapsedListLines,
  hasGluedSentences,
  hasLegacyFalseBareDomain,
  hasUntranslatedProse,
  isProseLikeContent,
  isTranslationEqualToSource,
  LEGACY_TRANSLATION_CACHE_VERSIONS,
  logTranslationUsage,
  parseTranslationResponse,
  prepareSourceContent,
  resolveMaxTokens,
  TRANSLATION_PIPELINE_VERSION,
  type TranslationJobExtra,
  translatePackedPreservingStructure,
  translatePreservingStructure,
  withLegacyTranslationCacheVersion
} from "../_shared/translationCore.ts";
import {
  detectConfidentSourceLocale,
  getTranslationGateVerdict
} from "../_shared/translationGate.ts";
import { collectSourceTypos } from "../_shared/translationTypos.ts";

const DEEPSEEK_API_URL = "https://api.deepseek.com/chat/completions";
const DEFAULT_DEEPSEEK_MODEL = "deepseek-v4-flash";
const NDJSON_CONTENT_TYPE = "application/x-ndjson";

/**
 * Rows only count when they agree with the gate. Groups are built exclusively
 * from content the gate vetted as foreign prose, so an `is_noop` row for that
 * content is impossible — builds that labelled a source-echo as "already in the
 * reader's language" wrote those, and serving them pinned English posts to a
 * false "in your language" label. Same for rows whose stored translation is
 * just the source text with an entity spelled differently. Same again for rows
 * that kept some paragraphs in the source language: they render as a post that
 * is half translated, which no reader asked for. Same for rows that joined
 * list lines this pipeline now keeps. Same for rows that kept a glued sentence
 * boundary (`…mı?Bu kuşun…`), which render as one broken sentence.
 * Re-translate all of them.
 *
 * A row written before the typo rule is re-translated when its source carries a
 * known typo: "BRAKING NEWS" was read as vehicle brakes, and the stored sentence
 * differs from the source in a way no check can see. Rows for clean sources are
 * left alone, so one prompt change does not re-pay for the whole corpus.
 */
const isStaleTranslationRow = (
  row: CachedTranslationRow,
  content: string,
  targetLocale: string
): boolean =>
  // A "no translation needed" row is trusted only from the pipeline that wrote
  // it: older pipelines stored noops a stricter gate would now refuse.
  row.isNoop
    ? row.pipelineVersion !== TRANSLATION_PIPELINE_VERSION
    : isTranslationEqualToSource(row.translatedContent, content) ||
      hasUntranslatedProse(row.translatedContent, content, targetLocale) ||
      hasCollapsedListLines(row.translatedContent, content) ||
      hasGluedSentences(row.translatedContent) ||
      (row.pipelineVersion !== TRANSLATION_PIPELINE_VERSION &&
        (collectSourceTypos(content).length > 0 ||
          hasLegacyFalseBareDomain(content)));

/**
 * Whether a fresh translation may be written to the cache. It is the read-side
 * staleness test applied before the write: a row the next reader would refuse
 * (half untranslated, list lines joined, sentences glued) used to be stored
 * anyway by the packed path, and then every later reader of that post paid for
 * the same translation again because the stored row never passed the read.
 */
const isCacheableTranslation = (
  translatedContent: string,
  content: string,
  targetLocale: string
): boolean =>
  !hasUntranslatedProse(translatedContent, content, targetLocale) &&
  !hasCollapsedListLines(translatedContent, content) &&
  !hasGluedSentences(translatedContent);

/**
 * The gate already established this content is not in the reader's language, so
 * a provider response that still reads as the source produced nothing: a
 * degraded run, or the model punting on a proper-noun-heavy headline. Report a
 * failure instead of caching it, so neither "no translation needed" nor a bogus
 * translation can reach the reader.
 */
const SOURCE_ECHO_ERROR = "Translation returned the source text";
const PARTLY_UNTRANSLATED_ERROR = "Translation came back partly untranslated";

const toSourceEchoOutcome = (): TranslationOutcome => ({
  cached: false,
  error: SOURCE_ECHO_ERROR
});

/**
 * An echo is worth telling the reader about only when the model names their
 * language and the strict gate agrees. Any other copy of the source is a
 * failed run, not "already in your language".
 */
const toEchoOutcome = (
  content: string,
  targetLocale: string,
  sourceLocale: string | null
): TranslationOutcome => {
  // A list of handles, brands and amounts has no prose to translate, so the
  // echo is the correct answer. Reporting it as an error showed "Translation
  // failed" on a post that was already readable.
  if (!isProseLikeContent(content)) {
    return {
      cached: false,
      noTranslationNeeded: true,
      sourceLocale: null,
      translatedContent: ""
    };
  }

  const verdict = getTranslationGateVerdict(content, targetLocale);

  if (sourceLocale === targetLocale && verdict?.reason === "same-language") {
    return {
      cached: false,
      noTranslationNeeded: true,
      sourceLocale,
      translatedContent: ""
    };
  }

  /**
   * Malay and Indonesian share their function words, so the gate refuses to
   * pick one on purpose (`detectPostContentLanguage`). That silence must not
   * turn the model's honest "this is already Malay" into a failed translation:
   * for this pair only, the model's own label is the evidence the gate cannot
   * produce. Every other locale still needs the gate to agree.
   */
  if (
    sourceLocale === targetLocale &&
    (targetLocale === "ms" || targetLocale === "id")
  ) {
    return {
      cached: false,
      noTranslationNeeded: true,
      sourceLocale,
      translatedContent: ""
    };
  }

  return toSourceEchoOutcome();
};

const LOCALE_LANGUAGE_NAMES: Record<string, string> = {
  de: "German",
  en: "English",
  es: "Spanish",
  fr: "French",
  id: "Indonesian",
  ja: "Japanese",
  ms: "Malay",
  ru: "Russian",
  ta: "Tamil",
  tr: "Turkish",
  uk: "Ukrainian",
  vi: "Vietnamese",
  zh: "Chinese"
};

const corsHeaders = {
  "Access-Control-Allow-Headers":
    "accept, authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Origin": "*"
};

type TranslationStage = "primary" | "repair" | "split";

interface TranslateItem {
  confirmLanguage?: boolean;
  content: string;
  /** First ~200 chars of the post this one replies to or quotes. */
  context?: string | null;
  id: string;
  targetLocale: string;
}

interface TranslateResult {
  /** Pipeline version that produced the row, so the client can age it out. */
  build?: string;
  cached?: boolean;
  error?: string;
  id: string;
  noTranslationNeeded?: boolean;
  /**
   * Only ever sent for a `cacheOnly` request: this content has no row in
   * `post_translations`, and this response deliberately did not pay to create
   * one. The client keeps the source text and asks again when it is read.
   */
  notCached?: boolean;
  sourceLocale?: string | null;
  translatedContent?: string;
}

interface TranslationOutcome {
  cached?: boolean;
  error?: string;
  noTranslationNeeded?: boolean;
  notCached?: boolean;
  sourceLocale?: string | null;
  translatedContent?: string;
}

interface CachedTranslationRow {
  isNoop: boolean;
  /** Pipeline that wrote the row; absent on rows older than the column. */
  pipelineVersion?: string | null;
  sourceLocale: string | null;
  translatedContent: string;
}

interface TranslationGroup {
  content: string;
  contentHash: string;
  context?: string | null;
  ids: string[];
  legacyHashes: string[];
  targetLanguage: string;
  targetLocale: string;
}

type EmitResult = (result: TranslateResult) => void;

type SupabaseClient = ReturnType<typeof createClient>;

/**
 * Collapses concurrent requests for the same content+locale onto a single
 * DeepSeek call for the lifetime of this isolate. Without it every reader of a
 * trending post paid for their own translation until the first upsert landed.
 */
const inflightTranslations = new Map<string, Promise<TranslationOutcome>>();

const EDGE_MEMORY_CACHE_MAX_ENTRIES = 1000;
const EDGE_MEMORY_CACHE_TTL_MS = 5 * 60_000;
const edgeMemoryCache = new Map<
  string,
  { row: CachedTranslationRow; storedAt: number }
>();

const readEdgeMemoryRow = (
  key: string,
  now: number
): CachedTranslationRow | null => {
  const entry = edgeMemoryCache.get(key);

  if (!entry) {
    return null;
  }

  if (now - entry.storedAt > EDGE_MEMORY_CACHE_TTL_MS) {
    edgeMemoryCache.delete(key);
    return null;
  }

  edgeMemoryCache.delete(key);
  edgeMemoryCache.set(key, entry);
  return entry.row;
};

const writeEdgeMemoryRow = (
  key: string,
  row: CachedTranslationRow,
  now: number
): void => {
  edgeMemoryCache.delete(key);
  edgeMemoryCache.set(key, { row, storedAt: now });

  while (edgeMemoryCache.size > EDGE_MEMORY_CACHE_MAX_ENTRIES) {
    const oldestKey = edgeMemoryCache.keys().next().value;

    if (!oldestKey) {
      break;
    }

    edgeMemoryCache.delete(oldestKey);
  }
};

const RETRYABLE_PROVIDER_STATUSES = new Set([429, 502, 503, 504]);
const PROVIDER_RETRY_BASE_MS = 250;
const PROVIDER_RETRY_JITTER_MS = 200;

const waitShortRetryDelay = () =>
  new Promise<void>((resolve) => {
    setTimeout(
      resolve,
      PROVIDER_RETRY_BASE_MS +
        Math.floor(Math.random() * PROVIDER_RETRY_JITTER_MS)
    );
  });

const jsonResponse = (status: number, payload: Record<string, unknown>) =>
  new Response(JSON.stringify(payload), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
    status
  });

const hashContent = async (content: string) => {
  const hashBuffer = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(content)
  );

  return Array.from(new Uint8Array(hashBuffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
};

const isThinkingEnabled = (): boolean => {
  const flag = Deno.env.get("DEEPSEEK_THINKING")?.trim().toLowerCase();

  return flag === "1" || flag === "true" || flag === "enabled";
};

const requestDeepSeekTranslation = async (
  userMessage: string,
  meta: {
    contentHash?: string;
    segmentCount: number;
    stage: TranslationStage;
    targetLocale: string;
  }
) => {
  const apiKey = Deno.env.get("DEEPSEEK_API_KEY");

  if (!apiKey) {
    throw new Error("Translation service is not configured");
  }

  const model = Deno.env.get("DEEPSEEK_MODEL") || DEFAULT_DEEPSEEK_MODEL;
  const payload = JSON.stringify({
    max_tokens: resolveMaxTokens(userMessage, meta.targetLocale),
    messages: [
      { content: buildTranslationSystemPrompt(), role: "system" },
      { content: userMessage, role: "user" }
    ],
    model,
    response_format: { type: "json_object" },
    // Deterministic output keeps the same post from being translated
    // differently for different readers.
    temperature: 0,
    // Reasoning tokens are billed as output and add seconds of latency for no
    // translation quality gain.
    thinking: { type: isThinkingEnabled() ? "enabled" : "disabled" }
  });
  const startedAt = Date.now();
  let response: Response | undefined;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      response = await fetch(DEEPSEEK_API_URL, {
        body: payload,
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        },
        method: "POST",
        signal: AbortSignal.timeout(DEEPSEEK_TIMEOUT_MS)
      });
    } catch (error) {
      const isTimeout =
        error instanceof Error &&
        (error.name === "TimeoutError" || error.name === "AbortError");

      if (attempt === 0 && !isTimeout) {
        await waitShortRetryDelay();
        continue;
      }

      throw error;
    }

    if (
      !response.ok &&
      attempt === 0 &&
      RETRYABLE_PROVIDER_STATUSES.has(response.status)
    ) {
      await response.text().catch(() => "");
      await waitShortRetryDelay();
      continue;
    }

    break;
  }

  if (!response?.ok) {
    const errorText = response ? await response.text() : "";
    console.error("DeepSeek translation failed:", response?.status, errorText);
    throw new Error("Translation provider request failed");
  }

  const data = await response.json();

  logTranslationUsage({
    cacheHitTokens: data?.usage?.prompt_cache_hit_tokens,
    cacheMissTokens: data?.usage?.prompt_cache_miss_tokens,
    completionTokens: data?.usage?.completion_tokens,
    contentHash: meta.contentHash,
    durationMs: Date.now() - startedAt,
    inputChars: userMessage.length,
    model,
    reasoningTokens: data?.usage?.completion_tokens_details?.reasoning_tokens,
    segmentCount: meta.segmentCount,
    stage: meta.stage,
    targetLocale: meta.targetLocale
  });

  const translatedContent = data?.choices?.[0]?.message?.content?.trim();

  if (!translatedContent) {
    throw new Error("Translation provider returned an empty response");
  }

  return translatedContent as string;
};

const translateSegments = async (
  segments: string[],
  targetLanguage: string,
  targetLocale: string,
  stage: TranslationStage,
  note?: string,
  extra?: TranslationJobExtra,
  contentHash?: string
): Promise<{
  segments: string[];
  sourceLocale: string | null;
  sourceLocales?: string[];
}> => {
  if (!segments.length) {
    return { segments: [], sourceLocale: null };
  }

  const userMessage = buildTranslationUserMessage(
    targetLanguage,
    targetLocale,
    segments,
    note,
    extra
  );
  const raw = await requestDeepSeekTranslation(userMessage, {
    contentHash,
    segmentCount: segments.length,
    stage,
    targetLocale
  });
  const parsed = parseTranslationResponse(
    raw,
    segments.length,
    extra?.jobSegmentCounts?.length
  );

  if (parsed) {
    return parsed;
  }

  if (segments.length === 1) {
    throw new Error("Translation response parse failed");
  }

  // Halving a malformed batch costs O(log n) extra calls instead of the one
  // call per segment the previous fallback spent.
  const middle = Math.ceil(segments.length / 2);
  const [left, right] = await Promise.all([
    translateSegments(
      segments.slice(0, middle),
      targetLanguage,
      targetLocale,
      "split",
      note,
      undefined,
      contentHash
    ),
    translateSegments(
      segments.slice(middle),
      targetLanguage,
      targetLocale,
      "split",
      note,
      undefined,
      contentHash
    )
  ]);

  return {
    segments: [...left.segments, ...right.segments],
    // A split lost the job boundaries, so no per-job label survives it.
    sourceLocale: left.sourceLocale ?? right.sourceLocale
  };
};

const translateWithDeepSeek = async (
  content: string,
  targetLanguage: string,
  targetLocale: string,
  context?: string | null,
  contentHash?: string
) => {
  const logHash = contentHash?.slice(0, 12);
  const { degraded, sourceLocale, translatedContent } =
    await translatePreservingStructure(
      content,
      targetLanguage,
      targetLocale,
      (segments, language, locale, stage, note, extra) =>
        translateSegments(
          segments,
          language,
          locale,
          stage,
          note,
          extra,
          logHash
        ),
      { context }
    );

  return { degraded, sourceLocale, translatedContent };
};

const translatePackedWithDeepSeek = async (
  contents: string[],
  targetLanguage: string,
  targetLocale: string,
  contexts?: (string | null | undefined)[],
  onItemSettled?: (
    index: number,
    result: {
      degraded: boolean;
      sourceLocale: string | null;
      translatedContent: string;
    }
  ) => void,
  contentHashes?: string[]
) => {
  const logHash = contentHashes?.map((hash) => hash.slice(0, 12)).join(",");
  const packed = await translatePackedPreservingStructure(
    contents,
    targetLanguage,
    targetLocale,
    (segments, language, locale, stage, note, extra) =>
      translateSegments(
        segments,
        language,
        locale,
        stage,
        note,
        extra,
        logHash
      ),
    { contexts, onItemSettled }
  );

  return packed.map((result) => ({
    degraded: result.degraded,
    sourceLocale: result.sourceLocale,
    translatedContent: result.translatedContent
  }));
};

const validateItem = (item: TranslateItem) => {
  const content = item.content.trim();

  if (!content) {
    return { error: "Post content is empty" };
  }

  if (content.length > MAX_CONTENT_LENGTH) {
    return { error: "Post content is too long to translate" };
  }

  if (!(item.targetLocale in LOCALE_LANGUAGE_NAMES)) {
    return { error: "Unsupported target language" };
  }

  return { content };
};

const runWithConcurrency = async (
  tasks: Array<() => Promise<void>>,
  limit: number
): Promise<void> => {
  let nextIndex = 0;

  const workers = Array.from(
    { length: Math.min(limit, tasks.length) },
    async () => {
      while (nextIndex < tasks.length) {
        const currentIndex = nextIndex;
        nextIndex += 1;
        await tasks[currentIndex]();
      }
    }
  );

  await Promise.all(workers);
};

interface RequestLimit {
  key: string;
  limit: number;
  windowSeconds: number;
}

interface CachedRowsAnswer {
  /** False when this address has asked too often. */
  isAllowed: boolean;
  /** Texts whose recent failures are in `failureMemory` now. */
  knownFailures: Set<string>;
  rows: Map<string, CachedTranslationRow> | null;
}

/**
 * The rate limit, the stored rows and the recent failures in one request
 * (`begin_translation_request`). Null when the database does not have the
 * function yet.
 */
const beginRequest = async (
  supabase: SupabaseClient,
  hashes: string[],
  targetLocales: string[],
  limit: RequestLimit
): Promise<{ isAllowed: boolean; rows: unknown[] } | null> => {
  const { data, error } = await supabase.rpc("begin_translation_request", {
    p_failed_after: new Date(
      Date.now() - TRANSLATION_FAILURE_COOLDOWN_MS
    ).toISOString(),
    p_hashes: hashes,
    p_key: limit.key,
    p_limit: limit.limit,
    p_locales: targetLocales,
    p_pipeline_version: TRANSLATION_PIPELINE_VERSION,
    p_window_seconds: limit.windowSeconds
  });

  const answer = data as {
    allowed?: boolean;
    failures?: FailureRow[];
    rows?: unknown[];
  } | null;

  if (error || typeof answer?.allowed !== "boolean") {
    return null;
  }

  rememberFailureRows(answer.failures ?? []);

  return { isAllowed: answer.allowed, rows: answer.rows ?? [] };
};

/**
 * Rows for these posts in the requested languages only. The lookup used to
 * return every language a post had ever been translated into (a trending post
 * carries up to 13), and all of it crossed the wire to be thrown away.
 *
 * What this isolate remembers costs the database nothing, not even the rate
 * limit: that guards the database and the provider, and neither is asked.
 */
const readCachedRows = async (
  supabase: SupabaseClient,
  groups: TranslationGroup[],
  limit?: RequestLimit
): Promise<CachedRowsAnswer> => {
  const rows = new Map<string, CachedTranslationRow>();
  const knownFailures = new Set<string>();
  const now = Date.now();
  const missing: TranslationGroup[] = [];

  for (const group of groups) {
    const key = [group.contentHash, ...group.legacyHashes]
      .map((hash) => `${hash}:${group.targetLocale}`)
      .find((candidate) => readEdgeMemoryRow(candidate, now));
    const row = key ? readEdgeMemoryRow(key, now) : null;

    if (
      key &&
      row &&
      !isStaleTranslationRow(row, group.content, group.targetLocale)
    ) {
      rows.set(key, row);
    } else {
      missing.push(group);
    }
  }

  if (!missing.length) {
    return { isAllowed: true, knownFailures, rows };
  }

  const missingHashes = [
    ...new Set(
      missing.flatMap((group) => [group.contentHash, ...group.legacyHashes])
    )
  ];
  const targetLocales = [
    ...new Set(missing.map((group) => group.targetLocale))
  ];
  const begun = limit
    ? await beginRequest(supabase, missingHashes, targetLocales, limit)
    : null;
  let data: unknown[] | null = begun?.rows ?? null;

  if (begun) {
    if (!begun.isAllowed) {
      return { isAllowed: false, knownFailures, rows: null };
    }

    for (const hash of missingHashes) {
      knownFailures.add(hash);
    }
  } else {
    const [isAllowed, answer] = await Promise.all([
      limit
        ? consumeEdgeRateLimit(
            supabase,
            limit.key,
            limit.limit,
            limit.windowSeconds
          )
        : true,
      supabase
        .from("post_translations")
        .select(
          "content_hash, target_locale, translated_content, source_locale, is_noop, pipeline_version"
        )
        .in("content_hash", missingHashes)
        .in("target_locale", targetLocales)
    ]);

    if (!isAllowed) {
      return { isAllowed: false, knownFailures, rows: null };
    }

    if (answer.error) {
      console.error("Translation cache read failed:", answer.error);
      return { isAllowed: true, knownFailures, rows: rows.size ? rows : null };
    }

    data = answer.data;
  }

  const fetchedAt = Date.now();

  for (const row of (data ?? []) as Record<string, unknown>[]) {
    const key = `${row.content_hash}:${row.target_locale}`;
    const normalized: CachedTranslationRow = {
      isNoop: Boolean(row.is_noop),
      pipelineVersion: (row.pipeline_version as string | null) ?? null,
      sourceLocale: (row.source_locale as string | null) ?? null,
      translatedContent: row.translated_content as string
    };
    rows.set(key, normalized);
    writeEdgeMemoryRow(key, normalized, fetchedAt);
  }

  return { isAllowed: true, knownFailures, rows };
};

/**
 * Finished translations wait this long for the others of their batch: a feed
 * page used to write its ten rows in ten requests.
 */
const WRITE_DELAY_MS = 500;
const waitingRows = new Map<string, Record<string, unknown>>();
let isWriteScheduled = false;

/** Keeps the isolate alive for work that goes on after the response. */
const afterResponse = (work: Promise<unknown>): void => {
  (
    globalThis as {
      EdgeRuntime?: { waitUntil?: (work: Promise<unknown>) => void };
    }
  ).EdgeRuntime?.waitUntil?.(work);
};

const writeWaitingRows = async (supabase: SupabaseClient): Promise<void> => {
  await new Promise((resolve) => setTimeout(resolve, WRITE_DELAY_MS));
  isWriteScheduled = false;
  const rows = [...waitingRows.values()];
  waitingRows.clear();

  const { error } = await supabase
    .from("post_translations")
    .upsert(rows, { onConflict: "content_hash,target_locale" });

  if (error) {
    console.error("Translation cache write failed:", error);
  }
};

const writeCachedTranslation = (
  supabase: SupabaseClient,
  contentHash: string,
  targetLocale: string,
  row: CachedTranslationRow,
  pipelineVersion: string
) => {
  writeEdgeMemoryRow(
    `${contentHash}:${targetLocale}`,
    {
      ...row,
      pipelineVersion
    },
    Date.now()
  );

  waitingRows.set(`${contentHash}:${targetLocale}`, {
    content_hash: contentHash,
    is_noop: row.isNoop,
    pipeline_version: pipelineVersion,
    source_locale: row.sourceLocale,
    target_locale: targetLocale,
    translated_content: row.translatedContent
  });

  if (!isWriteScheduled) {
    isWriteScheduled = true;
    afterResponse(writeWaitingRows(supabase));
  }
};

/**
 * A post the model could not translate fails again for the next reader: the
 * temperature is 0, so the run is the same. Those results were never stored,
 * so every reader paid for the same failing run, repair calls included. A
 * failure is remembered for a while and answered from here instead; a new
 * pipeline version (a prompt or check change) clears it at once.
 *
 * The same holds for a translation the reader was shown but the cache refuses
 * (list lines joined, a glued sentence): it was paid again by every reader,
 * each run returning the same text. It is replayed for the cooldown too, so
 * the reader sees exactly what a fresh run would have shown, without the call.
 */
const CONTENT_FAILURE_ERRORS = new Set([
  SOURCE_ECHO_ERROR,
  PARTLY_UNTRANSLATED_ERROR
]);
/** `error` column value of a stored, shown-but-uncacheable translation. */
const UNCACHEABLE_RESULT_MARKER = "uncacheable";
const TRANSLATION_FAILURE_COOLDOWN_MS = 6 * 60 * 60_000;
const FAILURE_MEMORY_MAX_ENTRIES = 1000;
const failureMemory = new Map<
  string,
  { failedAt: number; outcome: TranslationOutcome }
>();

const rememberFailure = (
  key: string,
  outcome: TranslationOutcome,
  failedAt: number
) => {
  failureMemory.delete(key);
  failureMemory.set(key, { failedAt, outcome });

  while (failureMemory.size > FAILURE_MEMORY_MAX_ENTRIES) {
    const oldestKey = failureMemory.keys().next().value;

    if (!oldestKey) {
      break;
    }

    failureMemory.delete(oldestKey);
  }
};

const toReplayedOutcome = (row: {
  error: string;
  source_locale?: string | null;
  translated_content?: string | null;
}): TranslationOutcome =>
  row.error === UNCACHEABLE_RESULT_MARKER && row.translated_content
    ? {
        cached: false,
        noTranslationNeeded: false,
        sourceLocale: row.source_locale ?? null,
        translatedContent: row.translated_content
      }
    : { cached: false, error: row.error };

interface FailureRow {
  content_hash: string;
  error: string;
  failed_at: string;
  source_locale?: string | null;
  target_locale: string;
  translated_content?: string | null;
}

const rememberFailureRows = (rows: FailureRow[]): void => {
  for (const row of rows) {
    const failedAt = Date.parse(row.failed_at);

    rememberFailure(
      `${row.content_hash}:${row.target_locale}`,
      toReplayedOutcome(row),
      Number.isFinite(failedAt) ? failedAt : Date.now()
    );
  }
};

/**
 * Outcomes to replay for groups that ran recently, keyed `hash:locale`. Texts
 * in `known` were asked about when the request began.
 */
const readRecentFailures = async (
  supabase: SupabaseClient,
  groups: TranslationGroup[],
  known: ReadonlySet<string>
): Promise<Map<string, TranslationOutcome>> => {
  const failures = new Map<string, TranslationOutcome>();
  const now = Date.now();
  const unknown: TranslationGroup[] = [];

  for (const group of groups) {
    const key = `${group.contentHash}:${group.targetLocale}`;
    const remembered = failureMemory.get(key);

    if (!remembered) {
      if (!known.has(group.contentHash)) {
        unknown.push(group);
      }

      continue;
    }

    if (now - remembered.failedAt < TRANSLATION_FAILURE_COOLDOWN_MS) {
      failures.set(key, remembered.outcome);
    } else {
      failureMemory.delete(key);
    }
  }

  if (!unknown.length) {
    return failures;
  }

  const { data, error } = await supabase
    .from("post_translation_failures")
    .select(
      "content_hash, target_locale, error, failed_at, translated_content, source_locale"
    )
    .in("content_hash", [...new Set(unknown.map((group) => group.contentHash))])
    .in("target_locale", [
      ...new Set(unknown.map((group) => group.targetLocale))
    ])
    .eq("pipeline_version", TRANSLATION_PIPELINE_VERSION)
    .gte(
      "failed_at",
      new Date(now - TRANSLATION_FAILURE_COOLDOWN_MS).toISOString()
    );

  // Without the table or its columns (migration not applied yet) every post
  // is simply tried.
  if (error) {
    return failures;
  }

  const rows = (data ?? []) as FailureRow[];
  rememberFailureRows(rows);

  for (const row of rows) {
    failures.set(
      `${row.content_hash}:${row.target_locale}`,
      toReplayedOutcome(row)
    );
  }

  return failures;
};

const writeFailure = (
  supabase: SupabaseClient,
  group: TranslationGroup,
  outcome: TranslationOutcome,
  row: {
    error: string;
    source_locale?: string | null;
    translated_content?: string | null;
  }
) => {
  const now = Date.now();

  rememberFailure(`${group.contentHash}:${group.targetLocale}`, outcome, now);

  void supabase
    .from("post_translation_failures")
    .upsert(
      {
        content_hash: group.contentHash,
        error: row.error,
        failed_at: new Date(now).toISOString(),
        pipeline_version: TRANSLATION_PIPELINE_VERSION,
        source_locale: row.source_locale ?? null,
        target_locale: group.targetLocale,
        translated_content: row.translated_content ?? null
      },
      { onConflict: "content_hash,target_locale" }
    )
    .then(({ error }) => {
      if (error) {
        console.error("Translation failure write failed:", error);
      }
    });
};

/**
 * Stores what a paid run learned when it left nothing in the cache: a "no
 * translation needed" verdict as a noop row, a content failure or a shown but
 * uncacheable translation for the cooldown. Transient errors (timeouts,
 * provider outages, budget) are not stored, so the next reader tries again.
 */
const recordUncachedOutcome = (
  supabase: SupabaseClient,
  group: TranslationGroup,
  outcome: TranslationOutcome
) => {
  if (outcome.cached) {
    return;
  }

  if (outcome.noTranslationNeeded && !outcome.error) {
    writeCachedTranslation(
      supabase,
      group.contentHash,
      group.targetLocale,
      {
        isNoop: true,
        sourceLocale: outcome.sourceLocale ?? null,
        translatedContent: ""
      },
      TRANSLATION_PIPELINE_VERSION
    );
    return;
  }

  if (
    !outcome.error &&
    outcome.translatedContent &&
    !isCacheableTranslation(
      outcome.translatedContent,
      group.content,
      group.targetLocale
    )
  ) {
    writeFailure(
      supabase,
      group,
      {
        cached: false,
        noTranslationNeeded: false,
        sourceLocale: outcome.sourceLocale ?? null,
        translatedContent: outcome.translatedContent
      },
      {
        error: UNCACHEABLE_RESULT_MARKER,
        source_locale: outcome.sourceLocale ?? null,
        translated_content: outcome.translatedContent
      }
    );
    return;
  }

  if (!outcome.error || !CONTENT_FAILURE_ERRORS.has(outcome.error)) {
    return;
  }

  writeFailure(
    supabase,
    group,
    { cached: false, error: outcome.error },
    { error: outcome.error }
  );
};

const translateGroup = (
  supabase: SupabaseClient,
  group: TranslationGroup
): Promise<TranslationOutcome> => {
  const key = `${group.contentHash}:${group.targetLocale}`;
  const existing = inflightTranslations.get(key);

  if (existing) {
    return existing;
  }

  const promise = (async (): Promise<TranslationOutcome> => {
    try {
      const { sourceLocale, translatedContent } = await translateWithDeepSeek(
        group.content,
        group.targetLanguage,
        group.targetLocale,
        group.context,
        group.contentHash
      );
      // The provider may decline to name a language the prompt used to be
      // restricted to (Korean, Portuguese). The gate can still name it from the
      // script or the vocabulary, which is better than an unlabelled post.
      const resolvedSourceLocale =
        sourceLocale ?? detectConfidentSourceLocale(group.content);

      if (isTranslationEqualToSource(translatedContent, group.content)) {
        return toEchoOutcome(
          group.content,
          group.targetLocale,
          resolvedSourceLocale
        );
      }

      /**
       * A run that kept one paragraph in the source language is not a
       * translation: the reader gets a post that is half translated under a
       * "translated from English" label, and because the mixed text differs
       * from the source nothing downstream notices. Fail instead of caching it,
       * so a retry can still produce a clean row.
       */
      if (
        hasUntranslatedProse(
          translatedContent,
          group.content,
          group.targetLocale
        )
      ) {
        return {
          cached: false,
          error: PARTLY_UNTRANSLATED_ERROR
        };
      }

      // The reader still gets this run, but a row the next read would refuse
      // is not stored: it only cost a write and a re-translation later.
      if (
        isCacheableTranslation(
          translatedContent,
          group.content,
          group.targetLocale
        )
      ) {
        writeCachedTranslation(
          supabase,
          group.contentHash,
          group.targetLocale,
          {
            isNoop: false,
            sourceLocale: resolvedSourceLocale,
            translatedContent
          },
          TRANSLATION_PIPELINE_VERSION
        );
      }

      return {
        cached: false,
        noTranslationNeeded: false,
        sourceLocale: resolvedSourceLocale,
        translatedContent
      };
    } catch (error) {
      return {
        cached: false,
        error:
          error instanceof Error ? error.message : "Translation request failed"
      };
    }
  })();

  inflightTranslations.set(key, promise);

  const clear = () => {
    if (inflightTranslations.get(key) === promise) {
      inflightTranslations.delete(key);
    }
  };

  promise.then(clear, clear);

  return promise;
};

/** Answers misses get while the spending budget is used up. */
const BUDGET_EXCEEDED_ERROR = "Translation budget exceeded";

const HAN_SCRIPT_REGEX = /\p{Script=Han}/u;

const isChineseTranslationGroup = (
  group: Pick<TranslationGroup, "content" | "targetLocale">
): boolean =>
  group.targetLocale === "zh" || HAN_SCRIPT_REGEX.test(group.content);

interface TranslationJobOptions {
  /**
   * The most characters one window's budget can ever admit. Misses beyond it
   * are deferred instead of sinking the whole batch.
   */
  budgetWindowChars?: number;
  /** Tighter per-window character ceiling for Chinese-involving misses. */
  zhBudgetWindowChars?: number;
  /** Maximum uncached single-post length allowed for Chinese-involving misses. */
  zhMaxContentLength?: number;
  /**
   * Spends the character budget for the provider calls this job is about to
   * make, and says whether they may go ahead. Cache hits never reach it.
   */
  spendBudget?: (chars: number) => Promise<boolean>;
  /**
   * Dedicated tighter budget spender for misses involving Chinese (`zh` target
   * or Han-script source), isolated so Chinese caps never block other locales.
   */
  spendZhBudget?: (chars: number) => Promise<boolean>;
  /**
   * Serve only rows that already exist. A prefetch for posts below the fold
   * asks this way so warming the reader's cache costs nothing at the provider;
   * anything missing is translated once it is actually on screen.
   */
  cacheOnly: boolean;
}

interface PreparedTranslationJob {
  /** Cache rows for every group, or null when the lookup failed. */
  cachedRows: Map<string, CachedTranslationRow> | null;
  /** Answers known before any lookup: invalid items and gate verdicts. */
  early: TranslateResult[];
  groups: Map<string, TranslationGroup>;
  isAllowed: boolean;
  knownFailures: ReadonlySet<string>;
}

/**
 * Everything a job needs before it may spend money: validation, the language
 * gate, hashing, and the cache lookup that also checks the rate limit.
 */
const prepareTranslationJob = async (
  supabase: SupabaseClient,
  items: TranslateItem[],
  limit?: RequestLimit
): Promise<PreparedTranslationJob> => {
  const early: TranslateResult[] = [];
  const emit = (result: TranslateResult) => {
    early.push(result);
  };
  const pending: Array<{ content: string; item: TranslateItem }> = [];

  for (const item of items) {
    const validated = validateItem(item);

    if ("error" in validated && validated.error) {
      emit({ error: validated.error, id: item.id });
      continue;
    }

    const prepared = prepareSourceContent(
      validated.content as string,
      item.targetLocale
    );
    // Rows are keyed by the text that is sent, so a converted post is hashed in
    // its Simplified form and every reader of it hits the same row.
    const content = prepared.content;

    const verdict = getTranslationGateVerdict(content, item.targetLocale);
    const bypassSameLanguage = item.confirmLanguage === true;

    if (
      verdict &&
      (verdict.reason === "not-translatable" || !bypassSameLanguage)
    ) {
      if (
        prepared.wasConverted &&
        !item.confirmLanguage &&
        verdict.reason !== "not-translatable"
      ) {
        // The post is Chinese, just not in the reader's variant. The converted
        // text is the translation — no provider call, no cost.
        emit({
          id: item.id,
          noTranslationNeeded: false,
          sourceLocale: "zh-hant",
          translatedContent: content
        });
        continue;
      }

      emit({
        id: item.id,
        noTranslationNeeded: true,
        sourceLocale: verdict.sourceLocale
      });
      continue;
    }

    pending.push({ content, item });
  }

  // Each distinct text is hashed once (with its legacy keys), all at once.
  const hashesByContent = new Map<
    string,
    Promise<{ contentHash: string; legacyHashes: string[] }>
  >();

  for (const { content } of pending) {
    if (!hashesByContent.has(content)) {
      hashesByContent.set(
        content,
        Promise.all([
          hashContent(content),
          ...LEGACY_TRANSLATION_CACHE_VERSIONS.map((version) =>
            hashContent(withLegacyTranslationCacheVersion(content, version))
          )
        ]).then(([contentHash, ...legacyHashes]) => ({
          contentHash,
          legacyHashes
        }))
      );
    }
  }

  const groups = new Map<string, TranslationGroup>();

  for (const { content, item } of pending) {
    const { contentHash, legacyHashes } = (await hashesByContent.get(
      content
    )) as { contentHash: string; legacyHashes: string[] };
    const key = `${contentHash}:${item.targetLocale}`;
    const existingGroup = groups.get(key);

    if (existingGroup) {
      existingGroup.ids.push(item.id);
      continue;
    }

    groups.set(key, {
      content,
      contentHash,
      context: item.context,
      ids: [item.id],
      legacyHashes,
      targetLanguage: LOCALE_LANGUAGE_NAMES[item.targetLocale],
      targetLocale: item.targetLocale
    });
  }

  if (!groups.size) {
    return {
      cachedRows: new Map(),
      early,
      groups,
      isAllowed: true,
      knownFailures: new Set()
    };
  }

  const { isAllowed, knownFailures, rows } = await readCachedRows(
    supabase,
    [...groups.values()],
    limit
  );

  return { cachedRows: rows, early, groups, isAllowed, knownFailures };
};

const runTranslationJob = async (
  supabase: SupabaseClient,
  items: TranslateItem[],
  emit: EmitResult,
  options: TranslationJobOptions = { cacheOnly: false },
  preparedJob?: PreparedTranslationJob
): Promise<void> => {
  const emitGroup = (group: TranslationGroup, outcome: TranslationOutcome) => {
    for (const id of group.ids) {
      emit({ id, ...outcome });
    }
  };

  const { cachedRows, early, groups, knownFailures } =
    preparedJob ?? (await prepareTranslationJob(supabase, items));

  for (const result of early) {
    emit(result);
  }

  if (!groups.size) {
    return;
  }

  if (!cachedRows) {
    for (const group of groups.values()) {
      emitGroup(group, { error: "Translation cache read failed" });
    }

    return;
  }

  const misses: TranslationGroup[] = [];

  for (const group of groups.values()) {
    const hit = cachedRows.get(`${group.contentHash}:${group.targetLocale}`);

    if (hit && !isStaleTranslationRow(hit, group.content, group.targetLocale)) {
      emitGroup(group, {
        cached: true,
        noTranslationNeeded: hit.isNoop,
        sourceLocale: hit.sourceLocale,
        translatedContent: hit.translatedContent
      });
      continue;
    }

    const legacyHit = group.legacyHashes
      .map((hash) => cachedRows.get(`${hash}:${group.targetLocale}`))
      .find(Boolean);

    if (
      legacyHit &&
      !isStaleTranslationRow(legacyHit, group.content, group.targetLocale)
    ) {
      // Rows written before the cache version left the content hash are still
      // perfectly good translations — re-key them instead of paying again.
      emitGroup(group, {
        cached: true,
        noTranslationNeeded: legacyHit.isNoop,
        sourceLocale: legacyHit.sourceLocale,
        translatedContent: legacyHit.translatedContent
      });
      writeCachedTranslation(
        supabase,
        group.contentHash,
        group.targetLocale,
        legacyHit,
        LEGACY_TRANSLATION_CACHE_VERSIONS[0]
      );
      continue;
    }

    misses.push(group);
  }

  if (options.cacheOnly) {
    for (const group of misses) {
      emitGroup(group, { notCached: true });
    }

    return;
  }

  if (misses.length) {
    const recentFailures = await readRecentFailures(
      supabase,
      misses,
      knownFailures
    );

    if (recentFailures.size) {
      const retryable = misses.filter((group) => {
        const replayed = recentFailures.get(
          `${group.contentHash}:${group.targetLocale}`
        );

        if (!replayed) {
          return true;
        }

        emitGroup(group, replayed);
        return false;
      });

      misses.length = 0;
      misses.push(...retryable);

      if (!misses.length) {
        return;
      }
    }
  }

  if (misses.length && (options.spendBudget || options.spendZhBudget)) {
    const admitBucket = async (
      bucket: TranslationGroup[],
      windowChars: number,
      maxItemLength: number,
      spender?: (chars: number) => Promise<boolean>
    ): Promise<TranslationGroup[]> => {
      if (!bucket.length) {
        return [];
      }

      const admitted: TranslationGroup[] = [];
      const deferred: TranslationGroup[] = [];
      let admittedChars = 0;

      for (const group of bucket) {
        if (
          group.content.length > maxItemLength ||
          admittedChars + group.content.length > windowChars
        ) {
          deferred.push(group);
          continue;
        }

        admittedChars += group.content.length;
        admitted.push(group);
      }

      if (admitted.length && spender) {
        const allowed = await spender(admittedChars);

        if (!allowed) {
          deferred.unshift(...admitted.splice(0));
        }
      }

      for (const group of deferred) {
        emitGroup(group, { error: BUDGET_EXCEEDED_ERROR });
      }

      return admitted;
    };

    const zhMisses: TranslationGroup[] = [];
    const otherMisses: TranslationGroup[] = [];

    for (const group of misses) {
      if (isChineseTranslationGroup(group)) {
        zhMisses.push(group);
      } else {
        otherMisses.push(group);
      }
    }

    const [admittedZh, admittedOther] = await Promise.all([
      admitBucket(
        zhMisses,
        options.zhBudgetWindowChars ??
          options.budgetWindowChars ??
          Number.POSITIVE_INFINITY,
        options.zhMaxContentLength ?? Number.POSITIVE_INFINITY,
        options.spendZhBudget ?? options.spendBudget
      ),
      admitBucket(
        otherMisses,
        options.budgetWindowChars ?? Number.POSITIVE_INFINITY,
        Number.POSITIVE_INFINITY,
        options.spendBudget
      )
    ]);

    misses.length = 0;
    misses.push(...admittedOther, ...admittedZh);

    if (!misses.length) {
      return;
    }
  }

  const translatePackedGroups = async (
    pack: TranslationGroup[],
    onOutcome: (group: TranslationGroup, outcome: TranslationOutcome) => void
  ): Promise<void> => {
    const emittedIndexes = new Set<number>();
    const fallbackPromises: Promise<void>[] = [];

    const handleSettled = (
      index: number,
      result:
        | {
            degraded: boolean;
            sourceLocale: string | null;
            translatedContent: string;
          }
        | undefined
    ) => {
      if (emittedIndexes.has(index)) {
        return;
      }

      const group = pack[index];

      if (!group) {
        return;
      }

      if (!result || result.degraded) {
        emittedIndexes.add(index);
        fallbackPromises.push(
          translateGroup(supabase, group).then((outcome) => {
            onOutcome(group, outcome);
          })
        );
        return;
      }

      const packedSourceLocale =
        result.sourceLocale ?? detectConfidentSourceLocale(group.content);

      if (isTranslationEqualToSource(result.translatedContent, group.content)) {
        emittedIndexes.add(index);
        onOutcome(
          group,
          toEchoOutcome(group.content, group.targetLocale, packedSourceLocale)
        );
        return;
      }

      // A packed answer the cache would refuse goes through the single-post
      // path, which repairs broken segments one by one and never stores a
      // half-translated row.
      if (
        !isCacheableTranslation(
          result.translatedContent,
          group.content,
          group.targetLocale
        )
      ) {
        emittedIndexes.add(index);
        fallbackPromises.push(
          translateGroup(supabase, group).then((outcome) => {
            onOutcome(group, outcome);
          })
        );
        return;
      }

      emittedIndexes.add(index);
      writeCachedTranslation(
        supabase,
        group.contentHash,
        group.targetLocale,
        {
          isNoop: false,
          sourceLocale: packedSourceLocale,
          translatedContent: result.translatedContent
        },
        TRANSLATION_PIPELINE_VERSION
      );

      onOutcome(group, {
        cached: false,
        noTranslationNeeded: false,
        sourceLocale: packedSourceLocale,
        translatedContent: result.translatedContent
      });
    };

    try {
      const results = await translatePackedWithDeepSeek(
        pack.map((group) => group.content),
        pack[0].targetLanguage,
        pack[0].targetLocale,
        pack.map((group) => group.context ?? null),
        handleSettled,
        pack.map((group) => group.contentHash)
      );

      pack.forEach((_, index) => {
        if (!emittedIndexes.has(index)) {
          handleSettled(index, results[index]);
        }
      });

      if (fallbackPromises.length) {
        await Promise.all(fallbackPromises);
      }
    } catch {
      await Promise.all(
        pack.map(async (group, index) => {
          if (emittedIndexes.has(index)) {
            return;
          }

          emittedIndexes.add(index);
          onOutcome(group, await translateGroup(supabase, group));
        })
      );
    }
  };

  // Join any translation already running in-flight before forming new packs so
  // concurrent readers never pay twice for the same uncached post.
  const inflightJoins: Promise<void>[] = [];
  const freshMisses: TranslationGroup[] = [];

  for (const group of misses) {
    const key = `${group.contentHash}:${group.targetLocale}`;
    const existing = inflightTranslations.get(key);

    if (existing) {
      inflightJoins.push(
        existing.then((outcome) => {
          emitGroup(group, outcome);
        })
      );
    } else {
      freshMisses.push(group);
    }
  }

  const { packs, solos } = groupPackableTranslationJobs(
    freshMisses,
    (group) => group.content,
    (group) => group.targetLocale
  );

  await Promise.all([
    ...inflightJoins,
    runWithConcurrency(
      [
        ...packs.map((pack) => async () => {
          await translatePackedGroups(pack, (group, outcome) => {
            recordUncachedOutcome(supabase, group, outcome);
            emitGroup(group, outcome);
          });
        }),
        ...solos.map((group) => async () => {
          const outcome = await translateGroup(supabase, group);

          recordUncachedOutcome(supabase, group, outcome);
          emitGroup(group, outcome);
        })
      ],
      MAX_DEEPSEEK_CONCURRENCY
    )
  ]);
};

const streamTranslationJob = (
  supabase: SupabaseClient,
  items: TranslateItem[],
  options: TranslationJobOptions,
  preparedJob?: PreparedTranslationJob
): Response => {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        await runTranslationJob(
          supabase,
          items,
          (result) => {
            controller.enqueue(
              encoder.encode(
                `${JSON.stringify({ ...result, build: TRANSLATION_PIPELINE_VERSION })}\n`
              )
            );
          },
          options,
          preparedJob
        );
      } catch (error) {
        console.error("Translation stream failed:", error);
      } finally {
        try {
          controller.close();
        } catch {
          // The reader already went away; nothing left to flush.
        }
      }
    }
  });

  return new Response(stream, {
    headers: {
      ...corsHeaders,
      "Cache-Control": "no-store",
      "Content-Type": NDJSON_CONTENT_TYPE
    },
    status: 200
  });
};

const collectTranslationJob = async (
  supabase: SupabaseClient,
  items: TranslateItem[],
  options: TranslationJobOptions,
  preparedJob?: PreparedTranslationJob
): Promise<TranslateResult[]> => {
  const results: TranslateResult[] = [];

  await runTranslationJob(
    supabase,
    items,
    (result) => {
      results.push({ ...result, build: TRANSLATION_PIPELINE_VERSION });
    },
    options,
    preparedJob
  );

  const emittedIds = new Set(results.map((result) => result.id));

  for (const item of items) {
    if (!emittedIds.has(item.id)) {
      results.push({ error: "Translation failed", id: item.id });
    }
  }

  return results;
};

const readPositiveIntEnv = (name: string): number | null => {
  const value = Number.parseInt(Deno.env.get(name) ?? "", 10);

  return Number.isFinite(value) && value > 0 ? value : null;
};

const readIpCharBudget = (): number =>
  readPositiveIntEnv("TRANSLATE_IP_CHAR_BUDGET") ?? TRANSLATE_IP_CHAR_BUDGET;

const readZhIpCharBudget = (): number =>
  readPositiveIntEnv("TRANSLATE_ZH_IP_CHAR_BUDGET") ??
  TRANSLATE_ZH_IP_CHAR_BUDGET;

const readZhGlobalCharBudgetPerHour = (): number =>
  readPositiveIntEnv("TRANSLATE_ZH_GLOBAL_CHAR_BUDGET_PER_HOUR") ??
  TRANSLATE_ZH_GLOBAL_CHAR_BUDGET_PER_HOUR;

const readZhMaxContentLength = (): number =>
  readPositiveIntEnv("TRANSLATE_ZH_MAX_CONTENT_LENGTH") ??
  TRANSLATE_ZH_MAX_CONTENT_LENGTH;

/**
 * The request limit counts requests, not what they carry: one request may hold
 * 60 posts of 25,000 characters, so 60 requests a minute let a single address
 * buy ~90M characters of model output a minute with the public key. Provider
 * work is now also metered in characters — per address, and optionally for the
 * whole site per hour (`TRANSLATE_GLOBAL_CHAR_BUDGET_PER_HOUR`) as a hard cap
 * on spend. Cache hits are never metered. A budget the database cannot answer
 * (e.g. the migration is not applied yet) does not block readers.
 */
const spendTranslationBudget = async (
  supabase: SupabaseClient,
  ipHash: string,
  chars: number
): Promise<boolean> => {
  if (chars <= 0) {
    return true;
  }

  const ipBudget = readIpCharBudget();
  const globalBudget = readPositiveIntEnv(
    "TRANSLATE_GLOBAL_CHAR_BUDGET_PER_HOUR"
  );
  const [ipAllowed, globalAllowed] = await Promise.all([
    consumeEdgeRateBudget(
      supabase,
      `translate:chars:${ipHash}`,
      ipBudget,
      TRANSLATE_IP_CHAR_BUDGET_WINDOW_SECONDS,
      chars
    ),
    globalBudget
      ? consumeEdgeRateBudget(
          supabase,
          "translate:chars:global",
          globalBudget,
          3600,
          chars
        )
      : Promise.resolve(true)
  ]);

  if (ipAllowed === false || globalAllowed === false) {
    console.warn(
      `[translate-budget] ${JSON.stringify({
        chars,
        global: globalAllowed === false,
        ip: ipAllowed === false
      })}`
    );
    return false;
  }

  return true;
};

const spendChineseTranslationBudget = async (
  supabase: SupabaseClient,
  ipHash: string,
  chars: number
): Promise<boolean> => {
  if (chars <= 0) {
    return true;
  }

  const zhIpBudget = readZhIpCharBudget();
  const zhGlobalBudget = readZhGlobalCharBudgetPerHour();
  const globalBudget = readPositiveIntEnv(
    "TRANSLATE_GLOBAL_CHAR_BUDGET_PER_HOUR"
  );
  const [zhIpAllowed, zhGlobalAllowed, globalAllowed] = await Promise.all([
    consumeEdgeRateBudget(
      supabase,
      `translate:chars:zh:${ipHash}`,
      zhIpBudget,
      TRANSLATE_IP_CHAR_BUDGET_WINDOW_SECONDS,
      chars
    ),
    consumeEdgeRateBudget(
      supabase,
      "translate:chars:zh:global",
      zhGlobalBudget,
      3600,
      chars
    ),
    globalBudget
      ? consumeEdgeRateBudget(
          supabase,
          "translate:chars:global",
          globalBudget,
          3600,
          chars
        )
      : Promise.resolve(true)
  ]);

  if (
    zhIpAllowed === false ||
    zhGlobalAllowed === false ||
    globalAllowed === false
  ) {
    console.warn(
      `[translate-budget-zh] ${JSON.stringify({
        chars,
        global: globalAllowed === false,
        zhGlobal: zhGlobalAllowed === false,
        zhIp: zhIpAllowed === false
      })}`
    );
    return false;
  }

  return true;
};

/**
 * One client per isolate. Building it per request redid its setup for every
 * translation call; the service key and URL never change inside an isolate.
 */
let sharedSupabase: SupabaseClient | null = null;

const getSupabase = (url: string, key: string): SupabaseClient => {
  sharedSupabase ??= createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false }
  });

  return sharedSupabase;
};

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (request.method !== "POST") {
    return jsonResponse(405, { message: "Method not allowed" });
  }

  let body: {
    cacheOnly?: boolean;
    content?: string;
    context?: string;
    items?: TranslateItem[];
    targetLocale?: string;
  };

  try {
    body = await request.json();
  } catch {
    return jsonResponse(400, { message: "Invalid translation request" });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = JSON.parse(
    Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"
  )["mysecret"];

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(500, { message: "Supabase is not configured" });
  }

  // A cache-only read is a lookup, not a translation: it never reaches the
  // provider, so it must not consume the same request budget as a batch that
  // bills for 60 translations.
  const isCacheOnly = body.cacheOnly === true;
  const supabase = getSupabase(supabaseUrl, serviceRoleKey);
  const ipHashPromise = hashRateLimitKeyPart(clientIpFromRequest(request));
  const jobOptions: TranslationJobOptions = {
    budgetWindowChars: readIpCharBudget(),
    cacheOnly: isCacheOnly,
    spendBudget: async (chars) =>
      spendTranslationBudget(supabase, await ipHashPromise, chars),
    spendZhBudget: async (chars) =>
      spendChineseTranslationBudget(supabase, await ipHashPromise, chars),
    zhBudgetWindowChars: readZhIpCharBudget(),
    zhMaxContentLength: readZhMaxContentLength()
  };
  // Checked in the same request as the cache lookup: it still guards every
  // provider call, but adds no round trip of its own.
  const prepareWithinLimit = async (
    items: TranslateItem[]
  ): Promise<PreparedTranslationJob | null> => {
    const ipHash = await ipHashPromise;
    const prepared = await prepareTranslationJob(supabase, items, {
      key: isCacheOnly
        ? `translate:cache-only:${ipHash}`
        : `translate:${ipHash}`,
      limit: isCacheOnly
        ? TRANSLATE_CACHE_ONLY_RATE_LIMIT
        : TRANSLATE_RATE_LIMIT,
      windowSeconds: TRANSLATE_RATE_WINDOW_SECONDS
    });

    return prepared.isAllowed ? prepared : null;
  };

  if (Array.isArray(body.items)) {
    if (!body.items.length) {
      return jsonResponse(400, { message: "Invalid translation request" });
    }

    if (body.items.length > MAX_BATCH_SIZE) {
      return jsonResponse(400, { message: "Batch size exceeds limit" });
    }

    for (const item of body.items) {
      if (
        typeof item?.id !== "string" ||
        typeof item?.content !== "string" ||
        typeof item?.targetLocale !== "string" ||
        (item?.context !== undefined &&
          item?.context !== null &&
          typeof item?.context !== "string")
      ) {
        return jsonResponse(400, { message: "Invalid translation request" });
      }
    }

    const prepared = await prepareWithinLimit(body.items);

    if (!prepared) {
      return rateLimitedJsonResponse(
        corsHeaders,
        TRANSLATE_RATE_WINDOW_SECONDS
      );
    }

    // Streaming lets cache hits reach the reader immediately instead of waiting
    // behind the slowest uncached item in the same batch.
    if (request.headers.get("accept")?.includes(NDJSON_CONTENT_TYPE)) {
      return streamTranslationJob(supabase, body.items, jobOptions, prepared);
    }

    return jsonResponse(200, {
      results: await collectTranslationJob(
        supabase,
        body.items,
        jobOptions,
        prepared
      )
    });
  }

  if (
    typeof body.content !== "string" ||
    typeof body.targetLocale !== "string"
  ) {
    return jsonResponse(400, { message: "Invalid translation request" });
  }

  const singleItems: TranslateItem[] = [
    {
      content: body.content,
      context: typeof body.context === "string" ? body.context : undefined,
      id: "single",
      targetLocale: body.targetLocale
    }
  ];
  const singlePrepared = await prepareWithinLimit(singleItems);

  if (!singlePrepared) {
    return rateLimitedJsonResponse(corsHeaders, TRANSLATE_RATE_WINDOW_SECONDS);
  }

  const [result] = await collectTranslationJob(
    supabase,
    singleItems,
    jobOptions,
    singlePrepared
  );

  if (result?.error) {
    return jsonResponse(502, { message: result.error });
  }

  return jsonResponse(200, {
    build: TRANSLATION_PIPELINE_VERSION,
    cached: result?.cached ?? false,
    noTranslationNeeded: result?.noTranslationNeeded ?? false,
    notCached: result?.notCached ?? false,
    sourceLocale: result?.sourceLocale ?? null,
    translatedContent: result?.translatedContent ?? body.content
  });
});
