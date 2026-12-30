import { type Address, createPublicClient } from "viem";
import { CHAIN } from "@/data/chain";
import getRpc from "@/helpers/getRpc";

const lensPublicClient = createPublicClient({
  chain: CHAIN,
  transport: getRpc()
});

export const readLensAccountNativeBalanceWei = (
  address: Address
): Promise<bigint> => lensPublicClient.getBalance({ address });
