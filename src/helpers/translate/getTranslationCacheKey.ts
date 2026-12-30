import type { Locale } from "@/i18n/types";

/**
 * Namespaces the in-memory and in-flight request keys only. It is intentionally
 * independent from the server pipeline version: bumping the prompt must never
 * invalidate translations that are already stored and paid for.
 *
 * This value is not sent over the wire any more. It used to be the request id
 * (`tr\0structure-v7\0<full post>`), which duplicated the post body in every
 * batch and kept a pipeline version from a year of builds in the payload.
 */
const TRANSLATION_CACHE_NAMESPACE = "client-v3";

export const getTranslationCacheKey = (
  content: string,
  locale: Locale
): string => `${locale}\u0000${TRANSLATION_CACHE_NAMESPACE}\u0000${content}`;
