import type { CombinedAuthorEarningsKey } from "@/helpers/socialPaymentCombinedAuthorEarnings";
import type { AuthorSocialPaymentEarningsBreakdown } from "@/helpers/socialPaymentEarningsPostHelpers";
import { getSupabaseConfig } from "@/helpers/supabase/getSupabaseConfig";

/**
 * Post earnings from `author_payout_events`, which the five-minute sync fills
 * from the same contract events. Reading the chain took the wallet library and
 * three log scans per opened post.
 */

/** The sync trails the chain by up to five minutes; two runs are certain. */
const CHAIN_AFTER_PAYMENT_MS = 10 * 60_000;
const WEI_PATTERN = /^\d+$/;

let chainUntil = 0;
let isMissing = false;

/** Someone in this tab just paid: show it now, not after the next sync. */
export const preferChainEarnings = (): void => {
  chainUntil = Date.now() + CHAIN_AFTER_PAYMENT_MS;
};

export const resetStoredAuthorEarningsForTests = (): void => {
  chainUntil = 0;
  isMissing = false;
};

const sumRows = (
  rows: readonly unknown[],
  kind: "hub" | "rule",
  feedAddress: string,
  postId: bigint
): bigint => {
  let total = 0n;

  for (const row of rows as Record<string, unknown>[]) {
    if (
      row?.kind === kind &&
      row.post_id === postId.toString() &&
      String(row.feed_address).toLowerCase() === feedAddress.toLowerCase() &&
      typeof row.author_wei === "string" &&
      WEI_PATTERN.test(row.author_wei)
    ) {
      total += BigInt(row.author_wei);
    }
  }

  return total;
};

/** `null` when the chain has to answer. */
export const readStoredAuthorEarnings = async ({
  feedAddress,
  payoutAuthor,
  postId,
  threadRootPostId
}: CombinedAuthorEarningsKey): Promise<AuthorSocialPaymentEarningsBreakdown | null> => {
  const config = getSupabaseConfig();

  if (!config || isMissing || Date.now() < chainUntil) {
    return null;
  }

  try {
    const response = await fetch(
      `${config.url}/rest/v1/rpc/get_post_author_earnings`,
      {
        body: JSON.stringify({
          p_author: payoutAuthor.toLowerCase(),
          p_post_ids: [postId.toString()],
          p_root_ids: [threadRootPostId.toString()]
        }),
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${config.anonKey}`,
          apikey: config.anonKey,
          "Content-Type": "application/json"
        },
        method: "POST",
        priority: "low"
      }
    );

    if (response.status === 404) {
      isMissing = true;
    }

    const rows = response.ok ? ((await response.json()) as unknown) : null;

    if (!Array.isArray(rows)) {
      return null;
    }

    const actionHubWei = sumRows(rows, "hub", feedAddress, postId);
    const postRuleWei = sumRows(rows, "rule", feedAddress, threadRootPostId);

    return {
      actionHubWei,
      postRuleWei,
      totalWei: actionHubWei + postRuleWei
    };
  } catch {
    return null;
  }
};
