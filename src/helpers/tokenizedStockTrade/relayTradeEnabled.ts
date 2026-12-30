import { getRelayTradeFunctionUrl } from "@/helpers/supabase/getSupabaseConfig";

/**
 * Whether the Relay quote proxy is configured for this build.
 *
 * Kept in its own leaf module so the stock card and the wallet's balance rows
 * can ask without pulling in the trade engine: this only reads the Supabase
 * URL, where the quoting client would drag `viem` onto the feed graph
 * (docs/perf-js.md).
 *
 * The answer is fixed at build time, so it is computed once and cached rather
 * than re-read for every row of a wallet list.
 */
let isEnabled: boolean | null = null;

export const isRelayTradeEnabled = (): boolean => {
  if (isEnabled === null) {
    isEnabled = getRelayTradeFunctionUrl() !== null;
  }

  return isEnabled;
};
