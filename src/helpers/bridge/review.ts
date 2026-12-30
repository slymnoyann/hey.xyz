import type { BridgeQuote } from "./quotes";

/** A refresh is a separate review step, even if the route appears unchanged. */
export const reviewDecision = (
  quote: Pick<BridgeQuote, "expiresAt" | "priceImpactPercent">,
  accepted: boolean,
  now: number
) => {
  if (!Number.isFinite(quote.expiresAt) || now >= quote.expiresAt)
    return "refresh";
  if (
    !accepted &&
    quote.priceImpactPercent !== null &&
    quote.priceImpactPercent <= -3
  )
    return "acknowledge";
  return "confirm";
};
