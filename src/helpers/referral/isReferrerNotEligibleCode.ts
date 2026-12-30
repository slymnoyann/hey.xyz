const REFERRER_NOT_ELIGIBLE_CODES = new Set([
  "referrer_not_premium",
  "referrer_not_ultra"
]);

export const isReferrerNotEligibleCode = (code?: string): boolean =>
  Boolean(code && REFERRER_NOT_ELIGIBLE_CODES.has(code));
