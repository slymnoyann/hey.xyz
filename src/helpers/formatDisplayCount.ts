import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";

interface FormatDisplayCountOptions {
  isCapped?: boolean;
}

const formatScaledCount = (
  absoluteValue: number,
  divisor: number,
  suffix: string
): string => {
  const scaled = Math.round((absoluteValue / divisor) * 10) / 10;
  const digits = Number.isInteger(scaled)
    ? scaled.toFixed(0)
    : scaled.toFixed(1);

  return `${digits}${suffix}`;
};

/**
 * Compact counts use the same Latin suffixes in every language.
 * Thousands are `K` (never `B`, which Turkish compact notation uses for "bin").
 * Millions and above stay on `M` so the letter B never appears.
 */
const formatCompactCount = (value: number): string => {
  const absoluteValue = Math.abs(value);
  const sign = value < 0 ? "-" : "";

  if (absoluteValue < 1000) {
    return `${sign}${Math.round(absoluteValue)}`;
  }

  if (absoluteValue < 10_000) {
    return `${sign}${formatScaledCount(absoluteValue, 1000, "K")}`;
  }

  if (absoluteValue < 1_000_000) {
    return `${sign}${Math.round(absoluteValue / 1000)}K`;
  }

  if (absoluteValue < 10_000_000) {
    return `${sign}${formatScaledCount(absoluteValue, 1_000_000, "M")}`;
  }

  return `${sign}${Math.round(absoluteValue / 1_000_000)}M`;
};

export const formatDisplayCount = (
  value: number,
  options?: FormatDisplayCountOptions
): string => {
  if (!Number.isFinite(value)) {
    return "";
  }

  const formatted = formatCompactCount(value);

  if (options?.isCapped) {
    return `${formatted}+`;
  }

  return formatted;
};

export const formatDisplayCountFull = (
  value: number,
  options?: FormatDisplayCountOptions
): string => {
  if (!Number.isFinite(value)) {
    return "";
  }

  const formatted = formatLocaleNumber(value);

  if (options?.isCapped) {
    return `${formatted}+`;
  }

  return formatted;
};
