import { STATIC_IMAGES_URL } from "@/data/constants";
import type { GasZipChain } from "@/helpers/gaszip/types";
import {
  LIFI_NATIVE_TOKEN_ADDRESS,
  type LifiChain
} from "@/helpers/lifi/types";

/**
 * LI.FI no longer lists Lens (232), but Gas.zip still routes native GHO to and
 * from Lens. These chains keep the bridge page honest: without them the
 * networks grid and the `/bridge/lens` destination fall back to another chain.
 */
interface SupplementalChainSeed {
  chainId: number;
  explorerUrl: string;
  logoURI: string;
  name: string;
  nativeSymbol: string;
  rpcUrl: string;
}

const SUPPLEMENTAL_CHAIN_SEEDS: SupplementalChainSeed[] = [
  {
    chainId: 232,
    explorerUrl: "https://explorer.lens.xyz",
    // Hosted same-origin so receipt PNG capture can draw it without CORS failure.
    logoURI: "/chains/lens.svg",
    name: "Lens",
    nativeSymbol: "GHO",
    rpcUrl: "https://rpc.lens.xyz"
  }
];

const buildNativeToken = (
  seed: SupplementalChainSeed,
  gasZipChain: GasZipChain | undefined
) => ({
  address: LIFI_NATIVE_TOKEN_ADDRESS,
  chainId: seed.chainId,
  coinKey: seed.nativeSymbol,
  decimals: 18,
  logoURI: `${STATIC_IMAGES_URL}/tokens/${seed.nativeSymbol.toLowerCase()}.svg`,
  name: seed.nativeSymbol,
  priceUSD:
    gasZipChain && gasZipChain.priceUsd > 0
      ? String(gasZipChain.priceUsd)
      : null,
  symbol: seed.nativeSymbol
});

const buildSupplementalChain = (
  seed: SupplementalChainSeed,
  gasZipChain: GasZipChain | undefined
): LifiChain => ({
  blockExplorerUrl: seed.explorerUrl,
  id: seed.chainId,
  key: seed.name.toLowerCase(),
  logoURI: seed.logoURI,
  mainnet: true,
  name: gasZipChain?.name ?? seed.name,
  nativeToken: buildNativeToken(seed, gasZipChain),
  rpcUrl: seed.rpcUrl
});

/**
 * Appends chains that Gas.zip supports but LI.FI omits. Chains already present
 * in the LI.FI list are left untouched.
 */
export const mergeBridgeChains = (
  lifiChains: LifiChain[],
  gasZipChains?: Map<number, GasZipChain> | null
): LifiChain[] => {
  const known = new Set(lifiChains.map((chain) => chain.id));
  const supplemental = SUPPLEMENTAL_CHAIN_SEEDS.filter(
    (seed) => !known.has(seed.chainId)
  ).map((seed) =>
    buildSupplementalChain(seed, gasZipChains?.get(seed.chainId))
  );

  return supplemental.length > 0
    ? [...lifiChains, ...supplemental]
    : lifiChains;
};
