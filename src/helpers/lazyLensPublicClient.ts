import type { PublicClient } from "viem";
import { PRIMARY_LENS_RPC_URL } from "@/data/rpcs";
import { whenServerViewGone } from "@/helpers/serverViewLayer";
import { whenPageSettled } from "@/helpers/whenPageSettled";

let lensPublicClientPromise: Promise<PublicClient> | null = null;

/**
 * Public client for background reads (premium badge, fee gates).
 * Loads a dedicated viem lite module so callers do not `import("viem")` at the
 * call site (keeps write paths out of the importer graph until this runs).
 */
export const getLazyLensPublicClient = async (): Promise<PublicClient> => {
  lensPublicClientPromise ??= (async () => {
    // These reads (premium badges, fee gates) are never the page's main
    // content. On a cold load, viem's ~70 KB of chunks and the RPC calls
    // otherwise compete with the post itself for the connection; they start
    // once the first view has painted (no-op on every later call).
    await whenPageSettled();
    await whenServerViewGone();

    const [{ createPublicClient, http }, { CHAIN }] = await Promise.all([
      import("@/helpers/viemPublicClientLite"),
      import("@/data/chain")
    ]);

    return createPublicClient({
      chain: CHAIN,
      transport: http(PRIMARY_LENS_RPC_URL, {
        batch: { batchSize: 50, wait: 16 }
      })
    });
  })();

  return lensPublicClientPromise;
};
