import type { Address, Hex, WalletClient } from "viem";
import { CHAIN } from "@/data/chain";
import { formatUnknownErrorForLog } from "@/helpers/evmRevertExplanation";
import { resolveFreshTransactionNonce } from "@/helpers/resolveFreshTransactionNonce";
import sponsorTransactionViaOrb, {
  isOrbDeterministicRejectionError,
  type OrbSponsoredTransaction,
  type OrbSponsorTransactionInput
} from "@/helpers/sponsorTransactionViaOrb";

const ORB_LOG = "[Hey OrbSponsor]";

const mapOrbResponseToEip712Params = (sponsored: OrbSponsoredTransaction) => ({
  data: sponsored.data as Hex,
  gas: BigInt(sponsored.gasLimit),
  gasPerPubdata: BigInt(sponsored.gasPerPubdata),
  maxFeePerGas: BigInt(sponsored.maxFeePerGas),
  maxPriorityFeePerGas: BigInt(sponsored.maxPriorityFeePerGas),
  nonce: sponsored.nonce,
  paymaster: sponsored.paymaster as Address,
  paymasterInput: sponsored.paymasterInput as Hex,
  to: sponsored.to as Address,
  value: BigInt(sponsored.amount)
});

const addressesMatch = (left: string, right: string): boolean =>
  left.toLowerCase() === right.toLowerCase();

export const sendOrbSponsoredTransaction = async (
  walletClient: WalletClient,
  input: OrbSponsorTransactionInput
): Promise<`0x${string}` | null> => {
  const account = walletClient.account;

  if (!account) {
    return null;
  }

  if (!addressesMatch(input.from, account.address)) {
    console.warn(
      `${ORB_LOG} Skipping sponsorship: transaction from does not match signer`,
      {
        from: input.from,
        signer: account.address
      }
    );
    return null;
  }

  let sponsored: OrbSponsoredTransaction | null = null;

  try {
    sponsored = await sponsorTransactionViaOrb(input);
  } catch (error) {
    if (isOrbDeterministicRejectionError(error)) {
      throw error;
    }

    console.warn(
      `${ORB_LOG} Unexpected sponsor error; will use self-funded fallback`,
      {
        ...formatUnknownErrorForLog(error)
      }
    );
  }

  if (!sponsored) {
    return null;
  }

  try {
    const { sendEip712Transaction } = await import("viem/zksync");
    return await sendEip712Transaction(walletClient, {
      account,
      chain: CHAIN,
      ...mapOrbResponseToEip712Params(sponsored)
    });
  } catch (error) {
    console.warn(`${ORB_LOG} Sponsored transaction send failed`, {
      ...formatUnknownErrorForLog(error)
    });
    return null;
  }
};

interface SendTransactionWithOrbSponsorshipInput {
  data: Hex;
  to: Address;
  value: bigint;
}

export interface SendTransactionWithOrbSponsorshipOptions {
  /**
   * When Orb sponsorship is unavailable, resolve a wallet that can pay gas
   * (typically the Lens account owner). Signless managers usually have 0 GHO.
   */
  resolveSelfFundedWalletClient?: () => Promise<WalletClient | null>;
  skipOrbSponsor?: boolean;
}

const resolveSelfFundedWalletClient = async (
  primaryWalletClient: WalletClient,
  resolveOwnerWalletClient?: () => Promise<WalletClient | null>
): Promise<WalletClient> => {
  const primaryAccount = primaryWalletClient.account;
  if (!primaryAccount) {
    throw new Error("Wallet account required");
  }

  if (!resolveOwnerWalletClient) {
    return primaryWalletClient;
  }

  try {
    const ownerWalletClient = await resolveOwnerWalletClient();
    const ownerAccount = ownerWalletClient?.account;

    if (!ownerAccount) {
      console.warn(
        `${ORB_LOG} Owner wallet unavailable for self-funded; keeping primary signer`,
        { primary: primaryAccount.address }
      );
      return primaryWalletClient;
    }

    if (addressesMatch(ownerAccount.address, primaryAccount.address)) {
      return primaryWalletClient;
    }

    console.info(`${ORB_LOG} Using owner wallet for self-funded gas`, {
      owner: ownerAccount.address,
      primary: primaryAccount.address
    });
    return ownerWalletClient;
  } catch (error) {
    console.warn(
      `${ORB_LOG} Failed to resolve owner wallet for self-funded; keeping primary signer`,
      {
        primary: primaryAccount.address,
        ...formatUnknownErrorForLog(error)
      }
    );
    return primaryWalletClient;
  }
};

