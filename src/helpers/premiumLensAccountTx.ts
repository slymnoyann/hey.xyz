import type { Address, Hex, PublicClient } from "viem";
import { CONTRACTS } from "@/data/contracts";
import { LENS_ACCOUNT_EXECUTE_TRANSACTION_ABI } from "@/data/lensAccount";
import { encodeLensAccountExecuteTransaction } from "@/helpers/lensAccountTx";

export const encodeLensAccountPremiumCall = (input: {
  premiumCalldata: Hex;
  value: bigint;
}): Hex =>
  encodeLensAccountExecuteTransaction({
    data: input.premiumCalldata,
    target: CONTRACTS.premiumSubscription,
    value: input.value
  });

export const simulateLensAccountPremiumExecution = async (
  client: PublicClient,
  input: {
    lensAccountAddress: Address;
    ownerAddress: Address;
    premiumCalldata: Hex;
    valueWei: bigint;
  }
): Promise<void> => {
  await client.simulateContract({
    abi: LENS_ACCOUNT_EXECUTE_TRANSACTION_ABI,
    account: input.ownerAddress,
    address: input.lensAccountAddress,
    args: [
      CONTRACTS.premiumSubscription,
      input.valueWei,
      input.premiumCalldata
    ],
    functionName: "executeTransaction"
  });
};
