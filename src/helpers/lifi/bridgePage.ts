import catalog from "@/data/bridgeNetworks.json";

export const BASE_CHAIN_ID = 8453;
export const LENS_CHAIN_ID = 232;
export const BASE_USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";

export interface BridgeNetworkPage {
  chainId: number;
  description: string;
  name: string;
  nativeSymbol: string;
  slug: string;
  title: string;
}

export const BRIDGE_INDEX_META = catalog.index;
export const BRIDGE_NETWORKS: BridgeNetworkPage[] = catalog.networks;

export const toBridgeSlug = (name: string): string =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const findBridgeNetwork = (slug: string): BridgeNetworkPage | null =>
  BRIDGE_NETWORKS.find((network) => network.slug === slug.toLowerCase()) ??
  null;

export const bridgePathForChain = (chainId: number, name: string): string => {
  const known = BRIDGE_NETWORKS.find((network) => network.chainId === chainId);

  return `/bridge/${known?.slug ?? toBridgeSlug(name)}`;
};
