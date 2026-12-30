export interface WalletEarningItem {
  /** Native amount received by the account. */
  amountWei: bigint;
  hash: string;
  /** Stable list key: one transaction can pay out several times. */
  id: string;
  /** Unix timestamp in milliseconds. */
  timestamp: number;
}

export interface WalletEarningsBlockWindow {
  endBlock: number;
  /** How long it is, so that a search through empty time can take larger steps. */
  spanSeconds: number;
  startBlock: number;
  startBlockTimestamp: number;
}

/** The window just read, from which the next one goes on. */
export interface WalletEarningsCursor extends WalletEarningsBlockWindow {
  isEmpty: boolean;
}

export interface WalletEarningsPage {
  items: WalletEarningItem[];
  /** Null once the beginning of the chain is reached. */
  nextCursor: WalletEarningsCursor | null;
}

/** Raw Blockscout / Etherscan-v1 internal transaction row. */
export interface ExplorerInternalTransaction {
  blockNumber?: string;
  callType?: string;
  errCode?: string;
  from?: string;
  gas?: string;
  gasUsed?: string;
  index?: string;
  input?: string;
  isError?: string;
  timeStamp?: string;
  to?: string;
  transactionHash?: string;
  type?: string;
  value?: string;
}
