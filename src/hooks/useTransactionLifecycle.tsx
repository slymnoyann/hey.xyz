import { useContext } from "react";
import type { WalletClient } from "viem";
import { type Config, WagmiContext } from "wagmi";
import { getWeb3Config } from "@/components/Common/Providers/DeferredWeb3Provider";
import { CHAIN } from "@/data/chain";
import { ERROR_NAMES, ERRORS, WALLET_ERRORS } from "@/data/errors";
import { formatUnknownErrorForLog } from "@/helpers/evmRevertExplanation";
import sendOrbSponsoredTransaction from "@/helpers/sendOrbSponsoredTransaction";
import { recordSignlessSessionUsage } from "@/helpers/signless/recordManagerUsage";
import {
  resolveTransactionWalletClient,
  shouldUsePrefilledSignlessTransaction
} from "@/helpers/signless/resolveTransactionWalletClient";
import {
  sendPrefilledEip712Transaction,
  sendSignlessEip712Transaction,
  sendSignlessSelfFundedTransaction
} from "@/helpers/signless/signlessTransactionSender";
import { orbInputFromLensRaw } from "@/helpers/sponsorTransactionViaOrb";
import { getWalletClientWithRetry } from "@/helpers/walletConnectionResilience";
import type {
  Eip712TransactionRequest,
  Eip1559TransactionRequest,
  SelfFundedTransactionRequestFragment,
  SponsoredTransactionRequestFragment,
  TransactionWillFailFragment
} from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import { useSignlessPreferencesStore } from "@/store/persisted/useSignlessPreferencesStore";
import type { ApolloClientError } from "@/types/errors";
import useHandleWrongNetwork from "./useHandleWrongNetwork";

const TX_LOG = "[Hey TransactionLifecycle]";

type LensTransactionRaw = Eip1559TransactionRequest | Eip712TransactionRequest;

type AnyTransactionRequestFragment =
  | SelfFundedTransactionRequestFragment
  | SponsoredTransactionRequestFragment
  | TransactionWillFailFragment
  | { __typename?: string; hash?: unknown }
  | ((...args: never[]) => unknown);

interface HandleTransactionLifecycleOptions {
  forceOwnerWallet?: boolean;
  onCompleted: (hash: string) => void;
  onError: (error: ApolloClientError) => void;
  transactionData: AnyTransactionRequestFragment;
}

const tryOrbSponsorHash = async (
  walletClient: WalletClient,
  raw: LensTransactionRaw
): Promise<`0x${string}` | null> => {
  const account = walletClient.account;

  if (!account) {
    return null;
  }

  try {
    return await sendOrbSponsoredTransaction(walletClient, {
      ...orbInputFromLensRaw(raw),
      from: account.address
    });
  } catch (error) {
    console.warn(`${TX_LOG} Orb sponsorship failed; trying fallback`, {
      ...formatUnknownErrorForLog(error)
    });
    return null;
  }
};

const sendSelfFundedFromRaw = async (
  walletClient: WalletClient,
  raw: LensTransactionRaw
): Promise<`0x${string}`> =>
  sendSignlessSelfFundedTransaction(walletClient, raw);

