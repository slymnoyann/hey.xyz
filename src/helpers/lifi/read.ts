import {
  isLifiNativeToken,
  type LifiChain,
  type LifiToken,
  type LifiTokenTrust
} from "@/helpers/lifi/types";

const TRUST: ReadonlySet<unknown> = new Set<LifiTokenTrust>([
  "flagged",
  "unverified",
  "verified"
]);

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

export const readString = (value: unknown): string | null =>
  typeof value === "string" && value.trim().length > 0 ? value.trim() : null;

/** A token as our proxy sends it, or as LI.FI itself does. */
export const readLifiToken = (value: unknown): LifiToken | null => {
  if (!isRecord(value)) {
    return null;
  }

  const address = readString(value.address);
  const symbol = readString(value.symbol) ?? "";
  const decimals =
    typeof value.decimals === "number" && Number.isInteger(value.decimals)
      ? value.decimals
      : null;
  const chainId =
    typeof value.chainId === "number" && Number.isInteger(value.chainId)
      ? value.chainId
      : null;

  if (!(address && decimals !== null && chainId !== null)) {
    return null;
  }

  const trust = value.trust ?? value.verificationStatus;

  return {
    address,
    chainId,
    coinKey: readString(value.coinKey),
    decimals,
    logoURI: readString(value.logoURI),
    name: readString(value.name) ?? symbol,
    priceUSD: readString(value.priceUSD),
    symbol,
    // There are no copies of a network's own coin, though LI.FI warns of some:
    // of the ether of Scroll and Ink, and of MON on Monad.
    ...(TRUST.has(trust) && !isLifiNativeToken(address)
      ? { trust: trust as LifiTokenTrust }
      : {})
  };
};

export const readLifiTokens = (value: unknown): LifiToken[] =>
  Array.isArray(value)
    ? value
        .map((token) => readLifiToken(token))
        .filter((token): token is LifiToken => token !== null)
    : [];

/** A network as our proxy sends it. */
export const readLifiChain = (value: unknown): LifiChain | null =>
  isRecord(value) && typeof value.id === "number"
    ? {
        blockExplorerUrl: readString(value.blockExplorerUrl),
        id: value.id,
        key: readString(value.key) ?? String(value.id),
        logoURI: readString(value.logoURI),
        mainnet: value.mainnet === true,
        name: readString(value.name) ?? String(value.id),
        nativeToken: readLifiToken(value.nativeToken),
        rpcUrl: readString(value.rpcUrl)
      }
    : null;
