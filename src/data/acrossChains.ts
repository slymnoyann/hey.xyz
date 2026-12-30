import type { Chain, Transport } from "viem";
import { defineChain, fallback, http } from "viem";
import {
  arbitrum,
  arcTestnet,
  base,
  celo,
  giwaSepolia,
  linea,
  lisk,
  mainnet,
  metis,
  optimism,
  plume,
  polygon,
  riseTestnet,
  tempo,
  unichain,
  xdc
} from "viem/chains";
import { CHAIN } from "@/data/chain";
import {
  BASE_RPC_URL,
  ETH_MAINNET_RPC_URL,
  POLYGON_RPC_URL
} from "@/data/constants";
import { LIFI_EXTRA_WAGMI_CHAINS } from "@/data/lifiWagmiChains";
import { RPCS } from "@/data/rpcs";
import getRpc from "@/helpers/getRpc";

export const megaEth = defineChain({
  blockExplorers: {
    default: {
      name: "MegaETH Explorer",
      url: "https://megaeth.blockscout.com"
    }
  },
  id: 4326,
  name: "MegaETH",
  nativeCurrency: { decimals: 18, name: "Ether", symbol: "ETH" },
  rpcUrls: {
    default: { http: ["https://mainnet.megaeth.com/rpc"] }
  }
});

export const ink = defineChain({
  blockExplorers: {
    default: { name: "Ink Explorer", url: "https://explorer.inkonchain.com" }
  },
  id: 57073,
  name: "Ink",
  nativeCurrency: { decimals: 18, name: "Ether", symbol: "ETH" },
  rpcUrls: {
    default: { http: ["https://rpc-gel.inkonchain.com"] }
  }
});

export const soneium = defineChain({
  blockExplorers: {
    default: { name: "Soneium Explorer", url: "https://soneium.blockscout.com" }
  },
  id: 1868,
  name: "Soneium",
  nativeCurrency: { decimals: 18, name: "Ether", symbol: "ETH" },
  rpcUrls: {
    default: { http: ["https://rpc.soneium.org"] }
  }
});

export const dacInceptionTestnet = defineChain({
  blockExplorers: {
    default: {
      name: "DAC Inception Explorer",
      url: "https://exptest.dachain.tech"
    }
  },
  id: 21_894,
  name: "DAC Inception Testnet",
  nativeCurrency: { decimals: 18, name: "DACC", symbol: "tDACC" },
  rpcUrls: {
    default: { http: ["https://rpctest.dachain.tech"] }
  },
  testnet: true
});

export const simpleChainTestnet = defineChain({
  blockExplorers: {
    default: {
      name: "SimpleChain Testnet Explorer",
      url: "https://test.explorer.simplechain.com"
    }
  },
  id: 1913,
  name: "SimpleChain Testnet",
  nativeCurrency: { decimals: 18, name: "SRW", symbol: "SRW" },
  rpcUrls: {
    default: { http: ["https://rpc-c.simplechain.com"] }
  },
  testnet: true
});

export const robinhoodChainTestnet = defineChain({
  blockExplorers: {
    default: {
      name: "Robinhood Chain Testnet Explorer",
      url: "https://explorer.testnet.chain.robinhood.com"
    }
  },
  id: 46_630,
  name: "Robinhood Chain Testnet",
  nativeCurrency: { decimals: 18, name: "Ether", symbol: "ETH" },
  rpcUrls: {
    default: { http: ["https://rpc.testnet.chain.robinhood.com"] }
  },
  testnet: true
});

export const litVmTestnet = defineChain({
  blockExplorers: {
    default: {
      name: "LitVM LiteForge Explorer",
      url: "https://liteforge.explorer.caldera.xyz"
    }
  },
  id: 4441,
  name: "LitVM Testnet",
  nativeCurrency: { decimals: 18, name: "zkLTC", symbol: "zkLTC" },
  rpcUrls: {
    default: { http: ["https://liteforge.rpc.caldera.xyz/http"] }
  },
  testnet: true
});

