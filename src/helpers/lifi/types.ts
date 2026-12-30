/** Abstract (2741) and Blast (81457) stay off the bridge. */
export const HIDDEN_LIFI_CHAIN_IDS = new Set<number>([2741, 81457]);

/** What LI.FI's own check says of a token. */
export type LifiTokenTrust = "flagged" | "unverified" | "verified";

export interface LifiToken {
  address: string;
  chainId: number;
  coinKey: string | null;
  decimals: number;
  logoURI: string | null;
  name: string;
  priceUSD: string | null;
  symbol: string;
  /** Absent where nobody has said anything about it. */
  trust?: LifiTokenTrust;
}

export interface LifiChain {
  blockExplorerUrl: string | null;
  id: number;
  key: string;
  logoURI: string | null;
  mainnet: boolean;
  name: string;
  nativeToken: LifiToken | null;
  rpcUrl: string | null;
}

export interface LifiCost {
  amountUSD: string | null;
  name: string;
}

export interface LifiTransactionRequest {
  chainId: number;
  data: string;
  gasLimit: string | null;
  to: string;
  value: string;
}

export interface LifiQuote {
  approvalAddress: string | null;
  executionDuration: number | null;
  feeCosts: LifiCost[];
  fromAmount: string;
  fromAmountUSD: string | null;
  fromChainId: number;
  fromToken: LifiToken;
  gasCosts: LifiCost[];
  /** Dollars of the network's own coin that arrive along with it. */
  gasTopUpUsd: number | null;
  id: string | null;
  quotedAt: number;
  toAmount: string | null;
  toAmountMin: string | null;
  toAmountUSD: string | null;
  toChainId: number;
  toToken: LifiToken;
  tool: string | null;
  toolLogoURI: string | null;
  toolName: string | null;
  transactionRequest: LifiTransactionRequest;
}

export interface LifiStatus {
  lifiExplorerLink: string | null;
  receivingTxLink: string | null;
  sendingTxLink: string | null;
  status: string;
  substatus: string | null;
}

export const LIFI_NATIVE_TOKEN_ADDRESS =
  "0x0000000000000000000000000000000000000000";

export const LIFI_QUOTE_MAX_AGE_MS = 60_000;

export const isLifiNativeToken = (address: string): boolean =>
  address.toLowerCase() === LIFI_NATIVE_TOKEN_ADDRESS;
