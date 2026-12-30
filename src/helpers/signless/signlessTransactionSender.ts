import type { Address, Hex, WalletClient } from "viem";
import { CHAIN } from "@/data/chain";
import getRpc from "@/helpers/getRpc";
import getTransactionData from "@/helpers/getTransactionData";
import { resolveSignlessPrivateKeyForRawFrom } from "@/helpers/signless/signlessSessionStore";
import type {
  Eip712TransactionRequest,
  Eip1559TransactionRequest
} from "@/indexer/generated";

type PublicClient = Awaited<
  ReturnType<typeof import("viem").createPublicClient>
>;

let lensPublicClientPromise: Promise<PublicClient> | null = null;

const getLensPublicClient = (): Promise<PublicClient> => {
  if (!lensPublicClientPromise) {
    lensPublicClientPromise = import("@/helpers/viemSignlessClientLite").then(
      ({ createPublicClient }) =>
        createPublicClient({
          chain: CHAIN,
          transport: getRpc()
        })
    );
  }

  return lensPublicClientPromise;
};

export const createSignlessWalletClient = async (
  privateKey: Hex
): Promise<WalletClient> => {
  const [{ createWalletClient }, { privateKeyToAccount }] = await Promise.all([
    import("@/helpers/viemSignlessClientLite"),
    import("viem/accounts")
  ]);
  const account = privateKeyToAccount(privateKey);

  return createWalletClient({
    account,
    chain: CHAIN,
    transport: getRpc()
  });
};

const isNonEmptyHex = (value: unknown): value is Hex =>
  typeof value === "string" &&
  value.startsWith("0x") &&
  value.length > 2 &&
  value !== "0x0";

const serializePrefilledEip712Transaction = (
  raw: Eip712TransactionRequest,
  customSignature: Hex
): Hex => {
  if (!CHAIN.serializers?.transaction) {
    throw new Error("Chain transaction serializer unavailable");
  }

  return CHAIN.serializers.transaction(
    {
      chainId: raw.chainId,
      customSignature,
      data: raw.data as Hex,
      gas: BigInt(raw.gasLimit),
      gasPerPubdata: BigInt(raw.customData.gasPerPubdata),
      maxFeePerGas: BigInt(raw.maxFeePerGas),
      maxPriorityFeePerGas: BigInt(raw.maxPriorityFeePerGas),
      nonce: raw.nonce,
      paymaster: raw.customData.paymasterParams?.paymaster as
        | Address
        | undefined,
      paymasterInput: raw.customData.paymasterParams?.paymasterInput as
        | Hex
        | undefined,
      to: raw.to as Address,
      type: "eip712",
      value: BigInt(raw.value)
    } as unknown as Parameters<
      NonNullable<typeof CHAIN.serializers.transaction>
    >[0],
    { r: "0x0", s: "0x0", v: 0n }
  ) as Hex;
};

export const sendPrefilledEip712Transaction = async (
  raw: Eip712TransactionRequest
): Promise<`0x${string}`> => {
  const customSignature = raw.customData.customSignature;

  if (!isNonEmptyHex(customSignature)) {
    throw new Error(
      "Missing customSignature for prefilled EIP-712 transaction"
    );
  }

  const serializedTransaction = serializePrefilledEip712Transaction(
    raw,
    customSignature
  );
  const [{ sendRawTransaction }, publicClient] = await Promise.all([
    import("viem/actions"),
    getLensPublicClient()
  ]);

  return sendRawTransaction(publicClient, { serializedTransaction });
};

/**
 * Sends a sponsored Lens transaction as a zkSync EIP-712 (type 113) request.
 *
 * The API's `nonce` is the **Lens account's** nonce and its fee fields were
 * priced for that exact request. Re-deriving the nonce from the signing EOA
 * replaces it with a different counter (the EOA's own), so the transaction no
 * longer matches what Lens priced and sponsored — that request has to be sent
 * verbatim, exactly as the reference Lens client does.
 */
export const sendSignlessEip712Transaction = async (
  walletClient: WalletClient,
  raw: Eip712TransactionRequest
): Promise<`0x${string}`> => {
  const { sendEip712Transaction } = await import("viem/zksync");
  const account = walletClient.account;

  if (!account) {
    throw new Error("Signless EIP-712 wallet client has no account");
  }

  return sendEip712Transaction(walletClient, {
    account,
    chain: CHAIN,
    ...getTransactionData(raw, { sponsored: true })
  });
};

type LensTransactionRaw = Eip1559TransactionRequest | Eip712TransactionRequest;

/**
 * Self-funded send, used only where nothing sponsors the fee (an ActionHub call
 * with no Orb sponsorship, or a request Lens explicitly priced as self-funded).
 *
 * A type-113 raw keeps its envelope and only loses the paymaster; casting it
 * down to EIP-1559 dropped `gasPerPubdata`/`factoryDeps` and produced a
 * transaction the node could not execute. The API's nonce is kept for the same
 * reason as the sponsored path: it is the account's counter, not the signer's.
 */
export const sendSignlessSelfFundedTransaction = async (
  walletClient: WalletClient,
  raw: LensTransactionRaw
): Promise<`0x${string}`> => {
  const account = walletClient.account;

  if (!account) {
    throw new Error("Signless self-funded wallet client has no account");
  }

  if ("customData" in raw) {
    const { sendEip712Transaction } = await import("viem/zksync");

    return sendEip712Transaction(walletClient, {
      account,
      chain: CHAIN,
      ...getTransactionData(raw)
    });
  }

  const { sendTransaction } = await import("viem/zksync");

  return sendTransaction(walletClient, {
    account,
    chain: CHAIN,
    ...getTransactionData(raw)
  });
};

export const tryCreateSignlessWalletClientForRaw = async (
  accountAddress: Address,
  rawFrom: Address
): Promise<WalletClient | null> => {
  const privateKey = resolveSignlessPrivateKeyForRawFrom(
    accountAddress,
    rawFrom
  );

  if (!privateKey) {
    return null;
  }

  return createSignlessWalletClient(privateKey);
};

export const canUsePrefilledCustomSignature = (
  raw: Eip712TransactionRequest
): boolean => isNonEmptyHex(raw.customData.customSignature);
