import type { Client, Hex, TransactionReceipt } from "viem";
import { getTransactionReceipt, waitForTransactionReceipt } from "viem/actions";
import { onPageReturn } from "@/helpers/onPageReturn";

const POLL_MS = 1000;
/** viem's own wait is only there to notice a transaction that was replaced. */
const REPLACEMENT_POLL_MS = 4000;
const DEFAULT_TIMEOUT_MS = 180_000;
/** A slow RPC is not asked more than this many times at once. */
const MAX_OPEN = 2;

/**
 * Waits until the network has a transaction, and not a second longer. It asks
 * for the receipt itself, every second and again at each return to the page: a
 * phone puts a page to sleep while the wallet app is open, and one RPC that
 * trails behind must not keep a finished transaction looking unfinished.
 *
 * Throws where it was reverted, or cancelled in the wallet.
 */
export const waitForReceipt = async (
  client: Client,
  { hash, timeoutMs = DEFAULT_TIMEOUT_MS }: { hash: Hex; timeoutMs?: number }
): Promise<TransactionReceipt> => {
  let isCancelled = false;

  const receipt = await new Promise<TransactionReceipt>((resolve, reject) => {
    let isOver = false;
    const end = (settle: () => void) => {
      if (!isOver) {
        isOver = true;
        clearInterval(timer);
        stopListening();
        settle();
      }
    };
    let open = 0;
    const look = async () => {
      open += 1;

      try {
        const found = await getTransactionReceipt(client, { hash });
        end(() => resolve(found));
      } catch {
        // Not there yet, or the RPC is out of reach: the next look may tell.
      } finally {
        open -= 1;
      }
    };
    const timer = setInterval(() => {
      if (open < MAX_OPEN) {
        void look();
      }
    }, POLL_MS);
    const stopListening = onPageReturn(() => void look());

    void look();
    waitForTransactionReceipt(client, {
      hash,
      onReplaced: ({ reason }) => {
        isCancelled = reason !== "repriced";
      },
      pollingInterval: REPLACEMENT_POLL_MS,
      timeout: timeoutMs
    }).then(
      (found) => end(() => resolve(found)),
      // Giving up is not a verdict: one last look before the bad news.
      (error: unknown) => look().then(() => end(() => reject(error)))
    );
  });

  if (isCancelled) {
    throw new Error("Transaction was replaced");
  }

  if (receipt.status === "reverted") {
    throw new Error("Transaction reverted on-chain");
  }

  return receipt;
};
