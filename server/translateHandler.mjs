import {
  DEEPSEEK_TIMEOUT_MS,
  MAX_BATCH_SIZE,
  MAX_CONTENT_LENGTH,
  MAX_DEEPSEEK_CONCURRENCY
} from "../supabase/functions/_shared/translationConstants.ts";
import { collectSourceTypos } from "../supabase/functions/_shared/translationTypos.ts";
import {
  getLocaleLanguageName,
  isSupportedTranslateLocale
} from "./getLocaleLanguageName.mjs";
import {
  createMemoryRateLimiter,
  hashRateLimitKeyPart,
  TRANSLATE_CACHE_ONLY_RATE_LIMIT,
  TRANSLATE_RATE_LIMIT,
  TRANSLATE_RATE_WINDOW_SECONDS
} from "./memoryRateLimit.mjs";
import {
  createTranslationCache,
  hashTranslationContent
} from "./translationCache.mjs";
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
  translatePackedPreservingStructure,
  translatePreservingStructure,
  withLegacyTranslationCacheVersion
} from "./translationCore.mjs";
import {
  detectConfidentSourceLocale,
  getTranslationGateVerdict
} from "./translationGate.mjs";

const DEEPSEEK_API_URL = "https://api.deepseek.com/chat/completions";
const DEFAULT_DEEPSEEK_MODEL = "deepseek-v4-flash";
const NDJSON_CONTENT_TYPE = "application/x-ndjson";

/**
 * Collapses concurrent requests for the same content+locale onto a single
 * DeepSeek call. This process has no shared cache, so without it a burst of
 * readers on the same post pays for one translation each.
 */
const inflightTranslations = new Map();

const clientIpFromIncomingMessage = (req) => {
  const forwarded = req.headers?.["x-forwarded-for"];

  if (typeof forwarded === "string" && forwarded.trim()) {
    const first = forwarded.split(",")[0]?.trim();

    if (first) {
      return first;
    }
  }

  const realIp = req.headers?.["x-real-ip"];

  if (typeof realIp === "string" && realIp.trim()) {
    return realIp.trim();
  }

  return req.socket?.remoteAddress || "unknown";
};

const MAX_REQUEST_BODY_BYTES = 256 * 1024;

