/**
 * Shared `post_translations` lookup for the Node `/api/translate` path.
 * Talks to PostgREST directly so the SSR server does not need supabase-js.
 *
 * Without SUPABASE_URL (or VITE_SUPABASE_URL) + SUPABASE_SERVICE_ROLE_KEY the
 * handler keeps its previous miss-everything behaviour.
 */

export const hashTranslationContent = async (content) => {
  const hashBuffer = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(content)
  );

  return Array.from(new Uint8Array(hashBuffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
};

const restHeaders = (serviceRoleKey) => ({
  Authorization: `Bearer ${serviceRoleKey}`,
  apikey: serviceRoleKey,
  "Content-Type": "application/json"
});

const MEMORY_CACHE_MAX_ENTRIES = 2000;
const MEMORY_CACHE_TTL_MS = 5 * 60_000;

export const createTranslationCache = (env, options = {}) => {
  const baseUrl = String(env.SUPABASE_URL || env.VITE_SUPABASE_URL || "")
    .trim()
    .replace(/\/$/, "");
  const serviceRoleKey = String(env.SUPABASE_SERVICE_ROLE_KEY || "").trim();

  if (!baseUrl || !serviceRoleKey) {
    return null;
  }

  const restUrl = `${baseUrl}/rest/v1/post_translations`;
  const headers = restHeaders(serviceRoleKey);
  // Keep Vitest handler tests deterministic against per-test fetch stubs unless
  // a test opts into memory caching explicitly.
  const useMemoryCache = options.memoryCache ?? !process.env.VITEST;
  const memoryRows = new Map();

  const readMemoryRow = (key, now) => {
    if (!useMemoryCache) {
      return null;
    }

    const entry = memoryRows.get(key);

    if (!entry) {
      return null;
    }

    if (now - entry.storedAt > MEMORY_CACHE_TTL_MS) {
      memoryRows.delete(key);
      return null;
    }

    // Refresh LRU order.
    memoryRows.delete(key);
    memoryRows.set(key, entry);
    return entry.row;
  };

  const writeMemoryRow = (key, row, now) => {
    if (!useMemoryCache) {
      return;
    }

    memoryRows.delete(key);
    memoryRows.set(key, { row, storedAt: now });

    while (memoryRows.size > MEMORY_CACHE_MAX_ENTRIES) {
      const oldestKey = memoryRows.keys().next().value;

      if (!oldestKey) {
        break;
      }

      memoryRows.delete(oldestKey);
    }
  };

  const read = async (hashes, targetLocales = []) => {
    const rows = new Map();

    if (!hashes.length) {
      return rows;
    }

    const now = Date.now();
    const uniqueLocales = [...new Set(targetLocales.filter(Boolean))];
    let hashesToFetch = hashes;

    if (useMemoryCache && uniqueLocales.length) {
      const missingHashes = [];

      for (const hash of hashes) {
        let allLocalesCached = true;

        for (const locale of uniqueLocales) {
          const key = `${hash}:${locale}`;
          const cached = readMemoryRow(key, now);

          if (cached) {
            rows.set(key, cached);
          } else {
            allLocalesCached = false;
          }
        }

        if (!allLocalesCached) {
          missingHashes.push(hash);
        }
      }

      if (!missingHashes.length) {
        return rows;
      }

      hashesToFetch = missingHashes;
    }

    const filter = hashesToFetch.map((hash) => `"${hash}"`).join(",");
    const localeFilter = uniqueLocales.length
      ? `&target_locale=in.(${uniqueLocales.map((locale) => `"${locale}"`).join(",")})`
      : "";
    const url = `${restUrl}?select=content_hash,target_locale,translated_content,source_locale,is_noop,pipeline_version&content_hash=in.(${filter})${localeFilter}`;

    try {
      const response = await fetch(url, { headers, method: "GET" });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(
          "Translation cache read failed:",
          response.status,
          errorText
        );
        return rows.size ? rows : null;
      }

      const data = await response.json();
      const fetchedAt = Date.now();

      for (const row of data ?? []) {
        const key = `${row.content_hash}:${row.target_locale}`;
        const normalized = {
          isNoop: Boolean(row.is_noop),
          pipelineVersion: row.pipeline_version ?? null,
          sourceLocale: row.source_locale ?? null,
          translatedContent: row.translated_content
        };
        rows.set(key, normalized);
        writeMemoryRow(key, normalized, fetchedAt);
      }

      return rows;
    } catch (error) {
      console.error("Translation cache read failed:", error);
      return rows.size ? rows : null;
    }
  };

  const write = (contentHash, targetLocale, row, pipelineVersion) => {
    writeMemoryRow(
      `${contentHash}:${targetLocale}`,
      {
        isNoop: Boolean(row.isNoop),
        pipelineVersion: pipelineVersion ?? null,
        sourceLocale: row.sourceLocale ?? null,
        translatedContent: row.translatedContent
      },
      Date.now()
    );

    void fetch(`${restUrl}?on_conflict=content_hash,target_locale`, {
      body: JSON.stringify({
        content_hash: contentHash,
        is_noop: row.isNoop,
        pipeline_version: pipelineVersion,
        source_locale: row.sourceLocale,
        target_locale: targetLocale,
        translated_content: row.translatedContent
      }),
      headers: {
        ...headers,
        Prefer: "resolution=merge-duplicates,return=minimal"
      },
      method: "POST"
    }).then(
      async (response) => {
        if (!response.ok) {
          const errorText = await response.text();
          console.error(
            "Translation cache write failed:",
            response.status,
            errorText
          );
        }
      },
      (error) => {
        // Fire-and-forget: a rejected fetch must not escape as an unhandled
        // rejection, which Node escalates to a process exit.
        console.error("Translation cache write failed:", error);
      }
    );
  };

  return {
    clearMemoryCache: () => memoryRows.clear(),
    read,
    write
  };
};
