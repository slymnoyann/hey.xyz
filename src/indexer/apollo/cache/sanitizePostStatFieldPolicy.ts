import type { FieldPolicy } from "@apollo/client";
import { sanitizePostStatCount } from "@/helpers/sanitizePostStatCount";

/**
 * Sanitize stored counts, but never invent `0` for a missing field.
 * Returning 0 on undefined made Apollo treat incomplete PostStats as
 * complete, so cache-first feeds kept zeros and never re-fetched aggregates.
 */
const sanitizePostStatFieldPolicy: FieldPolicy<number> = {
  read(value) {
    if (value == null) {
      return undefined;
    }

    return sanitizePostStatCount(value);
  }
};

export default sanitizePostStatFieldPolicy;