export const sendTransactionWithOrbSponsorship = async (
  walletClient: WalletClient,
  tx: SendTransactionWithOrbSponsorshipInput,
  options: SendTransactionWithOrbSponsorshipOptions = {}
): Promise<`0x${string}`> => {
  const account = walletClient.account;
  if (!account) {
    throw new Error("Wallet account required");
  }

  if (options.skipOrbSponsor) {
    console.info(`${ORB_LOG} Skipping sponsorship; sending self-funded`, {
      from: account.address,
      to: tx.to,
      value: tx.value.toString()
    });
  } else {
    let sponsoredHash: `0x${string}` | null = null;
    let sponsorshipRefused = false;

    try {
      sponsoredHash = await sendOrbSponsoredTransaction(walletClient, {
        amount: String(tx.value),
        chainId: CHAIN.id,
        data: tx.data,
        from: account.address,
        to: tx.to
      });
    } catch (error) {
      if (isOrbDeterministicRejectionError(error)) {
        // Orb already simulated the call and knows it reverts. Asking again
        // would return the same answer, so go straight to the fallback.
        sponsorshipRefused = true;
        console.warn(
          `${ORB_LOG} Sponsorship refused deterministically; skipping retry`,
          {
            ...formatUnknownErrorForLog(error)
          }
        );
      } else {
        console.warn(
          `${ORB_LOG} Sponsored send failed; retrying sponsorship once`,
          {
            ...formatUnknownErrorForLog(error)
          }
        );
      }
    }

    // The send itself can fail on a stale nonce or a sponsorship quirk. One more
    // sponsorship attempt is far cheaper than asking the user for gas they may
    // not have, so it goes before the self-funded fallback.
    if (!sponsoredHash && !sponsorshipRefused) {
      try {
        sponsoredHash = await sendOrbSponsoredTransaction(walletClient, {
          amount: String(tx.value),
          chainId: CHAIN.id,
          data: tx.data,
          from: account.address,
          to: tx.to
        });
      } catch (error) {
        console.warn(`${ORB_LOG} Sponsored retry failed`, {
          ...formatUnknownErrorForLog(error)
        });
      }
    }

    if (sponsoredHash) {
      return sponsoredHash;
    }

    console.info(`${ORB_LOG} Using self-funded fallback`, {
      from: account.address,
      to: tx.to,
      value: tx.value.toString()
    });
  }

  const fundedWalletClient = await resolveSelfFundedWalletClient(
    walletClient,
    options.resolveSelfFundedWalletClient
  );
  const fundedAccount = fundedWalletClient.account;

  if (!fundedAccount) {
    throw new Error("Wallet account required");
  }

  try {
    const { sendTransaction } = await import("viem/zksync");
    return await sendTransaction(fundedWalletClient, {
      account: fundedAccount,
      chain: CHAIN,
      data: tx.data,
      nonce: await resolveFreshTransactionNonce(fundedAccount.address),
      to: tx.to,
      value: tx.value
    });
  } catch (error) {
    console.error(`${ORB_LOG} Self-funded transaction send failed`, {
      from: fundedAccount.address,
      to: tx.to,
      value: tx.value.toString(),
      ...formatUnknownErrorForLog(error)
    });
    throw error;
  }
};

export default sendOrbSponsoredTransaction;