const parseJsonBody = (raw) => {
  if (!raw.trim()) {
    return null;
  }

  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

/**
 * Fallback for request-like objects that are only async iterables (tests and
 * light adapters). Ending the iterator early can destroy the socket, so the
 * production path below uses listeners instead.
 */
const readRequestBodyFromIterator = async (req) => {
  const chunks = [];
  let total = 0;

  try {
    for await (const chunk of req) {
      total += chunk.length;

      if (total > MAX_REQUEST_BODY_BYTES) {
        return "too-large";
      }

      chunks.push(chunk);
    }
  } catch {
    return null;
  }

  return parseJsonBody(Buffer.concat(chunks).toString("utf8"));
};

/**
 * Reads the JSON body with a hard byte cap.
 *
 * Event listeners (not `for await`) on purpose: ending an async iterator calls
 * `destroy()` on the request, which tears down the socket before a 413 can be
 * written. A client that disconnects mid-body resolves to `null` instead of
 * rejecting, because a rejected handler used to exit the process.
 */
const readRequestBody = (req) => {
  if (typeof req.on !== "function") {
    return readRequestBodyFromIterator(req);
  }

  return new Promise((resolve) => {
    const chunks = [];
    let total = 0;
    let isSettled = false;

    const finish = (value) => {
      if (isSettled) {
        return;
      }

      isSettled = true;
      req.off("data", handleData);
      req.off("end", handleEnd);
      req.off("error", handleFailure);
      req.off("aborted", handleFailure);
      resolve(value);
    };

    const handleData = (chunk) => {
      total += chunk.length;

      if (total > MAX_REQUEST_BODY_BYTES) {
        // Stop consuming; the caller answers 413 and closes the connection.
        req.pause();
        finish("too-large");
        return;
      }

      chunks.push(chunk);
    };

    const handleEnd = () => {
      finish(parseJsonBody(Buffer.concat(chunks).toString("utf8")));
    };

    const handleFailure = () => finish(null);

    req.on("data", handleData);
    req.once("end", handleEnd);
    req.once("error", handleFailure);
    req.once("aborted", handleFailure);
  });
};

const sendJson = (res, statusCode, payload, extraHeaders = {}) => {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json");

  for (const [key, value] of Object.entries(extraHeaders)) {
    res.setHeader(key, value);
  }

  res.end(JSON.stringify(payload));
};

const validateItem = (item) => {
  if (
    typeof item?.id !== "string" ||
    typeof item?.content !== "string" ||
    typeof item?.targetLocale !== "string"
  ) {
    return { error: "Invalid translation request" };
  }

  const content = item.content.trim();

  if (!content) {
    return { error: "Post content is empty" };
  }

  if (content.length > MAX_CONTENT_LENGTH) {
    return { error: "Post content is too long to translate" };
  }

  if (!isSupportedTranslateLocale(item.targetLocale)) {
    return { error: "Unsupported target language" };
  }

  return {
    content,
    context: typeof item.context === "string" ? item.context : undefined,
    targetLanguage: getLocaleLanguageName(item.targetLocale),
    targetLocale: item.targetLocale
  };
};

const isThinkingEnabled = (env) => {
  const flag = env.DEEPSEEK_THINKING?.trim().toLowerCase();

  return flag === "1" || flag === "true" || flag === "enabled";
};

const RETRYABLE_PROVIDER_STATUSES = new Set([429, 502, 503, 504]);
const PROVIDER_RETRY_BASE_MS = 250;
const PROVIDER_RETRY_JITTER_MS = 200;

const waitShortRetryDelay = () =>
  new Promise((resolve) => {
    setTimeout(
      resolve,
      PROVIDER_RETRY_BASE_MS +
        Math.floor(Math.random() * PROVIDER_RETRY_JITTER_MS)
    );
  });

const requestDeepSeekTranslation = async (env, userMessage, meta) => {
  const apiKey = env.DEEPSEEK_API_KEY;

  if (!apiKey) {
    throw new Error("Translation service is not configured");
  }

  const model = env.DEEPSEEK_MODEL || DEFAULT_DEEPSEEK_MODEL;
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
    thinking: { type: isThinkingEnabled(env) ? "enabled" : "disabled" }
  });
  const startedAt = Date.now();
  let response;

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

  return translatedContent;
};

const translateSegments = async (
  env,
  segments,
  targetLanguage,
  targetLocale,
  stage,
  note,
  extra
) => {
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
  const raw = await requestDeepSeekTranslation(env, userMessage, {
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
      env,
      segments.slice(0, middle),
      targetLanguage,
      targetLocale,
      "split",
      note
    ),
    translateSegments(
      env,
      segments.slice(middle),
      targetLanguage,
      targetLocale,
      "split",
      note
    )
  ]);

  return {
    segments: [...left.segments, ...right.segments],
    // A split lost the job boundaries, so no per-job label survives it.
    sourceLocale: left.sourceLocale ?? right.sourceLocale
  };
};

