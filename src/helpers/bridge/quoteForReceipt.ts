import type { BridgeQuote } from "@/helpers/bridge/quotes";

/** A guess, the answer to it, and one more where the fee is not a plain share. */
const MAX_ROUNDS = 3;
/** A little over what is wanted counts as it: 0.2%. */
const ENOUGH = { of: 1000n, upTo: 1002n } as const;
/** Asked for on top, so the next answer is not a hair short again: 0.03%. */
const MARGIN = { of: 10_000n, with: 10_003n } as const;
/** Figures that matter in what is paid; the rest is noise in a wallet. */
const PAY_FIGURES = 8;

/** Up to eight figures that matter, never down: less would bring too little. */
export const tidyPay = (raw: bigint): bigint => {
  const extra = raw.toString().length - PAY_FIGURES;

  if (extra <= 0) {
    return raw;
  }

  const step = 10n ** BigInt(extra);

  return ((raw + step - 1n) / step) * step;
};

/**
 * Finds what to pay for a fixed amount to arrive.
 *
 * Most carriers only answer the other question, how much arrives for so much
 * paid. So a guess is asked for, corrected by what came back, and asked for
 * again until the answer brings what was wanted. A carrier that takes the
 * question as it is gets there with the first one. Null when none does.
 */
export const quoteForReceipt = async ({
  ask,
  firstPay,
  wanted
}: {
  ask: (payRaw: bigint) => Promise<BridgeQuote | null>;
  firstPay: bigint;
  /** In the smallest units of what arrives. */
  wanted: bigint;
}): Promise<BridgeQuote | null> => {
  let best: BridgeQuote | null = null;
  let pay = tidyPay(firstPay);

  for (let round = 0; round < MAX_ROUNDS && pay > 0n; round += 1) {
    const quote = await ask(pay);

    if (!quote || quote.receiveRaw <= 0n || quote.payRaw <= 0n) {
      return best;
    }

    if (quote.receiveRaw >= wanted) {
      if (quote.receiveRaw * ENOUGH.of <= wanted * ENOUGH.upTo) {
        return quote;
      }

      best = best && best.payRaw <= quote.payRaw ? best : quote;
    }

    pay = tidyPay(
      (quote.payRaw * wanted * MARGIN.with) / (quote.receiveRaw * MARGIN.of) +
        1n
    );
  }

  return best;
};
