import { type Address, encodeFunctionData, type Hex } from "viem";
import {
  LENS_ACCOUNT_EXECUTE_TRANSACTION_ABI,
  LENS_ACCOUNT_EXECUTE_TRANSACTIONS_ABI
} from "@/data/lensAccount";

export interface LensAccountTransaction {
  data: Hex;
  target: Address;
  value: bigint;
}

export const encodeLensAccountExecuteTransaction = (input: {
  target: Address;
  value: bigint;
  data: Hex;
}): Hex =>
  encodeFunctionData({
    abi: LENS_ACCOUNT_EXECUTE_TRANSACTION_ABI,
    args: [input.target, input.value, input.data],
    functionName: "executeTransaction"
  });

export const encodeLensAccountExecuteTransactions = (
  transactions: LensAccountTransaction[]
): Hex =>
  encodeFunctionData({
    abi: LENS_ACCOUNT_EXECUTE_TRANSACTIONS_ABI,
    args: [transactions],
    functionName: "executeTransactions"
  });
