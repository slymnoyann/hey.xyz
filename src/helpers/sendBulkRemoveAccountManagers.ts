import {
  type Address,
  encodeFunctionData,
  type Hex,
  type WalletClient
} from "viem";
import { sendCalls, waitForCallsStatus } from "viem/actions";

/** Lens Account `removeAccountManager(address)` — owner-only. */
const LENS_ACCOUNT_REMOVE_MANAGER_ABI = [
  {
    inputs: [{ name: "accountManager", type: "address" }],
    name: "removeAccountManager",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
  }
] as const;

const encodeRemoveAccountManager = (manager: Address): Hex =>
  encodeFunctionData({
    abi: LENS_ACCOUNT_REMOVE_MANAGER_ABI,
    args: [manager],
    functionName: "removeAccountManager"
  });

/**
 * Batch owner-only `removeAccountManager` calls via EIP-5792 `wallet_sendCalls`.
 * Returns false when the wallet does not support atomic calls so callers can
 * fall back to sequential GraphQL removes.
 */
export const trySendBulkRemoveAccountManagers = async (
  walletClient: WalletClient,
  accountAddress: Address,
  managers: Address[]
): Promise<boolean> => {
  if (managers.length < 2) {
    return false;
  }

  if (!walletClient.account) {
    return false;
  }

  try {
    const { id } = await sendCalls(walletClient, {
      account: walletClient.account,
      calls: managers.map((manager) => ({
        data: encodeRemoveAccountManager(manager),
        to: accountAddress
      }))
    });

    const status = await waitForCallsStatus(walletClient, { id });

    return status.status === "success";
  } catch {
    return false;
  }
};