const useTransactionLifecycle = () => {
  const handleWrongNetwork = useHandleWrongNetwork();
  // Reading the context directly keeps render safe while DeferredWeb3Provider
  // has not mounted WagmiProvider yet; the config loads on demand in handlers.
  const contextConfig = useContext(WagmiContext);
  const { currentAccount } = useAccountStore();
  const { isSignlessEnabledForAccount } = useSignlessPreferencesStore();

  const isSignlessEnabled = currentAccount?.address
    ? isSignlessEnabledForAccount(currentAccount.address)
    : false;

  const resolveConfig = async (): Promise<Config> =>
    contextConfig ?? (await getWeb3Config());

  const handleSponsoredTransaction = async (
    transactionData: AnyTransactionRequestFragment,
    onCompleted: (hash: string) => void,
    onError: (error: ApolloClientError) => void,
    forceOwnerWallet = false
  ) => {
    if (
      typeof transactionData === "function" ||
      transactionData.__typename !== "SponsoredTransactionRequest" ||
      !("raw" in transactionData)
    ) {
      return onError({
        message: ERRORS.SomethingWentWrong,
        name: ERROR_NAMES.UnknownError
      });
    }

    const { raw } = transactionData;

    if (
      !forceOwnerWallet &&
      shouldUsePrefilledSignlessTransaction(isSignlessEnabled, raw)
    ) {
      try {
        recordSignlessSessionUsage(currentAccount?.address);
        return onCompleted(await sendPrefilledEip712Transaction(raw));
      } catch (error) {
        console.warn(`${TX_LOG} Prefilled signless tx failed`, {
          ...formatUnknownErrorForLog(error)
        });
      }
    }

    try {
      await handleWrongNetwork({
        forceOwnerWallet,
        lensAccountAddress: currentAccount?.address
      });
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === WALLET_ERRORS.NO_ACTIVE_CONNECTION
      ) {
        return onError({
          message: ERRORS.SignWallet,
          name: transactionData.__typename
        });
      }
      throw error;
    }

    const config = await resolveConfig();

    const walletClient = await resolveTransactionWalletClient({
      accountAddress: currentAccount?.address,
      forceOwnerWallet,
      isSignlessEnabled,
      onError,
      raw,
      wagmiConfig: config
    });

    if (!walletClient) {
      if (
        !forceOwnerWallet &&
        shouldUsePrefilledSignlessTransaction(isSignlessEnabled, raw)
      ) {
        try {
          recordSignlessSessionUsage(currentAccount?.address);
          return onCompleted(await sendPrefilledEip712Transaction(raw));
        } catch (error) {
          return onError(error as ApolloClientError);
        }
      }
      return;
    }

    const orbHash = await tryOrbSponsorHash(walletClient, raw);
    if (orbHash) {
      return onCompleted(orbHash);
    }

    /**
     * A `SponsoredTransactionRequest` is priced so that Lens's paymaster covers
     * the fee. Sending it again without that paymaster asks the signer to pay
     * gas — for a Lens smart account the balance is zero by design, so the only
     * possible outcome is "insufficient funds" and the vote never lands.
     *
     * So the paymaster is never dropped here. If the signless manager could not
     * send it, retry once from the owner wallet: the sponsorship is attached to
     * the request, not to the signer, so any key registered on the account can
     * submit it.
     */
    try {
      return onCompleted(
        await sendSignlessEip712Transaction(walletClient, raw)
      );
    } catch (error) {
      /**
       * `hasPaymaster` is the fastest way to tell the two failure classes
       * apart: false means the API sent a sponsored request with no paymaster,
       * so nothing on our side could ever cover the fee.
       */
      console.warn(`${TX_LOG} Lens sponsored tx failed; retrying as owner`, {
        hasPaymaster: Boolean(raw.customData.paymasterParams?.paymaster),
        nonce: raw.nonce,
        ...formatUnknownErrorForLog(error)
      });
    }

    const ownerWalletClient = await getWalletClientWithRetry(config, {
      chainId: CHAIN.id
    }).catch(() => null);

    if (
      ownerWalletClient?.account &&
      walletClient.account &&
      ownerWalletClient.account.address.toLowerCase() !==
        walletClient.account.address.toLowerCase()
    ) {
      try {
        return onCompleted(
          await sendSignlessEip712Transaction(ownerWalletClient, raw)
        );
      } catch (error) {
        console.warn(`${TX_LOG} Owner-wallet sponsored retry failed`, {
          ...formatUnknownErrorForLog(error)
        });
      }
    }

    return onError({
      message: ERRORS.SponsoredTransactionUnavailable,
      name: transactionData.__typename ?? ERROR_NAMES.UnknownError
    });
  };

  const handleSelfFundedTransaction = async (
    transactionData: AnyTransactionRequestFragment,
    onCompleted: (hash: string) => void,
    onError: (error: ApolloClientError) => void,
    forceOwnerWallet = false
  ) => {
    if (
      typeof transactionData === "function" ||
      transactionData.__typename !== "SelfFundedTransactionRequest" ||
      !("raw" in transactionData)
    ) {
      return onError({
        message: ERRORS.SomethingWentWrong,
        name: ERROR_NAMES.UnknownError
      });
    }

    try {
      await handleWrongNetwork({
        forceOwnerWallet,
        lensAccountAddress: currentAccount?.address
      });
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === WALLET_ERRORS.NO_ACTIVE_CONNECTION
      ) {
        return onError({
          message: ERRORS.SignWallet,
          name: transactionData.__typename
        });
      }
      throw error;
    }

    const { raw } = transactionData;

    const config = await resolveConfig();

    const walletClient = await resolveTransactionWalletClient({
      accountAddress: currentAccount?.address,
      forceOwnerWallet,
      isSignlessEnabled,
      onError,
      raw,
      wagmiConfig: config
    });

    if (!walletClient) {
      return;
    }

    const orbHash = await tryOrbSponsorHash(walletClient, raw);

    if (orbHash) {
      return onCompleted(orbHash);
    }

    return onCompleted(await sendSelfFundedFromRaw(walletClient, raw));
  };

  const handleTransactionLifecycle = async ({
    forceOwnerWallet = false,
    onCompleted,
    onError,
    transactionData
  }: HandleTransactionLifecycleOptions) => {
    try {
      if (typeof transactionData === "function") {
        return onError({
          message: ERRORS.SomethingWentWrong,
          name: ERROR_NAMES.UnknownError
        });
      }
      switch (transactionData.__typename) {
        case "SponsoredTransactionRequest":
          return await handleSponsoredTransaction(
            transactionData,
            onCompleted,
            onError,
            forceOwnerWallet
          );
        case "SelfFundedTransactionRequest":
          return await handleSelfFundedTransaction(
            transactionData,
            onCompleted,
            onError,
            forceOwnerWallet
          );
        case "TransactionWillFail": {
          const reason =
            "reason" in transactionData &&
            typeof transactionData.reason === "string"
              ? transactionData.reason
              : undefined;
          console.error(`${TX_LOG} Lens simulation rejected transaction`, {
            hint: reason?.includes("0xd879e7a4")
              ? "RequiredRuleReverted — a required post/feed rule reverted (often NotPrepaid when prepay payer != createPost author)"
              : reason?.includes("0xdd85aebc")
                ? "ConfigureCallReverted — post rule configure() reverted (often NativePaymentHelperUnderfunded when original-post prepaid is missing or not yet visible)"
                : undefined,
            reason,
            requestTypename: transactionData.__typename
          });
          if (reason) {
            return onError({
              message: reason,
              name: transactionData.__typename
            });
          }
          return onError({
            message: ERRORS.SomethingWentWrong,
            name: ERROR_NAMES.UnknownError
          });
        }
        default:
          onError({
            message: ERRORS.SomethingWentWrong,
            name: ERROR_NAMES.UnknownError
          });
          return;
      }
    } catch (error) {
      console.error(`${TX_LOG} Wallet/RPC rejected transaction`, {
        ...formatUnknownErrorForLog(error),
        requestTypename:
          typeof transactionData === "object" &&
          transactionData &&
          "__typename" in transactionData
            ? (transactionData as { __typename?: string }).__typename
            : undefined
      });
      return onError(error as ApolloClientError);
    }
  };

  return handleTransactionLifecycle;
};

export default useTransactionLifecycle;
