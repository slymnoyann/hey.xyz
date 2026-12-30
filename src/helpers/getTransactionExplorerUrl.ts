const EXPLORER_BY_CHAIN_ID: Record<number, string> = {
  1: "https://etherscan.io",
  10: "https://optimistic.etherscan.io",
  56: "https://bscscan.com",
  137: "https://polygonscan.com",
  232: "https://explorer.lens.xyz",
  8453: "https://basescan.org",
  37111: "https://block-explorer.testnet.lens.dev",
  42161: "https://arbiscan.io",
  43114: "https://snowtrace.io"
};

const TX_HASH_PATTERN = /^0x[a-fA-F0-9]{64}$/;

export const isValidTxHash = (value: string): boolean =>
  TX_HASH_PATTERN.test(value.trim());

const getTransactionExplorerUrl = (
  txHash: string,
  chainId: number
): string | null => {
  const hash = txHash.trim();
  if (!isValidTxHash(hash)) {
    return null;
  }

  const base = EXPLORER_BY_CHAIN_ID[chainId];
  if (!base) {
    return null;
  }

  return `${base}/tx/${hash}`;
};

export default getTransactionExplorerUrl;
