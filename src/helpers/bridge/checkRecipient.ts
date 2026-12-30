import { type Address, createPublicClient } from "viem";
import {
  ACROSS_CHAIN_BY_ID,
  getAcrossChainTransport
} from "@/data/acrossChains";
import { LENS_CHAIN_ID } from "@/helpers/lifi/bridgePage";

/**
 * What a network says of an address, before money goes to it.
 *
 * `missing` is the one that costs people their money: a contract wallet has its
 * address on the networks it was set up on, and is nobody's on the others. With
 * `lensOnly` that is certain: it is a contract on Lens, as every Hey account is,
 * and Lens gives out addresses that no other network can give the same contract.
 */
export type RecipientStanding =
  | "contract"
  | "fine"
  | "lensOnly"
  | "missing"
  | "unused";

/** An ordinary wallet that lends itself code (EIP-7702) is still a wallet. */
const DELEGATED_CODE = /^0xef0100/i;

const clientFor = (chainId: number) => {
  const chain = ACROSS_CHAIN_BY_ID.get(chainId);

  return chain
    ? createPublicClient({ chain, transport: getAcrossChainTransport(chainId) })
    : null;
};

const isContractOn = async (
  chainId: number,
  address: Address
): Promise<boolean> => {
  const code = await clientFor(chainId)?.getCode({ address });

  return Boolean(code && code !== "0x" && !DELEGATED_CODE.test(code));
};

export const checkRecipient = async ({
  address,
  chainId,
  homeChainIds
}: {
  address: Address;
  /** Where the money goes. */
  chainId: number;
  /** Where the address may have been set up instead. */
  homeChainIds: number[];
}): Promise<RecipientStanding> => {
  const [isHere, transactions, isOnLens, ...elsewhere] = await Promise.all([
    isContractOn(chainId, address),
    clientFor(chainId)?.getTransactionCount({ address }) ?? 0,
    // Without an answer from Lens nobody can say that this is no Hey account.
    chainId !== LENS_CHAIN_ID && isContractOn(LENS_CHAIN_ID, address),
    // Any other that does not answer says nothing; the rest still count.
    ...homeChainIds
      .filter((home) => home !== chainId && home !== LENS_CHAIN_ID)
      .map((home) => isContractOn(home, address).catch(() => false))
  ]);

  return isHere
    ? "contract"
    : isOnLens
      ? "lensOnly"
      : elsewhere.some(Boolean)
        ? "missing"
        : transactions === 0
          ? "unused"
          : "fine";
};
