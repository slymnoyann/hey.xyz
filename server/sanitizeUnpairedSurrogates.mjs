/**
 * Keep valid emoji pairs. Drop unpaired UTF-16 surrogates, leftover JSON
 * escapes like `\ude80`, orphan emoji variation selectors (`\️`), replacement
 * diamonds, and empty `**\**` wrappers that Google flags and that translators
 * copy into visible post text.
 */
const SURROGATE_PAIR_ESCAPE =
  /\\u([dD][89ABab][0-9a-fA-F]{2})\\u([dD][C-Fc-f][0-9a-fA-F]{2})/g;
const SURROGATE_ESCAPE = /\\u[dD][89A-Fa-f][0-9a-fA-F]{2}/g;
const SURROGATE_CODE_UNITS = /[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]/g;
const REPLACEMENT_CHAR = /\uFFFD\\?|\\\uFFFD/g;
const VARIATION_SELECTOR_ESCAPE = /\\ufe0[ef]|\\u200d/gi;
const DANGLING_UNICODE_ESCAPE = /\\u(?![0-9a-fA-F]{4})/g;
const BACKSLASH_VARIATION_SELECTOR = /\\[\uFE0E\uFE0F]/g;
const ORPHAN_VARIATION_SELECTOR = /[\uFE0E\uFE0F]+(?=\*{1,2}|#)/g;
const BACKSLASH_BEFORE_EMPHASIS = /\\(?=\*{2})/g;
const BROKEN_EMPHASIS = /\*{2}[\s\\\uFFFD]*\*{2}/g;
const GLUED_TOPIC_TAG = /([.!?…,;:])([#$][A-Za-z])/g;

const codePointFromSurrogatePair = (high, low) =>
  0x10000 + ((high - 0xd800) << 10) + (low - 0xdc00);

export const sanitizeUnpairedSurrogates = (value) => {
  if (typeof value !== "string" || value.length === 0) {
    return value;
  }

  const repaired = value.replace(
    SURROGATE_PAIR_ESCAPE,
    (_match, highHex, lowHex) => {
      const high = Number.parseInt(highHex, 16);
      const low = Number.parseInt(lowHex, 16);

      if (!Number.isFinite(high) || !Number.isFinite(low)) {
        return "";
      }

      try {
        return String.fromCodePoint(codePointFromSurrogatePair(high, low));
      } catch {
        return "";
      }
    }
  );

  return repaired
    .replace(SURROGATE_ESCAPE, "")
    .replace(SURROGATE_CODE_UNITS, (match) => (match.length === 2 ? match : ""))
    .replace(REPLACEMENT_CHAR, "")
    .replace(VARIATION_SELECTOR_ESCAPE, "")
    .replace(DANGLING_UNICODE_ESCAPE, "")
    .replace(BACKSLASH_VARIATION_SELECTOR, "")
    .replace(ORPHAN_VARIATION_SELECTOR, "")
    .replace(BACKSLASH_BEFORE_EMPHASIS, "")
    .replace(BROKEN_EMPHASIS, "")
    .replace(GLUED_TOPIC_TAG, "$1 $2");
};

export const encodeURIComponentSafe = (value) =>
  encodeURIComponent(sanitizeUnpairedSurrogates(value));

export const sanitizeJsonValue = (value) => {
  if (typeof value === "string") {
    return sanitizeUnpairedSurrogates(value);
  }

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeJsonValue(item));
  }

  if (value && typeof value === "object") {
    const next = {};

    for (const [key, entry] of Object.entries(value)) {
      next[key] = sanitizeJsonValue(entry);
    }

    return next;
  }

  return value;
};
