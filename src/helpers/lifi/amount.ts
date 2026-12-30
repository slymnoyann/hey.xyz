import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { resolveLocaleTag } from "@/helpers/intl/localeTag";
import type { Locale } from "@/i18n/types";

const DECIMAL_AMOUNT_PATTERN = /^\d+(\.\d+)?$/;

const separatorCache = new Map<string, { decimal: string; group: string }>();

const getLocaleSeparators = (
  locale: Locale = "en"
): { decimal: string; group: string } => {
  const tag = resolveLocaleTag(locale);
  const cached = separatorCache.get(tag);

  if (cached) {
    return cached;
  }

  const parts = new Intl.NumberFormat(tag).formatToParts(1000.1);
  const group = parts.find((part) => part.type === "group")?.value ?? ",";
  const decimal = parts.find((part) => part.type === "decimal")?.value ?? ".";
  const result = { decimal, group };
  separatorCache.set(tag, result);
  return result;
};

/** Whole-unit decimal text to the token's smallest unit. */
export const parseDecimalAmount = (
  value: string,
  decimals: number
): bigint | null => {
  const trimmed = value.trim();

  if (
    !DECIMAL_AMOUNT_PATTERN.test(trimmed) ||
    !Number.isInteger(decimals) ||
    decimals < 0
  ) {
    return null;
  }

  const [whole, fraction = ""] = trimmed.split(".");

  if (fraction.length > decimals) {
    return null;
  }

  const padded = fraction.padEnd(decimals, "0");
  const raw = `${whole}${padded}`.replace(/^0+(?=\d)/, "");

  if (raw === "0") {
    return null;
  }

  return BigInt(raw);
};

/** Smallest-unit integer to a trimmed decimal string. */
export const formatRawAmount = (value: bigint, decimals: number): string => {
  if (decimals <= 0) {
    return value.toString();
  }

  const negative = value < 0n;
  const raw = (negative ? -value : value)
    .toString()
    .padStart(decimals + 1, "0");
  const whole = raw.slice(0, raw.length - decimals);
  const fraction = raw.slice(raw.length - decimals).replace(/0+$/, "");
  const text = fraction ? `${whole}.${fraction}` : whole;

  return negative ? `-${text}` : text;
};

const SUBSCRIPTS = ["₀", "₁", "₂", "₃", "₄", "₅", "₆", "₇", "₈", "₉"];

const groupThousands = (whole: string, groupSeparator: string): string =>
  whole.replace(/\B(?=(\d{3})+(?!\d))/g, groupSeparator);

/**
 * Balance text: grouped thousands, four fraction digits, subscript zeros for
 * dust, and M/B for very large amounts.
 */
export const formatBalanceLabel = (
  value: bigint,
  decimals: number,
  locale: Locale = "en"
): string => {
  const exact = formatRawAmount(value, decimals);
  const negative = exact.startsWith("-");
  const unsigned = negative ? exact.slice(1) : exact;
  const [whole, fraction = ""] = unsigned.split(".");
  const numeric = Number(unsigned);
  const { decimal, group } = getLocaleSeparators(locale);

  if (Number.isFinite(numeric) && numeric >= 1_000_000_000) {
    return `${negative ? "-" : ""}${formatLocaleNumber(
      numeric / 1_000_000_000,
      { maximumFractionDigits: 2, minimumFractionDigits: 2 },
      locale
    )}B`;
  }

  if (Number.isFinite(numeric) && numeric >= 1_000_000) {
    return `${negative ? "-" : ""}${formatLocaleNumber(
      numeric / 1_000_000,
      { maximumFractionDigits: 2, minimumFractionDigits: 2 },
      locale
    )}M`;
  }

  const leadingZeros = fraction.match(/^0*/)?.[0].length ?? 0;

  if (whole === "0" && leadingZeros >= 4 && fraction.length > leadingZeros) {
    const digits = String(leadingZeros)
      .split("")
      .map((digit) => SUBSCRIPTS[Number(digit)])
      .join("");
    const rest = fraction.slice(leadingZeros, leadingZeros + 3);

    return `${negative ? "-" : ""}0${decimal}0${digits}${rest}`;
  }

  const shownFraction = fraction.slice(0, 4);

  return `${negative ? "-" : ""}${groupThousands(whole, group)}${shownFraction ? `${decimal}${shownFraction}` : ""}`;
};

/** Route amounts stay comparable: always six digits after the decimal. */
export const formatRouteAmount = (
  value: bigint,
  decimals: number,
  locale: Locale = "en"
): string => {
  const exact = formatRawAmount(value, decimals);
  const negative = exact.startsWith("-");
  const unsigned = negative ? exact.slice(1) : exact;
  const [whole, fraction = ""] = unsigned.split(".");
  const shown = fraction.padEnd(6, "0").slice(0, 6);
  const { decimal, group } = getLocaleSeparators(locale);

  return `${negative ? "-" : ""}${groupThousands(whole, group)}${decimal}${shown}`;
};

/** USD line. Positive dust under one cent stays a threshold, not a fake zero. */
export const formatUsdLabel = (
  value: number | null,
  locale: Locale = "en"
): string => {
  if (value === null || !Number.isFinite(value) || value === 0) {
    return "";
  }

  if (value > 0 && value < 0.01) {
    return `<$${formatLocaleNumber(
      0.01,
      { maximumFractionDigits: 2, minimumFractionDigits: 2 },
      locale
    )}`;
  }

  return `$${formatLocaleNumber(
    value,
    { maximumFractionDigits: 2, minimumFractionDigits: 2 },
    locale
  )}`;
};

/** Localized zero-dollar placeholder for idle bridge wells (`$0.00` / `$0,00`). */
export const formatUsdZero = (locale: Locale = "en"): string =>
  `$${formatLocaleNumber(
    0,
    { maximumFractionDigits: 2, minimumFractionDigits: 2 },
    locale
  )}`;
