import { type Chain, defineChain } from "viem";
import {
  apeChain,
  arbitrumNova,
  avalanche,
  berachain,
  bob,
  boba,
  bsc,
  cronos,
  etherlink,
  flare,
  flowMainnet,
  fraxtal,
  fuse,
  gnosis,
  gravity,
  hemi,
  hyperEvm,
  immutableZkEvm,
  injective,
  kaia,
  katana,
  lisk,
  mantle,
  metis,
  mode,
  monad,
  morph,
  opBNB,
  plasma,
  plumeMainnet,
  ronin,
  rootstock,
  scroll,
  sei,
  somnia,
  sonic,
  telos,
  tempo,
  vana,
  viction,
  worldchain,
  xdc,
  xLayer,
  zeroGMainnet,
  zkSync
} from "viem/chains";

/**
 * LI.FI EVM chains that were not already in `ACROSS_WAGMI_CHAINS`.
 * Snapshot of LI.FI mainnet EVM chains so wagmi can switch to every
 * network the bridge page can quote.
 */
export const lifiOut = defineChain({
  blockExplorers: {
    default: { name: "Explorer", url: "https://robin.etherscan.io/" }
  },
  id: 4663,
  name: "Robinhood Chain",
  nativeCurrency: {
    decimals: 18,
    name: "ETH",
    symbol: "ETH"
  },
  rpcUrls: { default: { http: ["https://rpc.mainnet.chain.robinhood.com/"] } }
});

export const lifiHpl = defineChain({
  blockExplorers: {
    default: { name: "Explorer", url: "https://app.hyperliquid.xyz/explorer/" }
  },
  id: 1337,
  name: "Hyperliquid",
  nativeCurrency: {
    decimals: 6,
    name: "USD Coin (Perps)",
    symbol: "USDC"
  },
  rpcUrls: { default: { http: ["https://li.quest/v1/rpc/1337"] } }
});

export const lifiPhr = defineChain({
  blockExplorers: {
    default: { name: "Explorer", url: "https://www.pharosscan.xyz" }
  },
  id: 1672,
  name: "Pharos Mainnet",
  nativeCurrency: {
    decimals: 18,
    name: "Pharos",
    symbol: "PROS"
  },
  rpcUrls: { default: { http: ["https://rpc.pharos.xyz"] } }
});

export const lifiLtr = defineChain({
  blockExplorers: {
    default: { name: "Explorer", url: "https://lighter.exchange/explorer/" }
  },
  id: 3586256,
  name: "Lighter",
  nativeCurrency: {
    decimals: 6,
    name: "USD Coin (Perp)",
    symbol: "USDC"
  },
  rpcUrls: { default: { http: ["https://li.quest/v1/rpc/3586256"] } }
});

export const lifiArc = defineChain({
  blockExplorers: {
    default: { name: "Explorer", url: "https://explorer.arc.io" }
  },
  id: 5042,
  name: "Arc",
  nativeCurrency: {
    decimals: 6,
    name: "USDC",
    symbol: "USDC"
  },
  rpcUrls: { default: { http: ["https://rpc.drpc.mainnet.arc.io"] } }
});

export const lifiEly = defineChain({
  blockExplorers: {
    default: {
      name: "Elysium Explorer",
      url: "https://elysium.kinetiq.xyz/explorer/"
    }
  },
  id: 99901,
  name: "Elysium",
  nativeCurrency: { decimals: 18, name: "HYPE", symbol: "HYPE" },
  rpcUrls: { default: { http: ["https://rpc.elysium.kinetiq.xyz"] } }
});

export const lifiAlp = defineChain({
  blockExplorers: {
    default: { name: "Explorer", url: "https://explorer.mainnet.alpen.org" }
  },
  id: 29032,
  name: "Alpen",
  nativeCurrency: { decimals: 18, name: "Bitcoin", symbol: "BTC" },
  rpcUrls: { default: { http: ["https://alpen.mainnet.alpen.org"] } }
});

export const lifiSta = defineChain({
  blockExplorers: {
    default: { name: "Explorer", url: "https://stablescan.xyz/" }
  },
  id: 988,
  name: "Stable",
  nativeCurrency: {
    decimals: 6,
    name: "USD₮0",
    symbol: "USDT0"
  },
  rpcUrls: { default: { http: ["https://rpc.stable.xyz"] } }
});

export const LIFI_EXTRA_WAGMI_CHAINS = [
  flare,
  cronos,
  rootstock,
  telos,
  xdc,
  bsc,
  viction,
  gnosis,
  fuse,
  monad,
  sonic,
  xLayer,
  opBNB,
  fraxtal,
  boba,
  zkSync,
  worldchain,
  flowMainnet,
  lifiSta,
  hyperEvm,
  metis,
  lisk,
  sei,
  lifiHpl,
  vana,
  gravity,
  lifiPhr,
  injective,
  ronin,
  morph,
  tempo,
  lifiOut,
  mantle,
  somnia,
  lifiArc,
  kaia,
  plasma,
  immutableZkEvm,
  zeroGMainnet,
  apeChain,
  mode,
  arbitrumNova,
  etherlink,
  lifiEly,
  lifiAlp,
  hemi,
  avalanche,
  bob,
  berachain,
  plumeMainnet,
  scroll,
  katana,
  lifiLtr
] as const satisfies readonly Chain[];
