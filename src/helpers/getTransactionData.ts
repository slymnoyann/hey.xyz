import type { Address, Hex } from "viem";
import type {
  Eip712TransactionRequest,
  Eip1559TransactionRequest
} from "@/indexer/generated";

interface GetTransactionDataOptions {
  /**
   * Attach the fee sponsorship: the API's paymaster, and the pre-filled
   * signature it produced for this exact calldata. Only a sponsored request
   * carries either, so a self-funded send must leave them off — telling the
   * node the fee is covered when nothing covers it reverts on insufficient
   * funds instead of the wallet asking for gas.
   *
   * The EIP-712 envelope (`gasPerPubdata`, `factoryDeps`) is not part of this
   * flag: a type-113 transaction needs it whether or not a paymaster pays.
   */
  sponsored?: boolean;
}

interface TransactionData {
  customSignature?: Hex;
  data: Hex;
  factoryDeps?: Hex[];
  gas: bigint;
  gasPerPubdata?: bigint;
  maxFeePerGas: bigint;
  maxPriorityFeePerGas: bigint;
  nonce: number;
  to: Address;
  value: bigint;
  paymaster?: Address;
  paymasterInput?: Hex;
}

const getTransactionData = (
  raw: Eip1559TransactionRequest | Eip712TransactionRequest,
  options: GetTransactionDataOptions = {}
): TransactionData => {
  const data: TransactionData = {
    data: raw.data as Hex,
    gas: BigInt(raw.gasLimit),
    maxFeePerGas: BigInt(raw.maxFeePerGas),
    maxPriorityFeePerGas: BigInt(raw.maxPriorityFeePerGas),
    nonce: raw.nonce,
    to: raw.to as Address,
    value: BigInt(raw.value)
  };

  if (!("customData" in raw)) {
    return data;
  }

  // A type-113 transaction always carries its envelope; without `gasPerPubdata`
  // the node rejects it, so this cannot be tied to sponsorship.
  data.gasPerPubdata = BigInt(raw.customData.gasPerPubdata);
  data.factoryDeps = raw.customData.factoryDeps as Hex[] | undefined;

  if (!options.sponsored) {
    return data;
  }

  if (
    typeof raw.customData.customSignature === "string" &&
    raw.customData.customSignature.startsWith("0x") &&
    raw.customData.customSignature.length > 2
  ) {
    data.customSignature = raw.customData.customSignature as Hex;
  }

  data.paymaster = raw.customData.paymasterParams?.paymaster as
    | Address
    | undefined;
  data.paymasterInput = raw.customData.paymasterParams?.paymasterInput as
    | Hex
    | undefined;

  return data;
};

export default getTransactionData;
