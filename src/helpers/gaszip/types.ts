export type GasZipStatus =
  | "SEEN"
  | "PENDING"
  | "CONFIRMED"
  | "PRIORITY"
  | "CANCELLED";

export interface GasZipChain {
  chainId: number;
  name: string;
  priceUsd: number;
  short: number;
  symbol: string;
}

export interface GasZipQuote {
  calldata: `0x${string}`;
  depositChainId: number;
  depositWei: string;
  expectedWei: string;
  expiresAt: number;
  gasWei: string | null;
  quotedAt: number;
  speedSeconds: number | null;
  toAddress: `0x${string}`;
  usd: number | null;
}

/** What one of several networks gets out of a deposit. */
export interface GasZipLeg {
  chainId: number;
  expectedWei: string;
  speedSeconds: number | null;
  usd: number | null;
}

/** One deposit, split evenly between several networks. */
export interface GasZipRefuel {
  legs: GasZipLeg[];
  quote: GasZipQuote;
}

export interface GasZipDeposit {
  block: number;
  chain: number;
  hash: string;
  log: number;
  sender: string;
  shorts: number[];
  status: GasZipStatus;
  time: number;
  to: string;
  usd: number;
  value: string;
}

export interface GasZipOutboundTransaction {
  cancelled: boolean;
  chain: number;
  hash: string;
  nonce: number;
  refund: boolean;
  signer: string;
  status: GasZipStatus;
  time: number;
  to: string;
  usd: number;
  value: number;
}

export interface GasZipDepositStatus {
  deposit: GasZipDeposit;
  txs: GasZipOutboundTransaction[];
}

export const GASZIP_QUOTE_MAX_AGE_MS = 60_000;
export const GASZIP_STATUS_POLL_MS = 5_000;
