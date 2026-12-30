import type {
  Account,
  Address,
  Chain,
  Hex,
  PublicClient,
  WalletClient
} from "viem";
import isUserRejectedError from "@/helpers/isUserRejectedError";
import { onPageReturn } from "@/helpers/onPageReturn";

/** The wallet gets this long to answer by itself. */
const FIRST_LOOK_MS = 5000;
const LOOK_AGAIN_MS = 4000;
/** Where a network keeps no past, this many of its last blocks are read. */
const MAX_BLOCKS_READ = 60;
const BLOCKS_AT_ONCE = 5;

interface SentRequest {
  chain: Chain;
  data: Hex;
  gas?: bigint;
  to: Address;
  value: bigint;
}

/** Where a sender stood before the wallet was asked. */
interface Start {
  block: bigint;
  nonce: number;
}

const isSame = (
  transaction: { from: string; input: string; to: string | null },
  sender: Address,
  { data, to }: Pick<SentRequest, "data" | "to">
): boolean =>
  transaction.from.toLowerCase() === sender.toLowerCase() &&
  transaction.to?.toLowerCase() === to.toLowerCase() &&
  // A wallet may add to the calldata, but not change what is called.
  transaction.input.slice(0, 10).toLowerCase() ===
    data.slice(0, 10).toLowerCase();

const readBlock = async (client: PublicClient, blockNumber: bigint) =>
  (await client.getBlock({ blockNumber, includeTransactions: true }))
    .transactions;

/** The block a sender's transaction went into: the first that counts it. */
const findBlockOf = async (
  client: PublicClient,
  address: Address,
  nonce: number,
  [first, last]: [bigint, bigint]
): Promise<bigint> => {
  let low = first;
  let high = last;

  while (low < high) {
    const middle = (low + high) / 2n;
    const count = await client.getTransactionCount({
      address,
      blockNumber: middle
    });

    if (count > nonce) {
      high = middle;
    } else {
      low = middle + 1n;
    }
  }

  return low;
};

/**
 * A transaction the wallet never reported. Null while there is none: nothing of
 * the sender's has gone through since, or only something else.
 */
export const findSentTransaction = async (
  client: PublicClient,
  address: Address,
  start: Start,
  request: Pick<SentRequest, "data" | "to">
): Promise<Hex | null> => {
  const count = await client.getTransactionCount({
    address,
    blockTag: "latest"
  });

  if (count <= start.nonce) {
    return null;
  }

  const latest = await client.getBlockNumber({ cacheTime: 0 });

  try {
    for (let nonce = start.nonce; nonce < count; nonce += 1) {
      const block = await findBlockOf(client, address, nonce, [
        start.block,
        latest
      ]);
      const found = (await readBlock(client, block)).find((transaction) =>
        isSame(transaction, address, request)
      );

      if (found) {
        return found.hash;
      }
    }

    return null;
  } catch {
    // This one keeps no past. It has just gone through, so it is near the end.
    const oldest = latest - BigInt(MAX_BLOCKS_READ);
    const first = oldest > start.block ? oldest : start.block;

    for (let block = latest; block >= first; block -= BigInt(BLOCKS_AT_ONCE)) {
      const blocks = await Promise.all(
        Array.from({ length: BLOCKS_AT_ONCE }, (_, index) =>
          block - BigInt(index) >= first
            ? readBlock(client, block - BigInt(index))
            : []
        )
      );
      const found = blocks
        .flat()
        .find((transaction) => isSame(transaction, address, request));

      if (found) {
        return found.hash;
      }
    }

    return null;
  }
};

/**
 * Sends a transaction, and finds it on the network should the wallet never say
 * that it has. On a phone the page sleeps while the wallet app is open, and the
 * answer can get lost on the way back: the money has left, and the page would go
 * on asking for a signature.
 */
export const sendAndFind = (
  walletClient: WalletClient & { account: Account },
  client: PublicClient,
  request: SentRequest
): Promise<Hex> => {
  const { account } = walletClient;
  const start: Promise<Start | null> = Promise.all([
    client.getTransactionCount({
      address: account.address,
      blockTag: "latest"
    }),
    client.getBlockNumber({ cacheTime: 0 })
  ]).then(
    ([nonce, block]) => ({ block, nonce }),
    () => null
  );

  return new Promise((resolve, reject) => {
    let isOver = false;
    let isLooking = false;
    let timer: ReturnType<typeof setTimeout>;
    const end = (settle: () => void) => {
      if (!isOver) {
        isOver = true;
        clearTimeout(timer);
        stopListening();
        settle();
      }
    };
    const look = async () => {
      const from = await start;

      if (isOver || isLooking || !from) {
        return;
      }

      isLooking = true;

      const hash = await findSentTransaction(
        client,
        account.address,
        from,
        request
      ).catch(() => null);

      isLooking = false;

      if (hash) {
        end(() => resolve(hash));
      }
    };
    const keepLooking = () => {
      timer = setTimeout(() => {
        void look().finally(() => {
          if (!isOver) {
            keepLooking();
          }
        });
      }, LOOK_AGAIN_MS);
    };
    const stopListening = onPageReturn(() => void look());

    timer = setTimeout(() => {
      void look();
      keepLooking();
    }, FIRST_LOOK_MS);

    walletClient.sendTransaction({ account, ...request }).then(
      (hash) => end(() => resolve(hash)),
      (error: unknown) => {
        if (isUserRejectedError(error)) {
          end(() => reject(error));
          return;
        }

        // A connection that broke says nothing about the transaction.
        void look().finally(() => end(() => reject(error)));
      }
    );
  });
};
