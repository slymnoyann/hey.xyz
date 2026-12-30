/**
 * Reads stored post translations straight from Postgres (`get_post_translations`
 * over PostgREST) instead of through the `translate` Edge Function.
 *
 * Most translate calls only read a row another reader already paid for, and
 * every one of them counted against the Edge Function quota. This lookup costs
 * a database read; only content it cannot answer goes to the function.
 *
 * Keys match the function exactly: SHA-256 of the trimmed content, plus the
 * legacy keys that folded a cache version into the hash. Whether a row is still
 * usable is decided by the caller, with the same rules the function applies.
 */

import { getSupabaseConfig } from "@/helpers/supabase/getSupabaseConfig";
import {
  LEGACY_TRANSLATION_CACHE_VERSIONS,
  MAX_CONTENT_LENGTH,
  withLegacyTranslationCacheVersion
} from "../../../supabase/functions/_shared/translationConstants";

export interface StoredTranslationRow {
  isNoop: boolean;
  pipelineVersion: string | null;
  sourceLocale: string | null;
  translatedContent: string;
}

export interface StoredTranslationRows {
  current: StoredTranslationRow | null;
  /** Rows written under a legacy key, in `LEGACY_TRANSLATION_CACHE_VERSIONS` order. */
  legacy: StoredTranslationRow[];
}

const LOOKUP_TIMEOUT_MS = 4000;
const HASH_PATTERN = /^[0-9a-f]{64}$/;
const HAN_SCRIPT_REGEX = /\p{Script=Han}/u;

/**
 * The function converts Traditional Chinese to Simplified before hashing for a
 * `zh` reader, which the client does not reproduce; those go to the function.
 */
export const canLookUpStoredTranslation = (
  content: string,
  locale: string
): boolean =>
  content.length > 0 &&
  content.length <= MAX_CONTENT_LENGTH &&
  !(locale === "zh" && HAN_SCRIPT_REGEX.test(content));

const sha256Hex = async (value: string): Promise<string> => {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value)
  );

  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
};

export const hashTranslationContent = async (
  content: string
): Promise<{ current: string; legacy: string[] }> => {
  const [current, ...legacy] = await Promise.all([
    sha256Hex(content),
    ...LEGACY_TRANSLATION_CACHE_VERSIONS.map((version) =>
      sha256Hex(withLegacyTranslationCacheVersion(content, version))
    )
  ]);

  return { current: current as string, legacy };
};

export const isStoredTranslationLookupAvailable = (): boolean =>
  Boolean(getSupabaseConfig()) &&
  typeof crypto !== "undefined" &&
  Boolean(crypto.subtle);

const toRow = (raw: unknown): [string, StoredTranslationRow] | null => {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const record = raw as Record<string, unknown>;
  const hash = record.content_hash;

  if (typeof hash !== "string" || !HASH_PATTERN.test(hash)) {
    return null;
  }

  if (typeof record.translated_content !== "string") {
    return null;
  }

  return [
    hash,
    {
      isNoop: record.is_noop === true,
      pipelineVersion:
        typeof record.pipeline_version === "string"
          ? record.pipeline_version
          : null,
      sourceLocale:
        typeof record.source_locale === "string" ? record.source_locale : null,
      translatedContent: record.translated_content
    }
  ];
};

type LookupConfig = { anonKey: string; url: string };

export type StoredTranslationRequest = (
  hashes: readonly string[],
  locale: string,
  signal: AbortSignal
) => Promise<unknown>;

const requestRowsWith =
  (config: LookupConfig): StoredTranslationRequest =>
  async (hashes, locale, signal) => {
    const response = await fetch(
      `${config.url}/rest/v1/rpc/get_post_translations`,
      {
        body: JSON.stringify({ p_hashes: hashes, p_locale: locale }),
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${config.anonKey}`,
          apikey: config.anonKey,
          "Content-Type": "application/json"
        },
        method: "POST",
        signal
      }
    );

    if (!response.ok) {
      throw new Error(`Translation lookup failed (${response.status})`);
    }

    return response.json();
  };

/** Translations alone, with the app's own keys. */
export const requestStoredTranslationRows: StoredTranslationRequest = async (
  hashes,
  locale,
  signal
) => {
  const config = getSupabaseConfig();

  return config ? requestRowsWith(config)(hashes, locale, signal) : [];
};

/**
 * Stored rows for each content in one target locale, keyed by the content as
 * given. Throws when the lookup itself fails, so the caller can fall back to
 * the function instead of treating every post as untranslated.
 */
export const lookupStoredTranslations = async (
  contents: readonly string[],
  locale: string,
  signal?: AbortSignal,
  /** The server view passes the keys PHP embedded; the app reads its env. */
  config: LookupConfig | null = getSupabaseConfig(),
  request?: StoredTranslationRequest
): Promise<Map<string, StoredTranslationRows>> => {
  const result = new Map<string, StoredTranslationRows>();

  if (!config || contents.length === 0) {
    return result;
  }

  const unique = [...new Set(contents)];
  const hashes = await Promise.all(unique.map(hashTranslationContent));
  const allHashes = [
    ...new Set(hashes.flatMap((entry) => [entry.current, ...entry.legacy]))
  ];

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), LOOKUP_TIMEOUT_MS);
  const handleAbort = () => controller.abort();
  signal?.addEventListener("abort", handleAbort, { once: true });

  let payload: unknown;

  try {
    payload = await (request ?? requestRowsWith(config))(
      allHashes,
      locale,
      controller.signal
    );
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener("abort", handleAbort);
  }

  const rowsByHash = new Map<string, StoredTranslationRow>();

  for (const raw of Array.isArray(payload) ? payload : []) {
    const row = toRow(raw);

    if (row) {
      rowsByHash.set(row[0], row[1]);
    }
  }

  unique.forEach((content, index) => {
    const entry = hashes[index];

    if (!entry) {
      return;
    }

    result.set(content, {
      current: rowsByHash.get(entry.current) ?? null,
      legacy: entry.legacy
        .map((hash) => rowsByHash.get(hash))
        .filter((row): row is StoredTranslationRow => Boolean(row))
    });
  });

  return result;
};
