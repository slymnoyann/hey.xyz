import { CONTRACTS } from "@/data/contracts";

export const PREMIUM_SUBSCRIPTION_READ_ABI = [
  {
    inputs: [{ name: "user", type: "address" }],
    name: "tierOf",
    outputs: [{ name: "", type: "uint8" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [
      { name: "user", type: "address" },
      { name: "minTier", type: "uint8" }
    ],
    name: "hasMinTier",
    outputs: [{ name: "", type: "bool" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [{ name: "user", type: "address" }],
    name: "expiryOf",
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [{ name: "user", type: "address" }],
    name: "remainingTime",
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [
      { name: "user", type: "address" },
      { name: "newTier", type: "uint8" }
    ],
    name: "upgradeQuote",
    outputs: [{ name: "cost", type: "uint256" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [],
    name: "allPrices",
    outputs: [
      { name: "basic", type: "uint256" },
      { name: "pro", type: "uint256" },
      { name: "enterprise", type: "uint256" }
    ],
    stateMutability: "view",
    type: "function"
  }
] as const;

export const PREMIUM_SUBSCRIPTION_WRITE_ABI = [
  {
    inputs: [{ name: "tier", type: "uint8" }],
    name: "subscribe",
    outputs: [],
    stateMutability: "payable",
    type: "function"
  },
  {
    inputs: [{ name: "newTier", type: "uint8" }],
    name: "upgradeTier",
    outputs: [],
    stateMutability: "payable",
    type: "function"
  },
  {
    inputs: [
      { name: "recipient", type: "address" },
      { name: "tier", type: "uint8" }
    ],
    name: "giftSubscription",
    outputs: [],
    stateMutability: "payable",
    type: "function"
  }
] as const;

export const PREMIUM_SUBSCRIPTION_ABI = [
  ...PREMIUM_SUBSCRIPTION_READ_ABI,
  ...PREMIUM_SUBSCRIPTION_WRITE_ABI
] as const;

export const PREMIUM_CONTRACT_ADDRESS = CONTRACTS.premiumSubscription;
