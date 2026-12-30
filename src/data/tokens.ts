import { CONTRACTS } from "./contracts";

export const tokens = [
  {
    contractAddress: CONTRACTS.nativeToken,
    decimals: 18,
    name: "GHO",
    symbol: "GHO"
  },
  {
    contractAddress: CONTRACTS.defaultToken,
    decimals: 18,
    name: "Wrapped GHO",
    symbol: "WGHO"
  }
];