export const kiiChainTestnet = defineChain({
  blockExplorers: {
    default: {
      name: "KiiChain Testnet Oro Explorer",
      url: "https://explorer.kiichain.io/testnet"
    }
  },
  id: 1336,
  name: "Kii Chain Testnet",
  nativeCurrency: { decimals: 18, name: "KII", symbol: "KII" },
  rpcUrls: {
    default: {
      http: ["https://json-rpc.uno.sentry.testnet.v3.kiivalidator.com/"]
    }
  },
  testnet: true
});

export const neuraTestnet = defineChain({
  blockExplorers: {
    default: {
      name: "Neura Testnet Explorer",
      url: "https://testnet-blockscout.infra.neuraprotocol.io"
    }
  },
  id: 267,
  name: "Neura Testnet",
  nativeCurrency: { decimals: 18, name: "ANKR", symbol: "ANKR" },
  rpcUrls: {
    default: { http: ["https://testnet.rpc.neuraprotocol.io/"] }
  },
  testnet: true
});

export const pushTestnet = defineChain({
  blockExplorers: {
    default: {
      name: "Push Chain Donut Explorer",
      url: "https://donut.push.network"
    }
  },
  id: 42_101,
  name: "Push Testnet",
  nativeCurrency: { decimals: 18, name: "PC", symbol: "PC" },
  rpcUrls: {
    default: { http: ["https://evm.donut.rpc.push.org/"] }
  },
  testnet: true
});

export const iopnTestnet = defineChain({
  blockExplorers: {
    default: {
      name: "IOPN Testnet Explorer",
      url: "https://testnet.iopn.tech"
    }
  },
  id: 984,
  name: "IOPN Testnet",
  nativeCurrency: { decimals: 18, name: "OPN", symbol: "OPN" },
  rpcUrls: {
    default: { http: ["https://testnet-rpc.iopn.tech"] }
  },
  testnet: true
});

export const x1EcoChainTestnet = defineChain({
  blockExplorers: {
    default: {
      name: "X1 EcoChain Testnet Explorer",
      url: "https://maculatus-scan.x1eco.com"
    }
  },
  id: 10_778,
  name: "X1 EcoChain Testnet",
  nativeCurrency: { decimals: 18, name: "X1T", symbol: "X1T" },
  rpcUrls: {
    default: { http: ["https://maculatus-rpc.x1eco.com"] }
  },
  testnet: true
});

export const ACROSS_WAGMI_CHAINS = [
  CHAIN,
  mainnet,
  polygon,
  base,
  optimism,
  arbitrum,
  linea,
  celo,
  plume,
  unichain,
  ink,
  soneium,
  megaEth,
  dacInceptionTestnet,
  simpleChainTestnet,
  arcTestnet,
  robinhoodChainTestnet,
  litVmTestnet,
  giwaSepolia,
  riseTestnet,
  kiiChainTestnet,
  neuraTestnet,
  pushTestnet,
  x1EcoChainTestnet,
  iopnTestnet,
  ...LIFI_EXTRA_WAGMI_CHAINS
] as const satisfies readonly Chain[];

export const ACROSS_CHAIN_BY_ID = new Map<number, Chain>(
  ACROSS_WAGMI_CHAINS.map((chain) => [chain.id, chain])
);

export const getAcrossChainRpcUrl = (chainId: number): string => {
  if (chainId === CHAIN.id) {
    return RPCS[0];
  }

  if (chainId === mainnet.id) {
    return ETH_MAINNET_RPC_URL;
  }

  if (chainId === base.id) {
    return BASE_RPC_URL;
  }

  // The published defaults for these chains do not answer a balance read.
  if (chainId === polygon.id) {
    return POLYGON_RPC_URL;
  }

  if (chainId === metis.id) {
    return "https://metis.drpc.org";
  }

  if (chainId === lisk.id) {
    return "https://lisk.drpc.org";
  }

  if (chainId === tempo.id) {
    return "https://rpc.tempo.xyz";
  }

  if (chainId === xdc.id) {
    return "https://rpc.ankr.com/xdc";
  }

  const chain = ACROSS_CHAIN_BY_ID.get(chainId);

  return chain?.rpcUrls.default.http[0] ?? "";
};

