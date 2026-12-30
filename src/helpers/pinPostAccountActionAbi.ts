/** Minimal ABI for Palus `PinPost` account action reads. */
export const PIN_POST_ACCOUNT_ACTION_READ_ABI = [
  {
    inputs: [{ name: "account", type: "address" }],
    name: "isConfigured",
    outputs: [{ type: "bool" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [{ name: "account", type: "address" }],
    name: "pinnedPosts",
    outputs: [{ type: "uint256" }],
    stateMutability: "view",
    type: "function"
  }
] as const;
