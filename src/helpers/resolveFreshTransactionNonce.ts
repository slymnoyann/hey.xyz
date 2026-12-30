import type { Address } from "viem";
import { CHAIN } from "@/data/chain";
import getRpc from "@/helpers/getRpc";

type PublicClient = Awaited<
  ReturnType<typeof import("viem").createPublicClient>
>;

let lensPublicClientPromise: Promise<PublicClient> | null = null;

const getLensPublicClient = (): Promise<PublicClient> => {
  if (!lensPublicClientPromise) {
    lensPublicClientPromise = import("@/helpers/viemPublicClientLite").then(
      ({ createPublicClient }) =>
        createPublicClient({
          chain: CHAIN,
          transport: getRpc()
        })
    );
  }

  return lensPublicClientPromise;
};

export const resolveFreshTransactionNonce = async (
  address: Address
): Promise<number> => {
  const publicClient = await getLensPublicClient();
  const nonce = await publicClient.getTransactionCount({
    address,
    blockTag: "pending"
  });

  return Number(nonce);
};

export default resolveFreshTransactionNonce;
