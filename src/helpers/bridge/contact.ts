import type { BridgePerson } from "@/helpers/bridge/transferRecord";
import { LENS_CHAIN_ID } from "@/helpers/lifi/bridgePage";

/**
 * Someone money can go to. A Hey name stands for an account, a contract that
 * exists on Lens alone, so it can receive there and nowhere else. The wallet that
 * owns it is no way around that: it may be a contract on Lens itself, and what is
 * sent to such an address on another network is out of reach.
 */
export interface BridgeContact {
  /** The account on Lens, where what Hey spends is kept. */
  account: string | null;
  person: BridgePerson | null;
  wallet: string | null;
}

const ADDRESS_PATTERN = /^0x[a-fA-F0-9]{40}$/;

export const isAddress = (value: string): boolean =>
  ADDRESS_PATTERN.test(value.trim());

/** Where it goes to on this network; null for a Hey account anywhere but on Lens. */
export const contactAddress = (
  { account, wallet }: BridgeContact,
  /** Null for several networks at once. */
  chainId: number | null
): string | null =>
  account === null ? wallet : chainId === LENS_CHAIN_ID ? account : null;

/** An address on its own, typed, pasted or from a link. */
export const addressContact = (address: string): BridgeContact => ({
  account: null,
  person: null,
  wallet: address.trim()
});

export const contactKey = ({ account, wallet }: BridgeContact): string =>
  (account ?? wallet ?? "").toLowerCase();

/** Addresses nobody has the key to: what goes there is gone. */
const isBurnAddress = (address: string): boolean =>
  /^0x0{39}[0-9a-f]$/i.test(address) || /^0x0{0,36}dead(?:0+)?$/i.test(address);

/** Why an address cannot be a recipient, whoever it belongs to. */
export const addressProblem = (
  address: string,
  /** Contracts of the coins on both sides. */
  tokens: readonly (string | undefined)[]
): "burn" | "token" | null => {
  const wanted = address.toLowerCase();

  return tokens.some((token) => token?.toLowerCase() === wanted)
    ? "token"
    : isBurnAddress(wanted)
      ? "burn"
      : null;
};
