import type { Address, Chain } from "viem";
import {
  arbitrum,
  arcTestnet,
  base,
  celo,
  giwaSepolia,
  ink,
  linea,
  mainnet,
  optimism,
  plume,
  riseTestnet,
  unichain
} from "viem/chains";
import {
  dacInceptionTestnet,
  iopnTestnet,
  kiiChainTestnet,
  litVmTestnet,
  megaEth,
  neuraTestnet,
  pushTestnet,
  robinhoodChainTestnet,
  simpleChainTestnet,
  soneium,
  x1EcoChainTestnet
} from "@/data/acrossChains";
import { CHAIN } from "@/data/chain";

export type OnchainGmNetworkId = string;
export type OnchainGmGmVersion = "legacy" | "v3";
export type OnchainGmDeployVersion = "v1" | "v2";

export interface OnchainGmNetwork {
  accentColor: string;
  chain: Chain;
  chainId: number;
  deployContract: Address;
  deployVersion: OnchainGmDeployVersion;
  gmContract?: Address;
  gmVersion?: OnchainGmGmVersion;
  id: OnchainGmNetworkId;
  keywords: string[];
  logoUrl: string;
  mainnetName: string;
  name: string;
  symbol: string;
}

export const ONCHAIN_GM_ABI = [
  {
    inputs: [{ name: "referrer", type: "address" }],
    name: "onChainGM",
    outputs: [],
    stateMutability: "payable",
    type: "function"
  },
  {
    inputs: [{ name: "user", type: "address" }],
    name: "timeUntilNextGM",
    outputs: [{ type: "uint256" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [],
    name: "GM_FEE",
    outputs: [{ type: "uint256" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [],
    name: "GM_FEE_WITH_REFERRAL",
    outputs: [{ type: "uint256" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [],
    name: "getCurrentFees",
    outputs: [
      { name: "feeInWei", type: "uint256" },
      { name: "feeWithReferralInWei", type: "uint256" },
      { name: "feeUSD", type: "uint256" },
      { name: "feeWithReferralUSD", type: "uint256" },
      { name: "ethPriceUSD", type: "uint256" }
    ],
    stateMutability: "view",
    type: "function"
  }
] as const;

export const ONCHAIN_DEPLOY_FACTORY_ABI = [
  {
    inputs: [],
    name: "deploy",
    outputs: [],
    stateMutability: "payable",
    type: "function"
  },
  {
    inputs: [],
    name: "DEPLOYMENT_FEE",
    outputs: [{ type: "uint256" }],
    stateMutability: "view",
    type: "function"
  }
] as const;

export const ONCHAIN_DEPLOY_FACTORY_V2_ABI = [
  {
    inputs: [{ name: "referral", type: "address" }],
    name: "deploy",
    outputs: [],
    stateMutability: "payable",
    type: "function"
  },
  {
    inputs: [],
    name: "getCurrentFees",
    outputs: [
      { name: "normalWei", type: "uint256" },
      { name: "referralWei", type: "uint256" }
    ],
    stateMutability: "view",
    type: "function"
  }
] as const;

export const ONCHAIN_GM_NETWORKS: Record<string, OnchainGmNetwork> = {
  arbitrum: {
    accentColor: "blue",
    chain: arbitrum,
    chainId: arbitrum.id,
    deployContract: "0xfcF76fF54F96e19785F5Ca3C212380eDE7eF6638",
    deployVersion: "v2",
    gmContract: "0x3e41E099Ebb943E0aDaCf63e5523b7cD9e36C510",
    gmVersion: "v3",
    id: "arbitrum",
    keywords: ["Arbitrum"],
    logoUrl: "https://onchaingm.com/chains/arbitrum.svg",
    mainnetName: "Arbitrum",
    name: "Arbitrum",
    symbol: "ETH"
  },
  arcTestnet: {
    accentColor: "black",
    chain: arcTestnet,
    chainId: arcTestnet.id,
    deployContract: "0xa3d9Fbd0edB10327ECB73D2C72622E505dF468a2",
    deployVersion: "v1",
    gmContract: "0x363cC75a89aE5673b427a1Fa98AFc48FfDE7Ba43",
    gmVersion: "legacy",
    id: "arcTestnet",
    keywords: ["Arc Testnet", "Arc"],
    logoUrl: "https://onchaingm.com/chains/arc.jpg",
    mainnetName: "Arc Testnet",
    name: "Arc Testnet",
    symbol: "USDC"
  },
  base: {
    accentColor: "#0052FF",
    chain: base,
    chainId: base.id,
    deployContract: "0xab9D471f0C761d9Ab915e7A4497517c69573B1D7",
    deployVersion: "v2",
    gmContract: "0x8b8693CE3fb893426C70bF52858Ae58FdfbDC085",
    gmVersion: "v3",
    id: "base",
    keywords: ["base", "Base"],
    logoUrl: "https://onchaingm.com/chains/base.jpg",
    mainnetName: "Base Mainnet",
    name: "Base",
    symbol: "ETH"
  },
  celo: {
    accentColor: "#cfd243",
    chain: celo,
    chainId: celo.id,
    deployContract: "0xAB4fD1467faB1a7591882D5DFC3dE530897C93B8",
    deployVersion: "v1",
    gmContract: "0xeAbc990398DdF9F7cC44c9167Ff95B7CeE2C88f4",
    gmVersion: "v3",
    id: "celo",
    keywords: ["Celo"],
    logoUrl: "https://onchaingm.com/chains/celo.svg",
    mainnetName: "Celo",
    name: "Celo",
    symbol: "CELO"
  },
  dacInceptionTestnet: {
    accentColor: "purple",
    chain: dacInceptionTestnet,
    chainId: dacInceptionTestnet.id,
    deployContract: "0x26bdd7CCbd5EdA032625F74cE5d550384B8F299b",
    deployVersion: "v1",
    gmContract: "0x151B7a4dd5f687D122dd12eBBBfA8Bb71Ea86820",
    gmVersion: "legacy",
    id: "dacInceptionTestnet",
    keywords: ["DAC Inception Testnet"],
    logoUrl: "https://onchaingm.com/chains/dac.jpg",
    mainnetName: "DAC Inception Testnet",
    name: "DAC Inception Testnet",
    symbol: "tDACC"
  },
  ethereum: {
    accentColor: "blue",
    chain: mainnet,
    chainId: mainnet.id,
    deployContract: "0xb23527fd1767a5f03378e9bc249ef04f8c21fb50",
    deployVersion: "v2",
    gmContract: "0xcD21a60fB9f981dc1274F15ECaa250941edabd4E",
    gmVersion: "v3",
    id: "ethereum",
    keywords: ["Ethereum"],
    logoUrl: "https://onchaingm.com/chains/ether.svg",
    mainnetName: "Ethereum",
    name: "Ethereum",
    symbol: "ETH"
  },
  giwaSepolia: {
    accentColor: "blue",
    chain: giwaSepolia,
    chainId: giwaSepolia.id,
    deployContract: "0xa3d9Fbd0edB10327ECB73D2C72622E505dF468a2",
    deployVersion: "v1",
    gmContract: "0x7fbc940561892EB797B78Bf9AAd9511Ab4328fC0",
    gmVersion: "legacy",
    id: "giwaSepolia",
    keywords: ["Giwa Sepolia"],
    logoUrl: "https://onchaingm.com/chains/giwa.svg",
    mainnetName: "Giwa Sepolia",
    name: "Giwa Sepolia",
    symbol: "ETH"
  },
  ink: {
    accentColor: "#7b2cfe",
    chain: ink,
    chainId: ink.id,
    deployContract: "0x116f939C0F3ac1e0fF2CE3d169Bc6A3D2301d710",
    deployVersion: "v2",
    gmContract: "0xA052A8Fb70Cf657a4712f8FF1D2F32d2c9B36A9a",
    gmVersion: "v3",
    id: "ink",
    keywords: ["Ink"],
    logoUrl: "https://onchaingm.com/chains/ink.svg",
    mainnetName: "Ink",
    name: "Ink",
    symbol: "ETH"
  },
  iopnTestnet: {
    accentColor: "black",
    chain: iopnTestnet,
    chainId: iopnTestnet.id,
    deployContract: "0xC21dF1Bb620ebe7f5aE0144df50DE28ce0D47ae7",
    deployVersion: "v1",
    gmContract: "0x178f55FaA0845Ae2e6348d53B9Ff3E869916b939",
    gmVersion: "legacy",
    id: "iopnTestnet",
    keywords: ["IOPN Testnet", "IOPN"],
    logoUrl: "https://onchaingm.com/chains/iopn.jpg",
    mainnetName: "IOPN Testnet",
    name: "IOPN Testnet",
    symbol: "OPN"
  },
  kiiChain: {
    accentColor: "#5b57af",
    chain: kiiChainTestnet,
    chainId: kiiChainTestnet.id,
    deployContract: "0xC21dF1Bb620ebe7f5aE0144df50DE28ce0D47ae7",
    deployVersion: "v1",
    gmContract: "0x363cC75a89aE5673b427a1Fa98AFc48FfDE7Ba43",
    gmVersion: "legacy",
    id: "kiiChain",
    keywords: ["Kii Chain", "Kii"],
    logoUrl: "https://onchaingm.com/chains/kii.jpg",
    mainnetName: "Kii Chain",
    name: "Kii Chain",
    symbol: "KII"
  },
  lens: {
    accentColor: "#000000",
    chain: CHAIN,
    chainId: CHAIN.id,
    deployContract: "0x3ea9b64E558F49DAaE204960F306A0968d16b3C4",
    deployVersion: "v1",
    gmContract: "0xb31F8Ee512C59F216aF0e723f0594d1683d1f760",
    gmVersion: "legacy",
    id: "lens",
    keywords: ["lens", "Lens"],
    logoUrl: "https://onchaingm.com/chains/lens.svg",
    mainnetName: "Lens Mainnet",
    name: "Lens",
    symbol: "GHO"
  },
  linea: {
    accentColor: "blue",
    chain: linea,
    chainId: linea.id,
    deployContract: "0xc4010879B01bD81200047dffEE48F4d6b4807945",
    deployVersion: "v2",
    gmContract: "0x153477989A631b2b28232891D08BC89840ABeA21",
    gmVersion: "v3",
    id: "linea",
    keywords: ["Linea"],
    logoUrl: "https://onchaingm.com/chains/linea.png",
    mainnetName: "Linea",
    name: "Linea",
    symbol: "ETH"
  },
  litVMTestnet: {
    accentColor: "blue",
    chain: litVmTestnet,
    chainId: litVmTestnet.id,
    deployContract: "0x59c27c39A126a9B5eCADdd460C230C857e1Deb35",
    deployVersion: "v1",
    gmContract: "0xA0692f67ffcEd633f9c5CfAefd83FC4F21973D01",
    gmVersion: "legacy",
    id: "litVMTestnet",
    keywords: ["LitVM Testnet"],
    logoUrl: "https://onchaingm.com/chains/litvm.svg",
    mainnetName: "LitVM Testnet",
    name: "LitVM Testnet",
    symbol: "zkLTC"
  },
  megaETH: {
    accentColor: "black",
    chain: megaEth,
    chainId: megaEth.id,
    deployContract: "0xBee3d7eDD1bA7f475d454c1833B28fF42A68B053",
    deployVersion: "v2",
    gmContract: "0x016ef0F56D7344d0E55f6BC2A20618E02DAE8BE0",
    gmVersion: "v3",
    id: "megaETH",
    keywords: ["MegaETH", "Mega ETH"],
    logoUrl: "https://onchaingm.com/chains/megaeth.svg",
    mainnetName: "MegaETH",
    name: "MegaETH",
    symbol: "ETH"
  },
  neuraTestnet: {
    accentColor: "purple",
    chain: neuraTestnet,
    chainId: neuraTestnet.id,
    deployContract: "0xa3d9Fbd0edB10327ECB73D2C72622E505dF468a2",
    deployVersion: "v1",
    gmContract: "0x235e23954ACde3b6308A087Ee0C44a1a85F5D041",
    gmVersion: "legacy",
    id: "neuraTestnet",
    keywords: ["Neura Testnet"],
    logoUrl: "https://onchaingm.com/chains/neura.jpg",
    mainnetName: "Neura Testnet",
    name: "Neura Testnet",
    symbol: "ANKR"
  },
  optimism: {
    accentColor: "#fc0c2c",
    chain: optimism,
    chainId: optimism.id,
    deployContract: "0x306D3211a2DAa5c260daCCA68Dc5Ae05C8b00e4a",
    deployVersion: "v2",
    gmContract: "0x7a6cBf1C52F1EA604971AcC941A76Ea8a641B0AB",
    gmVersion: "v3",
    id: "optimism",
    keywords: ["Optimism"],
    logoUrl: "https://onchaingm.com/chains/optimism.svg",
    mainnetName: "Optimism",
    name: "Optimism",
    symbol: "ETH"
  },
  plume: {
    accentColor: "black",
    chain: plume,
    chainId: plume.id,
    deployContract: "0xF80277D58d858133beA20241BAC8a4469d838eA0",
    deployVersion: "v1",
    gmContract: "0x8Afd2C9E65bcb9fFDa4988eaF95976742a5213E5",
    gmVersion: "v3",
    id: "plume",
    keywords: ["Plume Mainnet", "Plume"],
    logoUrl: "https://onchaingm.com/chains/plume.jpg",
    mainnetName: "Plume Mainnet",
    name: "Plume Mainnet",
    symbol: "PLUME"
  },
  pushTestnet: {
    accentColor: "purple",
    chain: pushTestnet,
    chainId: pushTestnet.id,
    deployContract: "0xa3d9Fbd0edB10327ECB73D2C72622E505dF468a2",
    deployVersion: "v1",
    gmContract: "0xC21dF1Bb620ebe7f5aE0144df50DE28ce0D47ae7",
    gmVersion: "legacy",
    id: "pushTestnet",
    keywords: ["Push Testnet", "Push"],
    logoUrl: "https://onchaingm.com/chains/push.jpg",
    mainnetName: "Push Testnet",
    name: "Push Testnet",
    symbol: "PC"
  },
  rise: {
    accentColor: "#000000",
    chain: riseTestnet,
    chainId: riseTestnet.id,
    deployContract: "0xA8f5448Ed409CD255543c733610e0FB5FbABa0fb",
    deployVersion: "v1",
    gmContract: "0x258eEfadE39fFE8379B589222E36a3e96e51268B",
    gmVersion: "legacy",
    id: "rise",
    keywords: ["RISE"],
    logoUrl: "https://onchaingm.com/chains/rice.jpg",
    mainnetName: "RISE",
    name: "RISE",
    symbol: "ETH"
  },
  robinhoodChainTestnet: {
    accentColor: "green",
    chain: robinhoodChainTestnet,
    chainId: robinhoodChainTestnet.id,
    deployContract: "0xa3d9Fbd0edB10327ECB73D2C72622E505dF468a2",
    deployVersion: "v1",
    gmContract: "0xC21dF1Bb620ebe7f5aE0144df50DE28ce0D47ae7",
    gmVersion: "legacy",
    id: "robinhoodChainTestnet",
    keywords: ["Robinhood Chain Testnet"],
    logoUrl: "https://onchaingm.com/chains/robinhood.png",
    mainnetName: "Robinhood Chain Testnet",
    name: "Robinhood Chain Testnet",
    symbol: "ETH"
  },
  simpleChainTestnet: {
    accentColor: "blue",
    chain: simpleChainTestnet,
    chainId: simpleChainTestnet.id,
    deployContract: "0x59c27c39A126a9B5eCADdd460C230C857e1Deb35",
    deployVersion: "v1",
    gmContract: "0xa3d9Fbd0edB10327ECB73D2C72622E505dF468a2",
    gmVersion: "legacy",
    id: "simpleChainTestnet",
    keywords: ["SimpleChain Testnet"],
    logoUrl: "https://onchaingm.com/chains/simplechain.jpg",
    mainnetName: "SimpleChain Testnet",
    name: "SimpleChain Testnet",
    symbol: "SRW"
  },
  soneium: {
    accentColor: "black",
    chain: soneium,
    chainId: soneium.id,
    deployContract: "0x9beCa318A8F01Be6233CaE0a44b1bf52248fa3DF",
    deployVersion: "v2",
    gmContract: "0x8ADA1808cc5ed8493836e6A79080ea0ea2f008eC",
    gmVersion: "v3",
    id: "soneium",
    keywords: ["Soneium"],
    logoUrl: "https://onchaingm.com/chains/soneium.svg",
    mainnetName: "Soneium",
    name: "Soneium",
    symbol: "ETH"
  },
  uniChain: {
    accentColor: "#f726c9",
    chain: unichain,
    chainId: unichain.id,
    deployContract: "0x90e56d2BA03e927861293f1F8D254f24e59A9764",
    deployVersion: "v2",
    gmContract: "0x99ab62B16Fd4d91e31724eE753A71D9253b941D3",
    gmVersion: "v3",
    id: "uniChain",
    keywords: ["UniChain", "Uni Chain"],
    logoUrl: "https://onchaingm.com/chains/unichain.svg",
    mainnetName: "UniChain",
    name: "UniChain",
    symbol: "ETH"
  },
  x1EcoChainTestnet: {
    accentColor: "green",
    chain: x1EcoChainTestnet,
    chainId: x1EcoChainTestnet.id,
    deployContract: "0xa3d9Fbd0edB10327ECB73D2C72622E505dF468a2",
    deployVersion: "v1",
    gmContract: "0xC21dF1Bb620ebe7f5aE0144df50DE28ce0D47ae7",
    gmVersion: "legacy",
    id: "x1EcoChainTestnet",
    keywords: ["X1 EcoChain Testnet"],
    logoUrl: "https://onchaingm.com/chains/x1logo.svg",
    mainnetName: "X1 EcoChain Testnet",
    name: "X1 EcoChain Testnet",
    symbol: "X1T"
  }
};

/** Networks shown in OnchainGM card picker and accepted by `gm:` commands. */
const ONCHAIN_GM_CARD_NETWORK_IDS = [
  "lens",
  "base",
  "soneium",
  "ink",
  "uniChain",
  "megaETH",
  "plume",
  "arbitrum",
  "linea",
  "ethereum",
  "celo",
  "optimism",
  "dacInceptionTestnet",
  "simpleChainTestnet",
  "arcTestnet",
  "robinhoodChainTestnet",
  "litVMTestnet",
  "giwaSepolia",
  "rise",
  "kiiChain",
  "neuraTestnet",
  "pushTestnet",
  "x1EcoChainTestnet",
  "iopnTestnet"
] as const;

export const ONCHAIN_GM_NETWORK_ORDER = [...ONCHAIN_GM_CARD_NETWORK_IDS];

const onchainGmNetworkSortIndex = new Map<string, number>(
  ONCHAIN_GM_NETWORK_ORDER.map((networkId, index) => [networkId, index])
);

export const getOnchainGmNetworkSortIndex = (id: OnchainGmNetworkId): number =>
  onchainGmNetworkSortIndex.get(id) ?? Number.MAX_SAFE_INTEGER;

export const sortOnchainGmNetworks = (
  values: OnchainGmNetwork[]
): OnchainGmNetwork[] =>
  values.toSorted(
    (left, right) =>
      getOnchainGmNetworkSortIndex(left.id) -
        getOnchainGmNetworkSortIndex(right.id) ||
      left.name.localeCompare(right.name)
  );

export const getOnchainGmCardNetworks = (): OnchainGmNetwork[] =>
  sortOnchainGmNetworks(
    ONCHAIN_GM_CARD_NETWORK_IDS.flatMap((id) => {
      const network = ONCHAIN_GM_NETWORKS[id];

      return network ? [network] : [];
    })
  );

export const ONCHAIN_GM_REFERRER =
  "0x2032360d868912867d7d0c3cee9c08f0a3d2ead9" as const;