const runStructureTranslation = async (
  env,
  contents,
  targetLanguage,
  targetLocale,
  contexts = [],
  onItemSettled = undefined
) => {
  const translate = async (segments, language, locale, stage, note, extra) =>
    translateSegments(env, segments, language, locale, stage, note, extra);

  if (contents.length === 1) {
    const { degraded, sourceLocale, translatedContent } =
      await translatePreservingStructure(
        contents[0],
        targetLanguage,
        targetLocale,
        translate,
        { context: contexts[0] }
      );
    const single = { degraded, sourceLocale, translatedContent };
    onItemSettled?.(0, single);

    return [single];
  }

  const packed = await translatePackedPreservingStructure(
    contents,
    targetLanguage,
    targetLocale,
    translate,
    { contexts, onItemSettled }
  );

  return packed.map((result) => ({
    degraded: result.degraded,
    sourceLocale: result.sourceLocale,
    translatedContent: result.translatedContent
  }));
};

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
const isStaleTranslationRow = (row, content, targetLocale) =>
  row.isNoop ||
  isTranslationEqualToSource(row.translatedContent, content) ||
  hasUntranslatedProse(row.translatedContent, content, targetLocale) ||
  hasCollapsedListLines(row.translatedContent, content) ||
  hasGluedSentences(row.translatedContent) ||
  (row.pipelineVersion !== TRANSLATION_PIPELINE_VERSION &&
    (collectSourceTypos(content).length > 0 ||
      hasLegacyFalseBareDomain(content)));

const toTranslationOutcome = (group, result) => {
  // An echo is a translation only when the model names the reader's language
  // and the strict gate agrees. A model that copies English and labels it as
  // the target language is still a failure, not "already in your language".
  if (isTranslationEqualToSource(result.translatedContent, group.content)) {
    // A list of handles, brands and amounts has no prose to translate, so the
    // echo is the correct answer. Reporting it as an error showed "Translation
    // failed" on a post that was already readable.
    if (!isProseLikeContent(group.content)) {
      return {
        cached: false,
        isNoop: true,
        sourceLocale: null,
        translatedContent: ""
      };
    }

    const verdict = getTranslationGateVerdict(
      group.content,
      group.targetLocale
    );

    if (
      result.sourceLocale === group.targetLocale &&
      verdict?.reason === "same-language"
    ) {
      return {
        cached: false,
        isNoop: true,
        sourceLocale: result.sourceLocale,
        translatedContent: ""
      };
    }

    /**
     * Malay and Indonesian share their function words, so the gate refuses to
     * pick one on purpose. For this pair only, the model's own label is the
     * evidence the gate cannot produce — without this, an honest "already
     * Malay" echo surfaced as a failed translation.
     */
    if (
      result.sourceLocale === group.targetLocale &&
      (group.targetLocale === "ms" || group.targetLocale === "id")
    ) {
      return {
        cached: false,
        isNoop: true,
        sourceLocale: result.sourceLocale,
        translatedContent: ""
      };
    }

    return { error: "Translation returned the source text" };
  }

  /**
   * A run that kept one paragraph in the source language is not a translation:
   * the reader gets a post that is half translated under a "translated from
   * English" label, and because the mixed text differs from the source nothing
   * downstream notices. Fail instead of caching it, so a retry can still
   * produce a clean row.
   */
  if (
    hasUntranslatedProse(
      result.translatedContent,
      group.content,
      group.targetLocale
    )
  ) {
    return { error: "Translation came back partly untranslated" };
  }

  return {
    cached: false,
    isNoop: false,
    sourceLocale:
      result.sourceLocale ?? detectConfidentSourceLocale(group.content),
    translatedContent: result.translatedContent
  };
};

const persistTranslation = (cache, group, outcome) => {
  // Skip rows are always treated as stale, so writing one only forces the
  // next reader to pay for the same call again.
  if (!cache || outcome.error || outcome.isNoop) {
    return;
  }

  cache.write(
    group.contentHash,
    group.targetLocale,
    {
      isNoop: outcome.isNoop,
      sourceLocale: outcome.sourceLocale,
      translatedContent: outcome.translatedContent
    },
    TRANSLATION_PIPELINE_VERSION
  );
};

const emitOutcome = (emit, group, outcome) => {
  const { isNoop, ...publicOutcome } = outcome;

  for (const id of group.ids) {
    emit({
      id,
      ...publicOutcome,
      noTranslationNeeded: isNoop
    });
  }
};

