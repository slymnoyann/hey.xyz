import {
  BASE_CHAIN_ID,
  BASE_USDC_ADDRESS,
  BRIDGE_NETWORKS,
  type BridgeNetworkPage,
  findBridgeNetwork,
  LENS_CHAIN_ID
} from "@/helpers/lifi/bridgePage";
import {
  isLifiNativeToken,
  LIFI_NATIVE_TOKEN_ADDRESS,
  type LifiChain,
  type LifiToken
} from "@/helpers/lifi/types";

/** One side of a transfer. No token yet while its network's list is loading. */
export interface BridgeAsset {
  chain: LifiChain;
  token: LifiToken | null;
}

export interface BridgePair {
  from: BridgeAsset;
  to: BridgeAsset;
}

export type BridgeSide = keyof BridgePair;

const ETHEREUM_CHAIN_ID = 1;

/** The networks and tokens the page opens with are drawn from our own files. */
const CHAIN_LOGOS: Record<number, string> = {
  [BASE_CHAIN_ID]: "/chains/base.svg",
  [LENS_CHAIN_ID]: "/chains/lens.svg"
};

export const bridgeChainLogo = (
  chain: Pick<LifiChain, "id" | "logoURI">
): string | null => CHAIN_LOGOS[chain.id] ?? chain.logoURI;

/**
 * Only for what cannot be faked: a network's own coin and Circle's USDC, which
 * LI.FI knows by contract and gives a key of its own on every network. Going by
 * a token's symbol would put a known mark on any copy of it.
 */
export const bridgeTokenLogo = (
  token: Pick<LifiToken, "address" | "coinKey" | "logoURI" | "symbol">
): string | null => {
  if (isLifiNativeToken(token.address)) {
    const symbol = token.symbol.toUpperCase();

    return symbol === "ETH"
      ? "/tokens/eth.svg"
      : symbol === "GHO"
        ? "/tokens/gho.svg"
        : token.logoURI;
  }

  return token.coinKey === "USDC" ? "/tokens/usdc.svg" : token.logoURI;
};

const isSameAddress = (left: string, right: string): boolean =>
  left.toLowerCase() === right.toLowerCase();

const nativeCoin = (chainId: number, symbol: string): LifiToken => ({
  address: LIFI_NATIVE_TOKEN_ADDRESS,
  chainId,
  coinKey: symbol,
  decimals: 18,
  logoURI: null,
  name: symbol,
  priceUSD: null,
  symbol
});

const outlineChain = (
  id: number,
  key: string,
  name: string,
  symbol: string
): LifiChain => ({
  blockExplorerUrl: null,
  id,
  key,
  logoURI: null,
  mainnet: true,
  name,
  nativeToken: nativeCoin(id, symbol),
  rpcUrl: null
});

const BASE_USDC: LifiToken = {
  address: BASE_USDC_ADDRESS,
  chainId: BASE_CHAIN_ID,
  coinKey: "USDC",
  decimals: 6,
  logoURI: null,
  name: "USD Coin",
  priceUSD: "1",
  symbol: "USDC"
};

const nativeAsset = (chain: LifiChain): BridgeAsset => ({
  chain,
  token: chain.nativeToken
});

const baseChain = () => outlineChain(BASE_CHAIN_ID, "bas", "Base", "ETH");

/** A network of ours with its own coin, before any list has loaded. */
export const outlineAsset = (chainId: number): BridgeAsset | null => {
  const page = BRIDGE_NETWORKS.find((network) => network.chainId === chainId);

  return page
    ? nativeAsset(
        outlineChain(page.chainId, page.slug, page.name, page.nativeSymbol)
      )
    : null;
};

/** The one other coin that is known by heart. */
export const knownToken = (
  chainId: number,
  address: string
): LifiToken | null =>
  chainId === BASE_CHAIN_ID && isSameAddress(address, BASE_USDC_ADDRESS)
    ? BASE_USDC
    : null;

/** Where a network's own page sends to. Base starts there, so it swaps. */
export const pageDestination = (page: BridgeNetworkPage): BridgeAsset =>
  page.chainId === BASE_CHAIN_ID
    ? { chain: baseChain(), token: BASE_USDC }
    : nativeAsset(
        outlineChain(page.chainId, page.slug, page.name, page.nativeSymbol)
      );

/**
 * What the page opens with, known before any list has loaded: the form is there
 * at once, and prices and other logos come to it.
 */
export const openingPair = (
  networkSlug: string | null,
  /** Someone needs Base ETH, for the network fee: it comes from Ethereum. */
  needsBaseEth = false
): BridgePair => {
  const page = networkSlug ? findBridgeNetwork(networkSlug) : null;

  if (needsBaseEth) {
    return {
      from: nativeAsset(
        outlineChain(ETHEREUM_CHAIN_ID, "eth", "Ethereum", "ETH")
      ),
      to: nativeAsset(baseChain())
    };
  }

  return {
    from: nativeAsset(baseChain()),
    to: page
      ? pageDestination(page)
      : nativeAsset(outlineChain(LENS_CHAIN_ID, "lens", "Lens", "GHO"))
  };
};

export const isSameAsset = (left: BridgeAsset, right: BridgeAsset): boolean =>
  left.chain.id === right.chain.id &&
  left.token !== null &&
  right.token !== null &&
  isSameAddress(left.token.address, right.token.address);

/** "Robinhood Chain" and "OP Mainnet" say the same in less room. */
export const shortNetworkName = (name: string): string =>
  name.replace(/ (?:Chain|Mainnet|Network)$/i, "");

/** The same coin on both sides, whatever the networks: ETH to ETH. */
export const isSameCoin = (left: LifiToken, right: LifiToken): boolean =>
  (left.coinKey ?? left.symbol).toUpperCase() ===
  (right.coinKey ?? right.symbol).toUpperCase();

const STABLES = ["USDC", "USDT", "WETH"];

/** What a network offers when nothing was picked on it yet. */
export const startingToken = (
  tokens: LifiToken[],
  avoid: LifiToken | null
): LifiToken | null => {
  const free = tokens.filter(
    (token) => !(avoid && isSameAddress(token.address, avoid.address))
  );
  const wanted = avoid ? STABLES : [];

  for (const symbol of wanted) {
    const match = free.find((token) => token.symbol.toUpperCase() === symbol);

    if (match) {
      return match;
    }
  }

  return (
    free.find((token) => isLifiNativeToken(token.address)) ?? free[0] ?? null
  );
};

/** The picked asset with the newest name, logo and price the lists have. */
export const freshAsset = (
  asset: BridgeAsset,
  chains: LifiChain[],
  tokensOf: (chainId: number) => LifiToken[]
): BridgeAsset => {
  const chain = chains.find((item) => item.id === asset.chain.id);
  const { token } = asset;

  if (!token) {
    return chain ? { chain, token } : asset;
  }

  const listed = tokensOf(asset.chain.id).find((item) =>
    isSameAddress(item.address, token.address)
  );
  const native = chain?.nativeToken;

  return {
    chain: chain ?? asset.chain,
    token:
      listed ??
      (native && isSameAddress(native.address, token.address) ? native : token)
  };
};

/**
 * Picks an asset for one side. Picking what already stands on the other side
 * swaps the two: a transfer to itself is nothing.
 */
export const pickAsset = (
  pair: BridgePair,
  side: BridgeSide,
  asset: BridgeAsset
): BridgePair => {
  const other: BridgeSide = side === "from" ? "to" : "from";

  return isSameAsset(asset, pair[other])
    ? { from: pair.to, to: pair.from }
    : { ...pair, [side]: asset };
};
