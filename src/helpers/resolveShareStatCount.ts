import { sanitizePostStatCount } from "@/helpers/sanitizePostStatCount";

/** Prefer a cached/client overlay when present; otherwise use embedded aggregates. */
export const resolveShareStatCount = (
  embedded: number,
  cached: number | undefined
): number => {
  const embeddedCount = sanitizePostStatCount(embedded);

  if (cached === undefined || cached === null) {
    return embeddedCount;
  }

  const cachedCount = sanitizePostStatCount(cached);

  if (cachedCount < embeddedCount) {
    return cachedCount;
  }

  return sanitizePostStatCount(Math.max(embeddedCount, cachedCount));
};
