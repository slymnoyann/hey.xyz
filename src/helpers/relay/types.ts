export interface RelayBridgeStep {
  chainId: number;
  data: string;
  id: string;
  to: string;
  value: string;
}

/** Coins for the network fee that arrive along with the money. */
export interface RelayGasTopUp {
  amount: string;
  usd: number;
}

export interface RelayBridgeRaw {
  /** What it costs, where a fixed amount was to arrive. */
  amountIn: string | null;
  amountInUsd: number | null;
  amountOut: string;
  amountOutUsd: number | null;
  /** What Relay keeps, without the network's own fee. */
  feeUsd: number | null;
  gasTopUp: RelayGasTopUp | null;
  /** The network's fee for sending it. */
  gasUsd: number | null;
  /** The least that arrives if the price slips on the way. */
  minimumOut: string | null;
  originChainId: number;
  quotedAt: number;
  receiveDecimals: number;
  requestId: string;
  steps: RelayBridgeStep[];
  timeEstimateSeconds: number | null;
}

export type RelayBridgeState = "DONE" | "FAILED" | "PENDING" | "REFUNDED";

export interface RelayBridgeStatus {
  fillTxHash: string | null;
  requestId: string;
  state: RelayBridgeState;
}