/**
 * Public endpoints tried in order for the chains people actually bridge from,
 * each checked from a browser (CORS, right chain id, answers a batch).
 *
 * One endpoint per chain was the bridge's slowest failure: `eth.drpc.org`
 * answers 429 to a burst, and every Ethereum balance then read as nothing, with
 * no second endpoint to ask. The fastest measured host leads; a throttled or
 * dead one hands over to the next instead of blanking the chain.
 */
const ACROSS_CHAIN_RPC_FALLBACKS: Record<number, readonly string[]> = {
  [mainnet.id]: [
    "https://ethereum-rpc.publicnode.com",
    "https://eth.drpc.org",
    "https://1rpc.io/eth",
    "https://eth.blockrazor.xyz"
  ],
  // Not the shared `BASE_RPC_URLS` order: the bridge batches its reads, and
  // `base.drpc.org` answers a batch with 400 while onfinality and zan refuse
  // browsers outright, so each balance read paid three failures first.
  [base.id]: [
    "https://base-rpc.publicnode.com",
    "https://base.public.blockpi.network/v1/rpc/public",
    "https://base-mainnet.public.blastapi.io",
    "https://mainnet.base.org"
  ],
  [arbitrum.id]: [
    "https://arb1.arbitrum.io/rpc",
    "https://arbitrum-one-rpc.publicnode.com",
    "https://arbitrum.drpc.org"
  ],
  [optimism.id]: [
    "https://mainnet.optimism.io",
    "https://optimism-rpc.publicnode.com",
    "https://optimism.drpc.org"
  ],
  [polygon.id]: [
    "https://polygon-bor-rpc.publicnode.com",
    "https://polygon.drpc.org"
  ],
  [linea.id]: [
    "https://linea-rpc.publicnode.com",
    "https://rpc.linea.build",
    "https://linea.drpc.org"
  ],
  [unichain.id]: [
    "https://unichain-rpc.publicnode.com",
    "https://mainnet.unichain.org",
    "https://unichain.drpc.org"
  ],
  [celo.id]: [
    "https://forno.celo.org",
    "https://celo-rpc.publicnode.com",
    "https://celo.drpc.org"
  ],
  [ink.id]: [
    "https://rpc-gel.inkonchain.com",
    "https://rpc-qnd.inkonchain.com",
    "https://ink.drpc.org"
  ],
  [soneium.id]: ["https://soneium.drpc.org", "https://rpc.soneium.org"]
};

/** A hung public RPC must hand over to the next one, not hold the list open. */
const ACROSS_RPC_TIMEOUT_MS = 8000;

const acrossHttp = (url: string) =>
  http(url, {
    batch: { batchSize: 30 },
    retryCount: 0,
    timeout: ACROSS_RPC_TIMEOUT_MS
  });

export const getAcrossChainTransport = (chainId: number): Transport => {
  if (chainId === CHAIN.id) {
    return getRpc();
  }

  const fallbacks = ACROSS_CHAIN_RPC_FALLBACKS[chainId];

  if (fallbacks && fallbacks.length > 1) {
    return fallback(fallbacks.map(acrossHttp), { retryCount: 1 });
  }

  const rpcUrl = getAcrossChainRpcUrl(chainId);

  if (!rpcUrl) {
    return http();
  }

  return http(rpcUrl, { batch: { batchSize: 30 } });
};

export const buildAcrossWagmiTransports = () => {
  const transports: Record<number, Transport> = {};

  for (const chain of ACROSS_WAGMI_CHAINS) {
    transports[chain.id] = getAcrossChainTransport(chain.id);
  }

  return transports;
};
