import type { MutedWordDuration } from "@/helpers/mutedWords/types";

const DAY_MS = 86_400_000;

export const mutedWordExpiresAtFromDuration = (
  duration: MutedWordDuration
): string | null => {
  if (duration === "forever") {
    return null;
  }

  const days = duration === "24_hours" ? 1 : duration === "7_days" ? 7 : 30;

  return new Date(Date.now() + days * DAY_MS).toISOString();
};

export const isMutedWordExpired = (expiresAt: string | null): boolean => {
  if (!expiresAt) {
    return false;
  }

  const expiry = Date.parse(expiresAt);

  if (!Number.isFinite(expiry)) {
    return false;
  }

  return expiry <= Date.now();
};
