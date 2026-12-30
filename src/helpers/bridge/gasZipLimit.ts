import { fetchGasZipQuote } from "@/helpers/gaszip/api";

/** Dollars to ask with, from the most Gas.zip has been seen to carry. */
const STEPS_USD = [100, 80, 60, 40, 20] as const;

export interface GasZipLimitRequest {
  address: string;
  fromChainId: number;
  /** Of the paying coin, which has eighteen decimals like all it takes. */
  priceUsd: number;
  toChainId: number;
}

/**
 * The most Gas.zip takes for a pair right now, in the coin's smallest units.
 *
 * It fills up gas tanks, so it carries small sums only, and how small changes
 * with what it holds on the other side. For more it just says "please try
 * again", never how much would do. So a few round sums are tried at once and
 * the largest that gets a price is the answer; null when none does.
 */
export const findGasZipLimit = async ({
  address,
  fromChainId,
  priceUsd,
  toChainId
}: GasZipLimitRequest): Promise<bigint | null> => {
  const amounts = STEPS_USD.map(
    (usd) => BigInt(Math.floor((usd / priceUsd) * 1e4)) * 10n ** 14n
  );
  const answers = await Promise.all(
    amounts.map((amount) =>
      amount > 0n
        ? fetchGasZipQuote({
            depositChainId: fromChainId,
            depositWei: amount.toString(),
            fromAddress: address,
            outboundChainId: toChainId,
            toAddress: address
          }).catch(() => null)
        : null
    )
  );
  const best = answers.findIndex((answer) => answer !== null);

  return best === -1 ? null : amounts[best];
};
