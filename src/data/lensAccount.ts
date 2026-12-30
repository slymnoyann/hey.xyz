/** Lens Account / AccountManager `executeTransaction` — used to spend from the Lens account (native or via encoded ERC-20 call.data). */
export const LENS_ACCOUNT_EXECUTE_TRANSACTION_ABI = [
  {
    inputs: [
      { name: "target", type: "address" },
      { name: "value", type: "uint256" },
      { name: "data", type: "bytes" }
    ],
    name: "executeTransaction",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
  }
] as const;

/** Batch multiple calls from the Lens account in one on-chain transaction. */
export const LENS_ACCOUNT_EXECUTE_TRANSACTIONS_ABI = [
  {
    inputs: [
      {
        components: [
          { name: "target", type: "address" },
          { name: "value", type: "uint256" },
          { name: "data", type: "bytes" }
        ],
        name: "transactions",
        type: "tuple[]"
      }
    ],
    name: "executeTransactions",
    outputs: [],
    stateMutability: "payable",
    type: "function"
  }
] as const;
