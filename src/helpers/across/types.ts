export interface AcrossBridgeRaw {
  destinationChainId: number;
  estimatedFillTimeSec: number | null;
  exclusiveRelayer: string;
  exclusivityDeadline: number;
  fillDeadline: number;
  inputAmount: string;
  inputToken: string;
  isNative: boolean;
  message: string;
  originChainId: number;
  outputAmount: string;
  outputToken: string;
  quoteTimestamp: number;
  quotedAt: number;
  receiveDecimals: number;
  recipient: string;
  spokePoolAddress: string;
}

export type AcrossBridgeState = "DONE" | "FAILED" | "PENDING";

export interface AcrossBridgeStatus {
  fillTxHash: string | null;
  state: AcrossBridgeState;
}
