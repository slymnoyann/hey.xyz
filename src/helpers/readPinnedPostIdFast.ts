import { CONTRACTS } from "@/data/contracts";
import { PRIMARY_LENS_RPC_URL } from "@/data/rpcs";
import { readServerViewSeededPinnedPostId } from "@/helpers/serverViewSeed";

/** `pinnedPosts(address)`; the test checks it against viem. */
const PINNED_POSTS_SELECTOR = "0x9f30c1d0";
const TIMEOUT_MS = 3000;

/**
 * The profile's pinned post id with one plain `eth_call`.
 *
 * A profile feed holds its first paint for this value, and the shared Lens
 * client only starts after the page has painted (it loads viem), so the posts
 * were on hand for three seconds while the reader looked at a skeleton.
 * Resolves null on any doubt; the caller then uses the shared client.
 */
export const readPinnedPostIdFast = async (
  address: string
): Promise<bigint | null> => {
  const seeded = readServerViewSeededPinnedPostId(address);

  if (seeded !== undefined) {
    return seeded;
  }

  try {
    const response = await fetch(PRIMARY_LENS_RPC_URL, {
      body: JSON.stringify({
        id: 1,
        jsonrpc: "2.0",
        method: "eth_call",
        params: [
          {
            data: `${PINNED_POSTS_SELECTOR}${address.slice(2).toLowerCase().padStart(64, "0")}`,
            to: CONTRACTS.pinPostAccountAction
          },
          "latest"
        ]
      }),
      credentials: "omit",
      headers: { "content-type": "application/json" },
      method: "POST",
      signal: AbortSignal.timeout(TIMEOUT_MS)
    });
    const { result } = (await response.json()) as { result?: unknown };

    return typeof result === "string" && /^0x[0-9a-f]{64}$/i.test(result)
      ? BigInt(result)
      : null;
  } catch {
    return null;
  }
};