const translateGroup = (env, cache, group) => {
  const key = `${group.contentHash}:${group.targetLocale}`;
  const existing = inflightTranslations.get(key);

  if (existing) {
    return existing;
  }

  const promise = (async () => {
    try {
      const [result] = await runStructureTranslation(
        env,
        [group.content],
        group.targetLanguage,
        group.targetLocale,
        [group.context]
      );
      const outcome = toTranslationOutcome(group, result);

      persistTranslation(cache, group, outcome);

      return outcome;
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

const translatePackedGroups = async (env, cache, groups, onOutcome) => {
  const emittedIndexes = new Set();
  const fallbackPromises = [];

  const handleSettled = (index, result) => {
    if (emittedIndexes.has(index)) {
      return;
    }

    const group = groups[index];

    if (!group) {
      return;
    }

    if (!result || result.degraded) {
      emittedIndexes.add(index);
      fallbackPromises.push(
        translateGroup(env, cache, group).then((outcome) => {
          onOutcome(group, outcome);
        })
      );
      return;
    }

    emittedIndexes.add(index);
    const outcome = toTranslationOutcome(group, result);

    persistTranslation(cache, group, outcome);
    onOutcome(group, outcome);
  };

  try {
    const results = await runStructureTranslation(
      env,
      groups.map((group) => group.content),
      groups[0].targetLanguage,
      groups[0].targetLocale,
      groups.map((group) => group.context),
      handleSettled
    );

    groups.forEach((_, index) => {
      if (!emittedIndexes.has(index)) {
        handleSettled(index, results[index]);
      }
    });

    if (fallbackPromises.length) {
      await Promise.all(fallbackPromises);
    }
  } catch {
    await Promise.all(
      groups.map(async (group, index) => {
        if (emittedIndexes.has(index)) {
          return;
        }

        emittedIndexes.add(index);
        onOutcome(group, await translateGroup(env, cache, group));
      })
    );
  }
};

const runWithConcurrency = async (tasks, limit) => {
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

/**
 * `cacheOnly` serves rows that already exist and never calls the provider. A
 * prefetch for posts below the fold uses it so warming the reader's cache costs
 * nothing at the model; anything missing is translated once it is on screen.
 */
const runTranslationJob = async (
  env,
  cache,
  items,
  emit,
  options = { cacheOnly: false }
) => {
  const pendingItems = [];

  for (const item of items) {
    const validated = validateItem(item);

    if (validated.error) {
      emit({ error: validated.error, id: item.id });
      continue;
    }

    const prepared = prepareSourceContent(
      validated.content,
      validated.targetLocale
    );
    const content = prepared.content;
    const verdict = getTranslationGateVerdict(content, validated.targetLocale);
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
        // Traditional Chinese for a Simplified reader: the character map is
        // the translation, and it costs no provider call.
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

    pendingItems.push({
      content,
      context: validated.context,
      id: item.id,
      targetLanguage: validated.targetLanguage,
      targetLocale: validated.targetLocale
    });
  }

  if (!pendingItems.length) {
    return;
  }

  // Hash distinct source texts and their legacy keys concurrently instead of
  // awaiting SHA-256 serially per item.
  const distinctContents = [
    ...new Set(pendingItems.map((item) => item.content))
  ];
  const hashEntries = await Promise.all(
    distinctContents.map(async (content) => {
      const [contentHash, legacyHashes] = await Promise.all([
        hashTranslationContent(content),
        Promise.all(
          LEGACY_TRANSLATION_CACHE_VERSIONS.map((version) =>
            hashTranslationContent(
              withLegacyTranslationCacheVersion(content, version)
            )
          )
        )
      ]);

      return [content, { contentHash, legacyHashes }];
    })
  );
  const hashesByContent = new Map(hashEntries);
  const groups = new Map();

  for (const item of pendingItems) {
    const { contentHash, legacyHashes } = hashesByContent.get(item.content);
    const key = `${contentHash}:${item.targetLocale}`;
    const existingGroup = groups.get(key);

    if (existingGroup) {
      existingGroup.ids.push(item.id);
      continue;
    }

    groups.set(key, {
      content: item.content,
      contentHash,
      context: item.context,
      ids: [item.id],
      legacyHashes,
      targetLanguage: item.targetLanguage,
      targetLocale: item.targetLocale
    });
  }

  const lookupHashes = [
    ...new Set(
      [...groups.values()].flatMap((group) => [
        group.contentHash,
        ...group.legacyHashes
      ])
    )
  ];
  const lookupLocales = [
    ...new Set([...groups.values()].map((group) => group.targetLocale))
  ];
  const cachedRows = cache
    ? await cache.read(lookupHashes, lookupLocales)
    : new Map();

  if (cache && !cachedRows) {
    // A configured cache that cannot be read still translates rather than
    // failing the batch — Node traffic used to work with no cache at all.
    console.error("Translation cache unavailable; translating without it");
  }

  const hits = cachedRows ?? new Map();
  const misses = [];

  for (const group of groups.values()) {
    const hit = hits.get(`${group.contentHash}:${group.targetLocale}`);

    if (hit && !isStaleTranslationRow(hit, group.content, group.targetLocale)) {
      emitOutcome(emit, group, {
        cached: true,
        isNoop: hit.isNoop,
        sourceLocale: hit.sourceLocale,
        translatedContent: hit.translatedContent
      });
      continue;
    }

    const legacyHit = group.legacyHashes
      .map((hash) => hits.get(`${hash}:${group.targetLocale}`))
      .find(Boolean);

    if (
      legacyHit &&
      !isStaleTranslationRow(legacyHit, group.content, group.targetLocale)
    ) {
      emitOutcome(emit, group, {
        cached: true,
        isNoop: legacyHit.isNoop,
        sourceLocale: legacyHit.sourceLocale,
        translatedContent: legacyHit.translatedContent
      });
      cache?.write(
        group.contentHash,
        group.targetLocale,
        legacyHit,
        LEGACY_TRANSLATION_CACHE_VERSIONS[0]
      );
      continue;
    }

    misses.push(group);
  }

  if (!misses.length) {
    return;
  }

  if (options.cacheOnly) {
    for (const group of misses) {
      for (const id of group.ids) {
        emit({ id, notCached: true });
      }
    }

    return;
  }

  // Join any translation already running in-flight before forming new packs so
  // concurrent readers never pay twice for the same uncached post.
  const inflightJoins = [];
  const freshMisses = [];

  for (const group of misses) {
    const key = `${group.contentHash}:${group.targetLocale}`;
    const existing = inflightTranslations.get(key);

    if (existing) {
      inflightJoins.push(
        existing.then((outcome) => {
          emitOutcome(emit, group, outcome);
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
          await translatePackedGroups(env, cache, pack, (group, outcome) => {
            emitOutcome(emit, group, outcome);
          });
        }),
        ...solos.map((group) => async () => {
          emitOutcome(emit, group, await translateGroup(env, cache, group));
        })
      ],
      MAX_DEEPSEEK_CONCURRENCY
    )
  ]);
};

const collectTranslationJob = async (env, cache, items, options) => {
  const results = [];

  await runTranslationJob(
    env,
    cache,
    items,
    (result) => {
      results.push({ ...result, build: TRANSLATION_PIPELINE_VERSION });
    },
    options
  );

  const emittedIds = new Set(results.map((result) => result.id));

  for (const item of items) {
    if (!emittedIds.has(item?.id)) {
      results.push({ error: "Translation failed", id: item?.id });
    }
  }

  return results;
};

const streamTranslationJob = async (env, cache, res, items, options) => {
  res.statusCode = 200;
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", NDJSON_CONTENT_TYPE);

  try {
    await runTranslationJob(
      env,
      cache,
      items,
      (result) => {
        res.write(
          `${JSON.stringify({ ...result, build: TRANSLATION_PIPELINE_VERSION })}\n`
        );
      },
      options
    );
  } catch (error) {
    console.error("Translation stream failed:", error);
  } finally {
    res.end();
  }
};

export const createTranslateHandler = (env, options = {}) => {
  const cache = createTranslationCache(env);
  const consumeRateLimit =
    options.consumeRateLimit ?? createMemoryRateLimiter();

  return async (req, res) => {
    if (req.method !== "POST") {
      res.statusCode = 405;
      res.end();
      return;
    }

    const body = await readRequestBody(req);

    if (body === "too-large") {
      // Drop the unread remainder so the oversized body cannot keep occupying
      // the connection, and tell the client this socket will not be reused.
      sendJson(
        res,
        413,
        { message: "Translation request is too large" },
        { Connection: "close" }
      );
      return;
    }

    if (!body) {
      sendJson(res, 400, { message: "Invalid translation request" });
      return;
    }

    // A cache-only read is a lookup, not a translation: it never reaches the
    // provider, so a prefetch burst cannot bill for 60 model calls. It also gets
    // its own rate-limit bucket so prefetching cannot starve a visible post.
    const options = { cacheOnly: body.cacheOnly === true };
    const rateKey = options.cacheOnly
      ? `translate:cache-only:${await hashRateLimitKeyPart(clientIpFromIncomingMessage(req))}`
      : `translate:${await hashRateLimitKeyPart(clientIpFromIncomingMessage(req))}`;

    if (
      !consumeRateLimit(
        rateKey,
        options.cacheOnly
          ? TRANSLATE_CACHE_ONLY_RATE_LIMIT
          : TRANSLATE_RATE_LIMIT,
        TRANSLATE_RATE_WINDOW_SECONDS
      )
    ) {
      sendJson(
        res,
        429,
        { message: "Too many requests" },
        { "Retry-After": String(TRANSLATE_RATE_WINDOW_SECONDS) }
      );
      return;
    }

    if (Array.isArray(body.items)) {
      if (!body.items.length || body.items.length > MAX_BATCH_SIZE) {
        sendJson(res, 400, { message: "Invalid translation request" });
        return;
      }

      // Streaming lets cache hits and gated items reach the reader immediately
      // instead of waiting behind the slowest item in the same batch.
      if (req.headers.accept?.includes(NDJSON_CONTENT_TYPE)) {
        await streamTranslationJob(env, cache, res, body.items, options);
        return;
      }

      try {
        sendJson(res, 200, {
          results: await collectTranslationJob(env, cache, body.items, options)
        });
      } catch (error) {
        console.error("Translation handler error:", error);
        sendJson(res, 500, { message: "Translation request failed" });
      }

      return;
    }

    if (
      typeof body.content !== "string" ||
      typeof body.targetLocale !== "string"
    ) {
      sendJson(res, 400, { message: "Invalid translation request" });
      return;
    }

    let result;

    try {
      [result] = await collectTranslationJob(
        env,
        cache,
        [
          {
            content: body.content,
            context:
              typeof body.context === "string" ? body.context : undefined,
            id: "single",
            targetLocale: body.targetLocale
          }
        ],
        options
      );
    } catch (error) {
      console.error("Translation handler error:", error);
      sendJson(res, 500, { message: "Translation request failed" });
      return;
    }

    if (result?.error) {
      sendJson(res, 502, { message: result.error });
      return;
    }

    sendJson(res, 200, {
      build: TRANSLATION_PIPELINE_VERSION,
      cached: result?.cached ?? false,
      noTranslationNeeded: result?.noTranslationNeeded ?? false,
      notCached: result?.notCached ?? false,
      sourceLocale: result?.sourceLocale ?? null,
      translatedContent: result?.translatedContent ?? body.content
    });
  };
};
